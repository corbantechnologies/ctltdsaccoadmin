"use client";

import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "../authentication/useAxiosAuth";
import { getRole, getRoles, getStaff, getStaffActivity, getStaffUser } from "@/services/staff";

const hasToken = (token) => !!token?.headers?.Authorization && !/undefined|null/.test(token.headers.Authorization);

export function useFetchStaff() {
  const token = useAxiosAuth();
  return useQuery({ queryKey: ["staff"], queryFn: () => getStaff(token), enabled: hasToken(token) });
}

export function useFetchStaffUser(id) {
  const token = useAxiosAuth();
  return useQuery({ queryKey: ["staff", id], queryFn: () => getStaffUser(id, token), enabled: !!id && hasToken(token) });
}

export function useFetchRoles() {
  const token = useAxiosAuth();
  return useQuery({ queryKey: ["staff-roles"], queryFn: () => getRoles(token), enabled: hasToken(token) });
}

export function useFetchRole(id) {
  const token = useAxiosAuth();
  return useQuery({ queryKey: ["staff-roles", id], queryFn: () => getRole(id, token), enabled: !!id && hasToken(token) });
}

export function useFetchStaffActivity(params = {}) {
  const token = useAxiosAuth();
  return useQuery({
    queryKey: ["staff-activity", params],
    queryFn: () => getStaffActivity(params, token),
    enabled: hasToken(token),
  });
}
