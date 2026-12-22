"use client";

import { apiActions } from "@/tools/axios";

// SACCO Admins
export const createLoanRepayment = async (values, token) => {
  const response = await apiActions?.post(
    "/api/v1/loanpayments/",
    values,
    token
  );
  return response?.data;
};

export const getLoanRepayments = async (token) => {
  const response = await apiActions?.get("/api/v1/loanpayments/", token);
  return response?.data?.results;
};

export const getLoanRepayment = async (reference, token) => {
  const response = await apiActions?.get(
    `/api/v1/loanpayments/${reference}/`,
    token
  );
  return response?.data;
};

// Bulk repayments for any loan product: a CSV/Excel file, one row per
// payment. dry_run checks the whole file and saves nothing; a real upload
// saves all rows or none.
export const downloadBulkRepaymentTemplate = async (params, token) =>
  (await apiActions.get("/api/v1/loanpayments/bulk/template/", { ...token, params, responseType: "blob" })).data;

export const uploadBulkRepayments = async ({ file, payment_method, transaction_date, dry_run }, token) => {
  const form = new FormData();
  form.append("file", file);
  if (payment_method) form.append("payment_method", payment_method);
  if (transaction_date) form.append("transaction_date", transaction_date);
  form.append("dry_run", dry_run ? "true" : "false");
  const res = await apiActions.post("/api/v1/loanpayments/bulk/upload/", form, {
    ...token,
    headers: { ...(token?.headers || {}), "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

// MPesa
export const createLoanRepaymentMpesa = async (values, token) => {
  const response = await apiActions?.post(
    "/api/v1/loanpayments/list/mpesa/",
    values,
    token
  );
  return response?.data;
};

export const getMpesaLoanPayment = async (reference, token) => {
  const response = await apiActions?.get(
    `/api/v1/loanpayments/list/mpesa/${reference}/`,
    token
  );
  return response?.data;
};

// Admin GL Retry
export const retryLoanPaymentAccounting = async (reference, token) => {
  const response = await apiActions?.post(
    `/api/v1/loanpayments/${reference}/accounting/retry/`,
    {},
    token
  );
  return response?.data;
};
