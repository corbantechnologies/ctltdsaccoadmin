"use client";

import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "../authentication/useAxiosAuth";
import { getApprovals } from "@/services/approvals";

const hasToken = (token) => !!token?.headers?.Authorization && !/undefined|null/.test(token.headers.Authorization);

/**
 * What is waiting on admins. Kept under the "setup-mode" key so approving or
 * rejecting an upload refreshes it straight away.
 */
export function useApprovals(summary = false) {
  const token = useAxiosAuth();
  return useQuery({
    queryKey: ["setup-mode", "approvals", summary ? "summary" : "full"],
    queryFn: () => getApprovals(summary, token),
    enabled: hasToken(token),
    refetchInterval: 60 * 1000,
    // A 403 or 401 won't change by retrying; don't hammer the API.
    retry: (count, err) => ![401, 403].includes(err?.response?.status) && count < 2,
  });
}
