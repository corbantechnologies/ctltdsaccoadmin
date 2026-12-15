"use client";

import { apiActions } from "@/tools/axios";

// Everything waiting on admins, gathered by the API (/api/v1/approvals/).
// summary=true leaves out the items, for the dashboard card and menu badge.
export const getApprovals = async (summary, token) =>
  (await apiActions.get(`/api/v1/approvals/${summary ? "?summary=1" : ""}`, token)).data;
