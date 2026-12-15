"use client";

import { apiActions, getAllPages } from "@/tools/axios";

// Member exits: settle and close a member who leaves or has died.
const BASE = "/api/v1/memberexits";

export const getMemberExits = (params, token) => getAllPages(`${BASE}/`, token, params);
export const getMemberExit = async (reference, token) => (await apiActions.get(`${BASE}/${reference}/`, token)).data;
export const previewMemberExit = async (memberNo, token) =>
  (await apiActions.get(`${BASE}/preview/${encodeURIComponent(memberNo)}/`, token)).data;
export const createMemberExit = async (values, token) => (await apiActions.post(`${BASE}/`, values, token)).data;
export const updateMemberExit = async (reference, values, token) =>
  (await apiActions.patch(`${BASE}/${reference}/`, values, token)).data;
export const memberExitAction = async (reference, op, token) =>
  (await apiActions.post(`${BASE}/${reference}/${op}/`, {}, token)).data;

export const uploadExitDocument = async (reference, file, documentType, token) => {
  const form = new FormData();
  form.append("file", file);
  if (documentType) form.append("document_type", documentType);
  const res = await apiActions.post(`${BASE}/${reference}/document/`, form, {
    ...token,
    headers: { ...(token?.headers || {}), "Content-Type": "multipart/form-data" },
  });
  return res.data;
};
export const downloadExitDocument = async (reference, token) => {
  const res = await apiActions.get(`${BASE}/${reference}/document/`, { ...token, responseType: "blob" });
  return res.data;
};
