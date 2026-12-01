"use client";

import { useParams } from "next/navigation";
import TicketView from "@/components/support/TicketView";

export default function SupportTicketPage() {
  const { number } = useParams();
  return (
    <div className="w-full">
      <TicketView number={number} />
    </div>
  );
}
