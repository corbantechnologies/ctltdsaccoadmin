"use client";

import { apiActions } from "@/tools/axios";

// Setup mode: a period for entering a SACCO's existing records, with member
// emails paused. See /api/v1/setup-mode/ in the API.
const BASE = "/api/v1/setup-mode";

export const getSetupMode = async (token) => (await apiActions.get(`${BASE}/`, token)).data;
export const startSetupMode = async (values, token) => (await apiActions.post(`${BASE}/start/`, values, token)).data;
export const updateSetupMode = async (values, token) => (await apiActions.patch(`${BASE}/current/`, values, token)).data;
export const closeSetupMode = async (values, token) => (await apiActions.post(`${BASE}/close/`, values, token)).data;
export const getSetupSessions = async (token) => (await apiActions.get(`${BASE}/sessions/`, token)).data;
export const getSetupSessionMembers = async (id, token) =>
  (await apiActions.get(`${BASE}/sessions/${id}/members/`, token)).data;

// Send activation links to the chosen members only.
export const sendActivationLinks = async (memberNos, token) =>
  (await apiActions.post("/api/v1/auth/resend-activation/all/", { member_nos: memberNos }, token)).data;

// Round 2: the closing checklist and the frozen session report.
export const getSetupChecks = async (token) => (await apiActions.get(`${BASE}/checks/`, token)).data;
export const getSetupSession = async (id, token) => (await apiActions.get(`${BASE}/sessions/${id}/`, token)).data;
export const getLoansAwaitingGL = async (token) => (await apiActions.get(`${BASE}/loans-awaiting-gl/`, token)).data;

// Round 3: uploads made in setup mode wait for approval.
export const getStagedUploads = async (sessionId, token) =>
  (await apiActions.get(`${BASE}/uploads/${sessionId ? `?session=${sessionId}` : ""}`, token)).data;
export const getStagedUpload = async (id, token) => (await apiActions.get(`${BASE}/uploads/${id}/`, token)).data;
export const decideStagedUpload = async (id, action, note, token) =>
  (await apiActions.post(`${BASE}/uploads/${id}/${action}/`, { note }, token)).data;
