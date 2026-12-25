"use client";

import { apiActions, apiMultipartActions } from "@/tools/axios";

// Smart insights (/api/v1/insights/). Every call only reads; POSTs carry
// inputs (rows, a file, rates, a question) and save nothing.
const base = "/api/v1/insights";

export const matchMembers = async (rows, token) => (await apiActions.post(`${base}/match-members/`, { rows }, token)).data;
export const getHealth = async (expected, token) =>
  (expected ? await apiActions.post(`${base}/health/`, { expected }, token) : await apiActions.get(`${base}/health/`, token)).data;
export const getUnusual = async (days, token) => (await apiActions.get(`${base}/unusual/?days=${days}`, token)).data;
export const getEarlyWarning = async (days, token) => (await apiActions.get(`${base}/early-warning/?days=${days}`, token)).data;
export const getForecast = async (months, token) => (await apiActions.get(`${base}/forecast/?months=${months}`, token)).data;
export const runSimulator = async (payload, token) => (await apiActions.post(`${base}/simulator/`, payload, token)).data;
export const getLoanRisk = async (application, token) =>
  (await apiActions.get(`${base}/loan-risk/?application=${encodeURIComponent(application)}`, token)).data;
export const getEligibility = async (memberNo, token) =>
  (await apiActions.get(`${base}/eligibility/${memberNo ? `?member_no=${encodeURIComponent(memberNo)}` : ""}`, token)).data;
export const getAskStatus = async (token) => (await apiActions.get(`${base}/ask/`, token)).data;
export const askQuestion = async (question, history, token) =>
  (await apiActions.post(`${base}/ask/`, { question, history }, { ...token, timeout: 180000 })).data;

export const reconcileRemittance = async (file, month, token) => {
  const form = new FormData();
  form.append("file", file);
  form.append("month", month);
  return (await apiMultipartActions.post(`${base}/remittance/`, form, token)).data;
};
