"use client";

import { getLoanProductDetail, getLoanProducts } from "@/services/loanproducts";
import useAxiosAuth from "../authentication/useAxiosAuth";
import { useQuery } from "@tanstack/react-query";

// Wait for the session token: a request sent with "Token undefined" gets 401.
const hasToken = (token) => !!token?.headers?.Authorization && !/undefined|null/.test(token.headers.Authorization);

export function useFetchLoanProducts() {
  const token = useAxiosAuth();

  return useQuery({
    queryKey: ["loanProducts"],
    queryFn: () => getLoanProducts(token),
    enabled: hasToken(token),
  });
}

export function useFetchLoanProductDetail(reference) {
  const token = useAxiosAuth();

  return useQuery({
    queryKey: ["loanProduct", reference],
    queryFn: () => getLoanProductDetail(reference, token),
    enabled: !!reference && hasToken(token),
  });
}
