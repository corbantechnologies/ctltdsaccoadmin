"use client";

import { apiActions } from "@/tools/axios";

export const getReversals = async (token, params = {}) => {
  const response = await apiActions?.get("/api/v1/reversals/", {
    ...token,
    params,
  });
  return response?.data?.results;
};

export const reverseLoanPayment = async (reference, values, token) => {
  const response = await apiActions?.post(
    `/api/v1/reversals/loan-payment/${reference}/`,
    values,
    token
  );
  return response?.data;
};

export const reverseSavingsDeposit = async (reference, values, token) => {
  const response = await apiActions?.post(
    `/api/v1/reversals/savings-deposit/${reference}/`,
    values,
    token
  );
  return response?.data;
};

export const reverseFeePayment = async (reference, values, token) => {
  const response = await apiActions?.post(
    `/api/v1/reversals/fee-payment/${reference}/`,
    values,
    token
  );
  return response?.data;
};

// Bulk reversal (reversals/bulk.py in the API). type: savings_deposit | fee_payment | loan_payment
export const getReversalCandidates = async (token, params = {}) => {
  const response = await apiActions?.get("/api/v1/reversals/candidates/", { ...token, params });
  return response?.data;
};

// { items: [{type, reference}], reason, dry_run, use_original_dates }
export const bulkReverse = async (values, token) => {
  const response = await apiActions?.post("/api/v1/reversals/bulk/", values, token);
  return response?.data;
};

// Reverses everything an upload created. { reason, dry_run, use_original_dates }
export const undoUpload = async (reference, values, token) => {
  const response = await apiActions?.post(`/api/v1/transactions/uploads/${reference}/undo/`, values, token);
  return response?.data;
};
