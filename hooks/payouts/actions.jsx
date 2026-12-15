"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "../authentication/useAxiosAuth";
import { getPayoutRun, getPayoutRuns } from "@/services/savingspayouts";
import { getSavingsTransfers, getShareTransfers } from "@/services/savingstransfers";
import { getCheckoff } from "@/services/loanaccounts";

function useAuthed(key, fn, enabled = true) {
  const token = useAxiosAuth();
  const { data: session } = useSession();
  return useQuery({ queryKey: key, queryFn: () => fn(token), enabled: !!session?.user?.token && !!enabled });
}

export const useFetchPayoutRuns = () => useAuthed(["payout-runs"], getPayoutRuns);
export const useFetchPayoutRun = (reference) =>
  useAuthed(["payout-run", reference], (t) => getPayoutRun(reference, t), !!reference);
export const useFetchSavingsTransfers = (params = {}) =>
  useAuthed(["savings-transfers", params], (t) => getSavingsTransfers(params, t));
export const useFetchShareTransfers = (params = {}) =>
  useAuthed(["share-transfers", params], (t) => getShareTransfers(params, t));
export const useFetchCheckoff = (params = {}) =>
  useAuthed(["checkoff", params], (t) => getCheckoff(params, t), !!params.month);
