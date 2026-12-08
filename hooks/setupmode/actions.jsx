"use client";

import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "../authentication/useAxiosAuth";
import { getSetupMode, getSetupSessionMembers, getSetupSessions } from "@/services/setupmode";

const hasToken = (token) => !!token?.headers?.Authorization && !/undefined|null/.test(token.headers.Authorization);

/** Whether setup mode is on. Checked every minute for the banner. */
export function useSetupMode() {
  const token = useAxiosAuth();
  return useQuery({
    queryKey: ["setup-mode"],
    queryFn: () => getSetupMode(token),
    enabled: hasToken(token),
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

export function useSetupSessions() {
  const token = useAxiosAuth();
  return useQuery({ queryKey: ["setup-mode", "sessions"], queryFn: () => getSetupSessions(token), enabled: hasToken(token) });
}

export function useSetupSessionMembers(id) {
  const token = useAxiosAuth();
  return useQuery({
    queryKey: ["setup-mode", "members", id],
    queryFn: () => getSetupSessionMembers(id, token),
    enabled: !!id && hasToken(token),
  });
}
