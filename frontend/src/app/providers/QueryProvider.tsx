import { QueryClient, QueryClientProvider } from "@tanstack/solid-query";
import type { ParentProps } from "solid-js";

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });
}

const defaultClient = createQueryClient();

export function QueryProvider(props: ParentProps<{ client?: QueryClient }>) {
  return (
    <QueryClientProvider client={props.client ?? defaultClient}>
      {props.children}
    </QueryClientProvider>
  );
}
