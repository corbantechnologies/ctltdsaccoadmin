"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { useFetchMemberExits } from "@/hooks/memberexits/actions";
import SubPage from "@/components/general/SubPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Empty, Loading, StatusBadge } from "@/components/accounting/ui";

// Member exits: members who leave the SACCO, are expelled or have died.
export default function MemberExits() {
  const [status, setStatus] = useState("");
  const { data: exits, isLoading } = useFetchMemberExits(status ? { status } : {});

  return (
    <SubPage
      backHref="/sacco-admin/members"
      backLabel="Members"
      title="Member exits"
      icon={LogOut}
      description="Settle and close a member who leaves, is expelled or has died: loans offset from savings, shares transferred or refunded, the rest paid out. One admin prepares, another approves."
    >
      <div className="flex flex-wrap items-center gap-2">
        <select
          className="h-8 rounded border border-stone-300 bg-white px-2 text-xs"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All</option>
          <option value="Draft">Draft</option>
          <option value="Submitted">Waiting for approval</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
        <Button asChild size="sm" className="ml-auto">
          <Link href="/sacco-admin/member-exits/new">Start an exit</Link>
        </Button>
      </div>
      <Card className="shadow-sm">
        <CardContent className="p-0">
          {isLoading ? (
            <Loading />
          ) : !exits?.length ? (
            <Empty>No member exits yet. Start one here or from the member&apos;s page (Actions, Exit Member).</Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Notice date</TableHead>
                  <TableHead>Exit date</TableHead>
                  <TableHead>Prepared by</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exits.map((x) => (
                  <TableRow key={x.reference}>
                    <TableCell>
                      <Link href={`/sacco-admin/member-exits/${x.reference}`} className="font-medium hover:underline">
                        {x.member_name}
                      </Link>{" "}
                      <span className="text-stone-400">({x.member})</span>
                    </TableCell>
                    <TableCell>{x.exit_type}</TableCell>
                    <TableCell>{x.notice_date}</TableCell>
                    <TableCell>{x.exit_date || "-"}</TableCell>
                    <TableCell>{x.created_by || "-"}</TableCell>
                    <TableCell><StatusBadge status={x.status === "Submitted" ? "Pending" : x.status} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </SubPage>
  );
}
