"use client";

import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "../authentication/useAxiosAuth";
import { getSupportOptions, getSupportSummary, getTicket, getTickets } from "@/services/support";

const hasToken = (token) => !!token?.headers?.Authorization && !/undefined|null/.test(token.headers.Authorization);

export function useFetchTickets(params = {}) {
  const token = useAxiosAuth();
  return useQuery({
    queryKey: ["support-tickets", params],
    queryFn: () => getTickets(params, token),
    enabled: hasToken(token),
  });
}

export function useFetchTicket(number) {
  const token = useAxiosAuth();
  return useQuery({
    queryKey: ["support-ticket", number],
    queryFn: () => getTicket(number, token),
    enabled: !!number && hasToken(token),
    refetchInterval: 30000,
  });
}

export function useSupportSummary() {
  const token = useAxiosAuth();
  return useQuery({
    queryKey: ["support-summary"],
    queryFn: () => getSupportSummary(token),
    enabled: hasToken(token),
    refetchInterval: 60000,
  });
}

export function useSupportOptions() {
  const token = useAxiosAuth();
  return useQuery({
    queryKey: ["support-options"],
    queryFn: () => getSupportOptions(token),
    enabled: hasToken(token),
    staleTime: 5 * 60 * 1000,
  });
}
