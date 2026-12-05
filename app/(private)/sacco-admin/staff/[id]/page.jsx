"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import StaffForm from "@/components/staff/StaffForm";

export default function StaffUserPage() {
  const { id } = useParams();
  return (
    <Suspense fallback={null}>
      <StaffForm id={id} />
    </Suspense>
  );
}
