"use client";

import { apiActions } from "@/tools/axios";

// Staff users (bookkeepers, auditors) and their roles.
const BASE = "/api/v1/auth/staff";

export const getStaff = async (token) => (await apiActions.get(`${BASE}/`, token)).data;
export const getStaffUser = async (id, token) => (await apiActions.get(`${BASE}/${id}/`, token)).data;
export const createStaff = async (values, token) => (await apiActions.post(`${BASE}/`, values, token)).data;
export const updateStaff = async (id, values, token) => (await apiActions.patch(`${BASE}/${id}/`, values, token)).data;
export const resendStaffInvite = async (id, token) => (await apiActions.post(`${BASE}/${id}/invite/`, {}, token)).data;

export const previewConvert = async (memberNo, token) =>
  (await apiActions.get(`${BASE}/convert/`, { ...token, params: { member_no: memberNo } })).data;
export const convertMember = async (values, token) => (await apiActions.post(`${BASE}/convert/`, values, token)).data;

export const getRoles = async (token) => (await apiActions.get(`${BASE}/roles/`, token)).data;
export const getRole = async (id, token) => (await apiActions.get(`${BASE}/roles/${id}/`, token)).data;
export const createRole = async (values, token) => (await apiActions.post(`${BASE}/roles/`, values, token)).data;
export const updateRole = async (id, values, token) => (await apiActions.patch(`${BASE}/roles/${id}/`, values, token)).data;
export const deleteRole = async (id, token) => (await apiActions.delete(`${BASE}/roles/${id}/`, token)).data;

export const getStaffActivity = async (params, token) =>
  (await apiActions.get("/api/v1/auditlogs/", { ...token, params: { staff_only: true, page_size: 200, ...params } })).data;

// A member who is also staff ("hybrid"): they keep their member account.
export const previewGrant = async (memberNo, token) =>
  (await apiActions.get(`${BASE}/grant/`, { ...token, params: { member_no: memberNo } })).data;
export const grantStaffAccess = async (values, token) => (await apiActions.post(`${BASE}/grant/`, values, token)).data;
export const removeStaffAccess = async (id, token) => (await apiActions.post(`${BASE}/${id}/remove-access/`, {}, token)).data;
