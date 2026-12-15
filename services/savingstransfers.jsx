"use client";

import { apiActions, getAllPages } from "@/tools/axios";

// Moving savings between a member's saving types, or to another member, and
// transferring share capital held as a fee type.
const BASE = "/api/v1/savingstransfers";

export const getSavingsTransfers = (params, token) => getAllPages(`${BASE}/`, token, params);
export const createSavingsTransfer = async (values, token) => (await apiActions.post(`${BASE}/`, values, token)).data;
export const reverseSavingsTransfer = async (reference, reason, token) =>
  (await apiActions.post(`${BASE}/${reference}/reverse/`, { reason }, token)).data;
export const getShareTransfers = (params, token) => getAllPages(`${BASE}/shares/`, token, params);
export const createShareTransfer = async (values, token) =>
  (await apiActions.post(`${BASE}/shares/`, values, token)).data;
