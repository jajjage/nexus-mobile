import { useAuthContext } from "@/context/AuthContext";
import { tokenStorage } from "@/lib/secure-store";
import { installReferrerService } from "@/services/install-referrer.service";
import { authService } from "@/services/auth.service";
import { User } from "@/types/api.types";
import { LoginRequest, RegisterRequest } from "@/types/auth.types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import * as Device from "expo-device";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { toast } from "sonner-native";

// Query keys for React Query cache
export const authKeys = {
  all: ["auth"] as const,
  currentUser: () => [...authKeys.all, "current-user"] as const,
};

// ============================================================================
// MAIN AUTH HOOK - uses React Query to fetch user profile
// ============================================================================

export function useAuth() {
  const { user, setUser, isLoading, setIsLoading, isSessionExpired, isLocalBiometricSetup } = useAuthContext();
  
  // Check if we have a token stored (enables the query)
  const [hasToken, setHasToken] = useState<boolean | null>(null);

  useEffect(() => {
    const checkToken = async () => {
      const accessToken = await tokenStorage.getAccessToken();
      const refreshToken = await tokenStorage.getRefreshToken();
      
      // CRITICAL: Both tokens missing = logged out state
      const canAuthenticate = !!accessToken || !!refreshToken;
      setHasToken(canAuthenticate);
      
      if (!canAuthenticate) {
        // An expired session has already cleared the credentials. Do not call
        // setUser(null) here because that route must keep the expiry flag set
        // while it redirects to the session-expired screen.
        if (!isSessionExpired) {
          setUser(null);
        }
        setIsLoading(false);
      }
    };
    checkToken();
  }, [isSessionExpired, setUser, setIsLoading]);

  // Fetch user profile - this determines if user is authenticated
  const query = useQuery<User, AxiosError>({
    queryKey: authKeys.currentUser(),
    queryFn: async () => {
      const profile = await authService.getProfile();
      return profile;
    },
    staleTime: 3 * 60 * 1000, // 3 minutes (access token valid for 15 min, so safe to cache 3 min)
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: false,
    enabled: hasToken === true && !isSessionExpired, // Don't fetch if session is expired
  });

  // Sync query result to context
  // IMPORTANT: Preserve device-local flags that shouldn't be overwritten by API
  // Sync query result to context
  // IMPORTANT: Preserve device-local flags that shouldn't be overwritten by API
  useEffect(() => {
    if (query.isSuccess && query.data) {
      // console.log('[useAuth] Query success, data from backend:', JSON.stringify({
      //     hasPin: query.data.hasPin,
      //     hasPasscode: query.data.hasPasscode,
      //     hasBiometric: query.data.hasBiometric
      // }, null, 2));

      // hasBiometric is device-specific and managed locally
      // hasPin and hasPasscode might be stale from backend due to eventual consistency
      const localHasBiometric = user?.hasBiometric;
      const localHasPin = user?.hasPin;
      const localHasPasscode = user?.hasPasscode;
      
      const mergedUser = {
        ...query.data,
        // Preserve local state if it's true (optimistic update)
        hasBiometric: localHasBiometric === true ? true : query.data.hasBiometric,
        hasPin: localHasPin === true ? true : query.data.hasPin,
        hasPasscode: localHasPasscode === true ? true : query.data.hasPasscode,
      };
      
      // Deep comparison to prevent infinite loop / unnecessary updates
      if (JSON.stringify(mergedUser) !== JSON.stringify(user)) {
         setUser(mergedUser);
      }
      setIsLoading(false);
    }
  }, [query.isSuccess, query.data, user]);

  // Handle auth errors
  useEffect(() => {
    if (query.isError) {
      const status = query.error?.response?.status;
      console.warn("[useAuth] Profile fetch failed, keeping session:", status, query.error?.message);
      setIsLoading(false);
    }
  }, [query.isError, query.error, setIsLoading]);

  // isAuthenticated check as per MOBILE_AUTH_STATE_GUIDE.md
  const isAuthenticated = 
    user !== null && 
    !isSessionExpired && 
    user.isSuspended === false;
    
  const isAdmin = user?.role === "admin";

  return {
    user,
    isAuthenticated,
    isAdmin,
    isSessionExpired,
    isLoading: hasToken === null || isLoading || query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    isLocalBiometricSetup,
    // Permission helpers
    checkPermission: (permission: string) => user?.permissions?.includes(permission) ?? false,
    checkRole: (role: string) => user?.role === role,
  };
}

// ============================================================================
// LOGIN HOOK
// ============================================================================

