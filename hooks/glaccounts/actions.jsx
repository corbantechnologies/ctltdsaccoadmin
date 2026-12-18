"use client";

import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "../authentication/useAxiosAuth";
import { getGLAccount, getGLAccounts, getPaginatedGLAccounts } from "@/services/glaccounts";

// Wait for the session token: a request sent with "Token undefined" gets 401.
const hasToken = (token) => !!token?.headers?.Authorization && !/undefined|null/.test(token.headers.Authorization);

export function useFetchGLAccounts() {
    const token = useAxiosAuth();

    return useQuery({
        queryKey: ["glaccounts"],
        queryFn: () => getGLAccounts(token),
        enabled: hasToken(token),
    });
}

export function useFetchPaginatedGLAccounts(params = {}) {
    const token = useAxiosAuth();

    return useQuery({
        queryKey: ["paginated_glaccounts", params],
        queryFn: () => getPaginatedGLAccounts(token, params),
        enabled: hasToken(token),
    });
}

export function useFetchGLAccount(reference) {
    const token = useAxiosAuth();

    return useQuery({
        queryKey: ["glaccount", reference],
        queryFn: () => getGLAccount(reference, token),
        enabled: !!reference && hasToken(token),
    });
}
