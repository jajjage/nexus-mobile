import { useQuery } from "@tanstack/react-query";
import { productService } from "@/services/product.service";
import { ProductQueryParams } from "@/types/product.types";
import { useAuthContext } from "@/context/AuthContext";

export const productKeys = {
  all: ["products"] as const,
  lists: () => [...productKeys.all, "list"] as const,
  list: (params: ProductQueryParams, userId = "anonymous", role = "anonymous") =>
    [...productKeys.lists(), userId, role, params] as const,
  details: () => [...productKeys.all, "detail"] as const,
  detail: (id: string) => [...productKeys.details(), id] as const,
};

export function useProducts(
  params?: ProductQueryParams,
  options?: { staleTime?: number; retry?: boolean | number }
) {
  const { user } = useAuthContext();

  return useQuery({
    // Product prices are role-resolved and the client has no reliable role-change
    // invalidation event. Always fetch fresh data when this screen mounts.
    queryKey: productKeys.list(params || {}, user?.userId, user?.role),
    queryFn: () => productService.getProducts(params),
    staleTime: options?.staleTime ?? 0,
    gcTime: 0,
    refetchOnMount: "always",
    retry: options?.retry,
    select: (response) => response.data, // Return just the payload (products + pagination)
  });
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: productKeys.detail(id),
    queryFn: () => productService.getProductById(id),
    enabled: !!id,
  });
}
