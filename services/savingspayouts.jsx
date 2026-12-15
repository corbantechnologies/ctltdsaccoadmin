"use client";

import { apiActions, getAllPages } from "@/tools/axios";

// Payout runs: pay out (or move) a saving type such as holiday savings for
// many members at once. One person prepares the run, another approves it.
const BASE = "/api/v1/savingspayouts";

export const getPayoutRuns = (token) => getAllPages(`${BASE}/`, token);
export const getPayoutRun = async (reference, token) => (await apiActions.get(`${BASE}/${reference}/`, token)).data;
export const createPayoutRun = async (values, token) => (await apiActions.post(`${BASE}/`, values, token)).data;
export const updatePayoutRun = async (reference, values, token) =>
  (await apiActions.patch(`${BASE}/${reference}/`, values, token)).data;
export const updatePayoutLine = async (reference, lineId, values, token) =>
  (await apiActions.patch(`${BASE}/${reference}/lines/${lineId}/`, values, token)).data;
export const payoutRunAction = async (reference, op, values, token) =>
  (await apiActions.post(`${BASE}/${reference}/${op}/`, values || {}, token)).data;

export const downloadPayoutCsv = async (reference, token) => {
  const res = await apiActions.get(`${BASE}/${reference}/csv/`, { ...token, responseType: "blob" });
  return res.data;
};
export const uploadPayoutCsv = async (reference, file, token) => {
  const form = new FormData();
  form.append("file", file);
  const res = await apiActions.post(`${BASE}/${reference}/csv/`, form, {
    ...token,
    headers: { ...(token?.headers || {}), "Content-Type": "multipart/form-data" },
  });
  return res.data;
};
