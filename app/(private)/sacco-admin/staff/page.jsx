"use client";

import { Suspense } from "react";
import StaffPage from "@/components/staff/StaffPage";

export default function StaffAndRolesPage() {
  return (
    <Suspense fallback={null}>
      <StaffPage />
    </Suspense>
  );
}
