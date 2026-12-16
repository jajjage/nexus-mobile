import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient } from "@tanstack/react-query";

import { categoryService } from "@/services/category.service";

const CATEGORIES_CACHE_KEY = "@nexus/catalog/data/categories";
const DATA_CATEGORIES_QUERY_KEY = ["categories", "data"] as const;

type CatalogCacheEntry<T> = {
  value: T;
  savedAt?: number;
};

async function hydrateCatalog(queryClient: QueryClient) {
  const storedCategories = await AsyncStorage.getItem(CATEGORIES_CACHE_KEY);

  if (storedCategories) {
    try {
      const cached = JSON.parse(storedCategories) as CatalogCacheEntry<unknown>;
      if (Array.isArray(cached?.value)) {
        queryClient.setQueryData(DATA_CATEGORIES_QUERY_KEY, cached.value, {
          updatedAt: cached.savedAt || 0,
        });
      }
    } catch {
      await AsyncStorage.removeItem(CATEGORIES_CACHE_KEY);
    }
  }
}

export async function warmDataCatalog(queryClient: QueryClient) {
  await hydrateCatalog(queryClient);

  const categories = await queryClient.fetchQuery({
      queryKey: DATA_CATEGORIES_QUERY_KEY,
      queryFn: () => categoryService.getAll("data"),
      staleTime: 1000 * 60 * 60,
    });

  await AsyncStorage.setItem(
      CATEGORIES_CACHE_KEY,
      JSON.stringify({ value: categories, savedAt: Date.now() })
    );
}

