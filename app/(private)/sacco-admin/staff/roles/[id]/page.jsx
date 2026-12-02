"use client";

import { useParams } from "next/navigation";
import RoleForm from "@/components/staff/RoleForm";

export default function RolePage() {
  const { id } = useParams();
  return <RoleForm id={id} />;
}
