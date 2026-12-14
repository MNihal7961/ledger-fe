import { QueryClient } from "@tanstack/react-query";
import type { ApiError } from "./ApiError.ts";

declare module "@tanstack/react-query" {
  interface Register {
    defaultError: ApiError;
  }
}

const isRetryable = (error: ApiError) =>
  error.status === 0 || error.status >= 500;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => failureCount < 2 && isRetryable(error),
    },
    mutations: {
      retry: false,
    },
  },
});
