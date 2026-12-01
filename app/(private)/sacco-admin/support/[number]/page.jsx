"use client";

import { useParams } from "next/navigation";
import TicketView from "@/components/support/TicketView";

export default function SupportTicketPage() {
  const { number } = useParams();
  return (
    <div className="min-h-screen bg-stone-50/60 px-3 py-5 sm:px-6 lg:px-8">
      <TicketView number={number} />
    </div>
  );
}
