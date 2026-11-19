// lib/api-client.ts
import axios, { AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { tokenStorage, userStorage } from "./secure-store";

export const BASE_URL =
  process.env.EXPO_PUBLIC_AUTH_URL || "http://10.152.118.138:3000/api/v1";
const API_TIMEOUT_MS = 15000;

/**
 * Session expiry callback - set by AuthContext.
 * The AuthProvider owns the callback so it remains active across route changes.
 */
let onSessionExpired: (() => void) | null = null;

export const setSessionExpiredCallback = (callback: () => void) => {
  onSessionExpired = callback;
};

export const clearSessionExpiredCallback = () => {
  onSessionExpired = null;
};

const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: { "Content-Type": "application/json" },
});

export const publicApiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: { "Content-Type": "application/json" },
});

const isPublicAuthRequest = (url: unknown): boolean => {
  const requestUrl = String(url || "").toLowerCase().split("?")[0];

  return [
    "/mobile/auth/login",
    "/auth/register",
    "/password/forgot-password",
    "/password/reset-password",
  ].some((path) => requestUrl.endsWith(path));
};

const shouldSkipSessionRefresh = (url: unknown): boolean => {
  const requestUrl = String(url || "").toLowerCase().split("?")[0];

  return isPublicAuthRequest(requestUrl) || requestUrl.endsWith("/auth/logout");
};

// Request: Add Authorization header
apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  // Login and other public auth endpoints must not inherit a stale token from
  // the session that was just logged out.
  if (isPublicAuthRequest(config.url)) {
    return config;
  }

  const token = await tokenStorage.getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    console.log(`[api-client] Authorization header set for ${config.method?.toUpperCase()} ${config.url}`);
  } else {
    console.warn(`[api-client] ⚠️ No token available for ${config.method?.toUpperCase()} ${config.url}`);
  }
  return config;
});

// Response: Handle 401, refresh token
let isRefreshing = false;
let failedQueue: Array<{ resolve: (value?: unknown) => void; reject: (reason?: unknown) => void }> = [];

/**
 * A transaction PIN is a business credential, not the access-token
 * credential. The API currently reports an incorrect PIN as HTTP 401, so it
 * must not enter the access-token refresh/session-expiry path.
 */
const isTransactionPinFailure = (error: any): boolean => {
  if (error?.response?.status !== 401) return false;

  const requestUrl = String(error.config?.url || "").toLowerCase();
  const isTransactionRequest =
    requestUrl.includes("/user/topup") || requestUrl.includes("/bills/pay");
  if (!isTransactionRequest) return false;

  const message = [
    error.response?.data?.message,
    error.response?.data?.error,
  ]
    .filter((value): value is string => typeof value === "string")
    .join(" ")
    .toLowerCase();

  return message.includes("transaction pin") || message.includes("invalid pin");
};

const processQueue = (error: unknown | null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve();
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    console.log(`[api-client] Response error: ${error.response?.status} for ${originalRequest?.method?.toUpperCase()} ${originalRequest?.url}`);

    // Authentication failures from login/register/password flows are normal
    // form errors, not expired-session signals. Logout is also best-effort and
    // must never redirect the user into the session-expired flow.
    if (shouldSkipSessionRefresh(originalRequest?.url)) {
      return Promise.reject(error);
    }

    // The purchase/bill-payment APIs use 401 for an incorrect transaction
    // PIN. Preserve the authenticated session and let the purchase screen
    // display the validation error so the user can try again.
    if (isTransactionPinFailure(error)) {
      return Promise.reject(error);
    }

    // A request made without an access token cannot prove that an existing
    // session expired. This can happen when a profile request races with an
    // explicit logout, so leave the user on the current auth screen.
    const hadAuthorizationHeader = Boolean(
      originalRequest?.headers?.Authorization || originalRequest?.headers?.authorization
    );
    if (error.response?.status === 401 && !hadAuthorizationHeader) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && originalRequest?._retry) {
      // A request that is still unauthorized after a successful refresh is
      // also a dead session. Do not leave the current screen in a retry loop.
      onSessionExpired?.();
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(() => apiClient(originalRequest));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = await tokenStorage.getRefreshToken();
        
        if (!refreshToken) {
          console.warn("[api-client] No refresh token available, cannot refresh");
          // The original request was rejected and there is no credential
          // left that can restore it. This is a confirmed expired session.
          onSessionExpired?.();
          throw new Error("No refresh token available");
        }

        console.log("[api-client] Attempting token refresh with endpoint:", `${BASE_URL}/mobile/auth/refresh`);

        const response = await axios.post(
          `${BASE_URL}/mobile/auth/refresh`,
          {
            refreshToken,
          },
          { timeout: API_TIMEOUT_MS }
        );
        
        console.log("[api-client] Token refresh successful, response:", response.data);
        
        // Handle nested data structure (response.data.data) or flat structure
        const authData = response.data.data || response.data;

        // Save new access token
        if (authData.accessToken && typeof authData.accessToken === 'string') {
          console.log("[api-client] Saving new access token");
          await tokenStorage.setAccessToken(authData.accessToken);
          // Update the header on the original request
          originalRequest.headers.Authorization = `Bearer ${authData.accessToken}`;
        } else {
          console.warn("[api-client] No accessToken in refresh response:", authData);
        }
        
        // Save new refresh token (if backend rotated it)
        if (authData.refreshToken && typeof authData.refreshToken === 'string') {
          console.log("[api-client] Saving new refresh token");
          await tokenStorage.setRefreshToken(authData.refreshToken);
        }

        // Save updated user data (id, email, role) to SecureStore
        if (authData.id || authData.email || authData.role) {
          console.log("[api-client] Updating user cache with refreshed data");
          const userData = {
            id: authData.id,
            email: authData.email,
            role: authData.role,
          };
          await userStorage.setUser(userData);
          if (authData.role) {
            await userStorage.setUserRole(authData.role);
          }
        }

        processQueue(null);
        isRefreshing = false;

        console.log("[api-client] Retrying original request after token refresh");
        return apiClient(originalRequest);
      } catch (refreshError: any) {
        console.error("[api-client] Token refresh failed:", refreshError?.response?.data || refreshError?.message);
        processQueue(refreshError);
        isRefreshing = false;

        // Only a confirmed refresh-token rejection means the session is dead.
        // Timeouts, offline errors, and DNS failures must preserve the cached
        // user and allow the app to recover when connectivity returns.
        const refreshStatus = refreshError?.response?.status;
        if (refreshStatus === 401 || refreshStatus === 403) {
          onSessionExpired?.();
        }

        throw refreshError;
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
