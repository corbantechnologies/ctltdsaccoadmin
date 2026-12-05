"use client";

import { Suspense } from "react";
import StaffForm from "@/components/staff/StaffForm";

export default function NewStaffPage() {
  return (
    <Suspense fallback={null}>
      <StaffForm />
    </Suspense>
  );
}
