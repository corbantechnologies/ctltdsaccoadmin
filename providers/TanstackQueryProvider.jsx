"use client";

import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { subscribeWrites } from "@/lib/pendingRequests";

function TanstackQueryProvider({ children }) {
  // One client for the life of the page (a new one each render dropped the cache).
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 60000 },
        },
      })
  );

  // After anything is saved, refresh every query on screen and mark the rest
  // stale, so counts, banners and lists elsewhere show the change.
  useEffect(() => {
    let timer = null;
    const unsubscribe = subscribeWrites(() => {
      clearTimeout(timer);
      timer = setTimeout(() => queryClient.invalidateQueries(), 300);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [queryClient]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

export default TanstackQueryProvider;
