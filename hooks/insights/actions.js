"use client";

import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "../authentication/useAxiosAuth";
import { getAskStatus, getEarlyWarning, getForecast, getHealth, getLoanRisk, getUnusual } from "@/services/insights";

const hasToken = (token) => !!token?.headers?.Authorization && !/undefined|null/.test(token.headers.Authorization);
const noRetryOnAuth = (count, err) => ![401, 403, 404].includes(err?.response?.status) && count < 2;

function useInsight(key, fn, enabled = true) {
  const token = useAxiosAuth();
  return useQuery({
    queryKey: ["insights", ...key],
    queryFn: () => fn(token),
    enabled: hasToken(token) && enabled,
    retry: noRetryOnAuth,
  });
}

export const useHealth = () => useInsight(["health"], (t) => getHealth(null, t));
export const useUnusual = (days) => useInsight(["unusual", days], (t) => getUnusual(days, t));
export const useEarlyWarning = (days) => useInsight(["early-warning", days], (t) => getEarlyWarning(days, t));
export const useForecast = (months) => useInsight(["forecast", months], (t) => getForecast(months, t));
export const useLoanRisk = (application) => useInsight(["loan-risk", application], (t) => getLoanRisk(application, t), !!application);
export const useAskStatus = () => useInsight(["ask-status"], (t) => getAskStatus(t));
