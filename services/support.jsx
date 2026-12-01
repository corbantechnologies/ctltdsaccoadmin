"use client";

import { apiActions } from "@/tools/axios";

// Support desk: members log issues, admins answer them.
export const getTickets = async (params, token) => {
  const response = await apiActions?.get("/api/v1/support/tickets/", { ...token, params });
  return response?.data?.results ?? [];
};

export const getTicket = async (number, token) => {
  const response = await apiActions?.get(`/api/v1/support/tickets/${number}/`, token);
  return response?.data;
};

export const createTicket = async (values, token) => {
  const response = await apiActions?.post("/api/v1/support/tickets/", values, token);
  return response?.data;
};

export const updateTicket = async (number, values, token) => {
  const response = await apiActions?.patch(`/api/v1/support/tickets/${number}/`, values, token);
  return response?.data;
};

export const replyToTicket = async (number, values, token) => {
  const response = await apiActions?.post(`/api/v1/support/tickets/${number}/reply/`, values, token);
  return response?.data;
};

export const getSupportSummary = async (token) => {
  const response = await apiActions?.get("/api/v1/support/summary/", token);
  return response?.data;
};

export const getSupportOptions = async (token) => {
  const response = await apiActions?.get("/api/v1/support/options/", token);
  return response?.data;
};
