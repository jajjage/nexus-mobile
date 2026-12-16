import apiClient from "@/lib/api-client";
import type {
  AirtimeNetwork,
  AirtimeToCashConfig,
  AirtimeToCashQuote,
  AirtimeToCashRequest,
} from "@/types/airtime-to-cash.types";

type ApiResponse<T> = { success: boolean; message: string; data: T };

export const airtimeToCashService = {
  async getNetworks() {
    const response = await apiClient.get<ApiResponse<AirtimeToCashConfig[]>>(
      "/airtime-to-cash/networks",
    );
    return response.data.data ?? [];
  },
  async quote(network: AirtimeNetwork, airtimeAmount: number) {
    const response = await apiClient.post<ApiResponse<AirtimeToCashQuote>>(
      "/airtime-to-cash/quotes",
      { network, airtimeAmount },
    );
    return response.data.data;
  },
  async acceptQuote(quoteId: string) {
    const response = await apiClient.post<ApiResponse<AirtimeToCashQuote>>(
      `/airtime-to-cash/quotes/${quoteId}/accept`,
    );
    return response.data.data;
  },
  async createRequest(input: {
    quoteId: string;
    acceptedQuote: true;
    bankName: string;
    bankCode?: string;
    accountName: string;
    accountNumber: string;
    idempotencyKey: string;
  }) {
    const { idempotencyKey, ...payload } = input;
    const response = await apiClient.post<ApiResponse<AirtimeToCashRequest>>(
      "/airtime-to-cash/requests",
      payload,
      { headers: { "X-Idempotency-Key": idempotencyKey } },
    );
    return response.data.data;
  },
  async getRequests(page = 1) {
    const response = await apiClient.get<
      ApiResponse<{
        requests: AirtimeToCashRequest[];
        pagination: {
          page: number;
          limit: number;
          total: number;
          totalPages: number;
        };
      }>
    >(`/airtime-to-cash/requests?page=${page}`);
    return response.data.data;
  },
};