export function useLogin() {
  const { setUser, setIsLoading, clearSessionExpired } = useAuthContext();
  const queryClient = useQueryClient();
  const [isNavigating, setIsNavigating] = useState(false);

  const mutation = useMutation({
    onMutate: () => {
      // A fresh credential attempt should not inherit an expiry flag from a
      // request that raced with the preceding logout.
      clearSessionExpired();
    },
    mutationFn: async (credentials: { email?: string; phone?: string; password: string; totpCode?: string }) => {
      const deviceId = Device.deviceName || Device.modelName || "unknown-device";
      
      // Build clean login data - only include defined values
      const loginData: LoginRequest = {
        password: credentials.password,
        deviceId,
      };
      
      // Only add email if defined
      if (credentials.email) {
        loginData.email = credentials.email;
      }
      
      // Only add phone if defined
      if (credentials.phone) {
        loginData.phone = credentials.phone;
      }
      
      // Only add totpCode if defined
      if (credentials.totpCode) {
        loginData.totpCode = credentials.totpCode;
      }
      
      console.log('\n[LOGIN_DEBUG] 🔌 useAuth.ts - Final payload with deviceId:', JSON.stringify({
        email: loginData.email,
        phone: loginData.phone,
        password: '***masked***',
        deviceId: loginData.deviceId,
        totpCode: loginData.totpCode ? '***present***' : 'undefined',
      }, null, 2));
      
      return authService.login(loginData);
    },
    onSuccess: async (response) => {
      // Show global loader to cover the transition and data fetching
      setIsLoading(true);

      try {
        if ((response as any)?.user) {
          const loginUser = (response as any).user as User;
          setUser(loginUser);
          queryClient.setQueryData(authKeys.currentUser(), loginUser);
        }

        // Wait a moment to ensure token is persisted to SecureStore
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Verify token is actually stored before fetching profile
        const storedToken = await tokenStorage.getAccessToken();
        if (!storedToken) {
          throw new Error("Token not persisted after login");
        }
        
        console.log("[useLogin] Token verified, fetching profile...");
        
        // Fetch full profile
        const profile = await authService.getProfile();
        
        // Update React Query cache
        queryClient.setQueryData(authKeys.currentUser(), profile);
        
        // Update Context State
        setUser(profile);

        // Pre-fetch critical home screen data if possible (e.g. balance)
        // await queryClient.prefetchQuery(...) // Optional

        toast.success("Welcome back! 👋", {
          description: "Login successful",
        });
        
        setIsNavigating(true);
        router.replace("/(tabs)");
      } catch (error: any) {
        const status = error?.response?.status;
        const message =
          error?.response?.data?.message ||
          (status === 403
            ? "Your account is not allowed to access profile data right now."
            : "Could not load user profile");

        console.error(
          "[useLogin] Failed to fetch profile after login:",
          status,
          error?.response?.data || error?.message
        );

        const fallbackUser = (response as any)?.user;
        if (fallbackUser) {
          setUser(fallbackUser);
          queryClient.setQueryData(authKeys.currentUser(), fallbackUser);
          toast.success("Welcome back! 👋", {
            description: "Login successful",
          });
          setIsNavigating(true);
          router.replace("/(tabs)");
        } else {
          toast.error("Login Failed", { description: message });
        }
      } finally {
        // Hide loader after a short delay to allow Home screen to render
        setTimeout(() => {
          setIsLoading(false);
        }, 500); 
      }
    },
    onError: (error: AxiosError<any>) => {
      const message = error.response?.data?.message || "Login failed. Please try again.";
      toast.error("Login Failed", {
        description: message,
      });
      setIsLoading(false);
    },
  });

  // Extract error message for inline display
  const errorMessage = mutation.error 
    ? (mutation.error as AxiosError<any>).response?.data?.message || "Login failed"
    : null;

  return {
    ...mutation,
    isNavigating,
    errorMessage,
  };
}

// ============================================================================
// LOGOUT HOOK
// ============================================================================

export function useLogout() {
  const { setUser, clearSessionExpired } = useAuthContext();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authService.logout,
    onSuccess: () => {
      clearSessionExpired();
      setUser(null);
      queryClient.clear();
      router.replace("/(auth)/login");
    },
    onError: () => {
      // Force logout even on error
      clearSessionExpired();
      setUser(null);
      queryClient.clear();
      router.replace("/(auth)/login");
    },
  });
}

// ============================================================================
// REGISTER HOOK
// ============================================================================

export function useRegister() {
  const [isNavigating, setIsNavigating] = useState(false);
  const mutation = useMutation({
    mutationFn: (data: RegisterRequest) => authService.register(data),
    onSuccess: () => {
      installReferrerService.clearPendingAgentCode();
      toast.success("Account Created! 🎉", {
        description: "Please login with your credentials",
      });
      setIsNavigating(true);
      router.replace("/(auth)/login");
    },
    onError: (error: AxiosError<any>) => {
      const message = error.response?.data?.message || "Registration failed. Please try again.";
      toast.error("Registration Failed", {
        description: message,
      });
    },
  });

  // Extract error message for inline display
  const errorMessage = mutation.error 
    ? (mutation.error as AxiosError<any>).response?.data?.message || "Registration failed"
    : null;

  return {
    ...mutation,
    isNavigating,
    errorMessage,
  };
}

// ============================================================================
// FORGOT PASSWORD HOOK
// ============================================================================

export function useForgotPassword() {
  return useMutation({
    mutationFn: authService.forgotPassword,
    onSuccess: () => {
      Alert.alert("Success", "Password reset email sent!");
    },
    onError: (error: AxiosError<any>) => {
      const message = error.response?.data?.message || "Failed to send reset email";
      Alert.alert("Error", message);
    },
  });
}
