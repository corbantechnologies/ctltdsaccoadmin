"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "../authentication/useAxiosAuth";
import { getMemberExit, getMemberExits, previewMemberExit } from "@/services/memberexits";

function useAuthed(key, fn, enabled = true) {
  const token = useAxiosAuth();
  const { data: session } = useSession();
  return useQuery({ queryKey: key, queryFn: () => fn(token), enabled: !!session?.user?.token && !!enabled });
}

export const useFetchMemberExits = (params = {}) => useAuthed(["member-exits", params], (t) => getMemberExits(params, t));
export const useFetchMemberExit = (reference) =>
  useAuthed(["member-exit", reference], (t) => getMemberExit(reference, t), !!reference);
export const useFetchExitPreview = (memberNo) =>
  useAuthed(["member-exit-preview", memberNo], (t) => previewMemberExit(memberNo, t), !!memberNo);
