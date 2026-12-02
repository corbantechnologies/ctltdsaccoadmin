"use client";

import { useParams } from "next/navigation";
import StaffForm from "@/components/staff/StaffForm";

export default function StaffUserPage() {
  const { id } = useParams();
  return <StaffForm id={id} />;
}
