"use client";

import { Suspense } from "react";
import ConvertMember from "@/components/staff/ConvertMember";

export default function ConvertMemberPage() {
  return (
    <Suspense fallback={null}>
      <ConvertMember />
    </Suspense>
  );
}
