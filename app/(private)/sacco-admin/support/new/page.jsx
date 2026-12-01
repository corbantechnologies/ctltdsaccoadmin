"use client";

import { Suspense } from "react";
import NewTicketForm from "@/components/support/NewTicketForm";

export default function NewSupportTicketPage() {
  return (
    <div className="w-full">
      <Suspense fallback={null}>
        <NewTicketForm />
      </Suspense>
    </div>
  );
}
