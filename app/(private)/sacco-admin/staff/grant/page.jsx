"use client";

import { Suspense } from "react";
import GrantAccess from "@/components/staff/GrantAccess";

export default function GrantStaffAccessPage() {
  return (
    <Suspense fallback={null}>
      <GrantAccess />
    </Suspense>
  );
}
