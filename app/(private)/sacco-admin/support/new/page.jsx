"use client";

import { Suspense } from "react";
import NewTicketForm from "@/components/support/NewTicketForm";

export default function NewSupportTicketPage() {
  return (
    <div className="min-h-screen bg-stone-50/60 px-3 py-5 sm:px-6 lg:px-8">
      <Suspense fallback={null}>
        <NewTicketForm />
      </Suspense>
    </div>
  );
}
