"use client";

import React, { useState, useMemo } from "react";
import { format, isSameDay, isWithinInterval } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/page-dialog";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { updateWithdrawal } from "@/services/savingswithdrawals";
import toast from "react-hot-toast";

const getPageNumbers = (currentPage, totalPages) => {
  return [currentPage];
};;;


function WithdrawalsTable({ withdrawals, refetchWithdrawals }) {
  const token = useAxiosAuth();
  const [currentPage, setCurrentPage] = useState(1);
  const [specificDate, setSpecificDate] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState("");
  const [selectedWithdrawal, setSelectedWithdrawal] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const itemsPerPage = 5;

  // Filter and sort withdrawals
  const filteredWithdrawals = useMemo(() => {
    let filtered = withdrawals?.filter((withdrawal) => {
      const rawDate = withdrawal.transaction_date || withdrawal.created_at;
      const withdrawalDate = new Date(rawDate.includes("T") ? rawDate : `${rawDate}T00:00:00`);

      // Specific Date Filter
      if (specificDate) {
        const selectedDate = new Date(specificDate);
        if (!isSameDay(withdrawalDate, selectedDate)) return false;
      }

      // Date Range Filter
      if (startDate && endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        if (!isWithinInterval(withdrawalDate, { start, end })) return false;
      }

      // Status Filter
      if (status && withdrawal.transaction_status !== status) return false;

      return true;
    });

    // Sort: Pending first, then by created_at descending
    return filtered?.sort((a, b) => {
      if (
        a.transaction_status === "Pending" &&
        b.transaction_status !== "Pending"
      )
        return -1;
      if (
        a.transaction_status !== "Pending" &&
        b.transaction_status === "Pending"
      )
        return 1;
      return new Date(b.transaction_date || b.created_at).getTime() - new Date(a.transaction_date || a.created_at).getTime();
    });
  }, [withdrawals, specificDate, startDate, endDate, status]);

  // Pagination logic
  const totalItems = filteredWithdrawals?.length || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const paginatedWithdrawals = filteredWithdrawals?.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const resetFilters = () => {
    setSpecificDate("");
    setStartDate("");
    setEndDate("");
    setStatus("");
    setCurrentPage(1);
  };

  const handleView = (withdrawal) => {
    setSelectedWithdrawal(withdrawal);
    setIsModalOpen(true);
  };

  const handleApprove = async (identity) => {
    try {
      await updateWithdrawal(
        identity,
        { transaction_status: "Approved" },
        token,
      );
      toast.success("Withdrawal approved successfully");
      refetchWithdrawals();
      setIsModalOpen(false);
    } catch (error) {
      const data = error?.response?.data;
      toast.error(
        data?.detail ||
          data?.transaction_status?.[0] ||
          data?.payment_method?.[0] ||
          "Failed to approve withdrawal. Please try again."
      );
    }
  };

  const handleReject = async (identity) => {
    try {
      await updateWithdrawal(
        identity,
        { transaction_status: "Rejected" },
        token,
      );
      toast.success("Withdrawal rejected successfully");
      refetchWithdrawals();
      setIsModalOpen(false);
    } catch (error) {
      const data = error?.response?.data;
      toast.error(
        data?.detail ||
          data?.transaction_status?.[0] ||
          data?.payment_method?.[0] ||
          "Failed to reject withdrawal. Please try again."
      );
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const parsed = dateString.includes("T") ? dateString : `${dateString}T00:00:00`;
    return new Date(parsed).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      ...(dateString.includes("T") ? { hour: "2-digit", minute: "2-digit" } : {}),
    });
  };

  return (
    <div>
      {/* Filter Section */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg font-semibold ">
            Filter Withdrawal Requests
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="space-y-2">
              <Label
                htmlFor="specificDate"
                className="text-sm font-medium text-stone-700"
              >
                Specific Date
              </Label>
              <input
                type="date"
                id="specificDate"
                value={specificDate}
                onChange={(e) => {
                  setSpecificDate(e.target.value);
                  setStartDate("");
                  setEndDate("");
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-2 rounded-md border border-stone-300 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)] disabled:bg-stone-50 disabled:opacity-60"
              />
            </div>
            <div className="space-y-2">
              <Label
                htmlFor="startDate"
                className="text-sm font-medium text-stone-700"
              >
                Start Date
              </Label>
              <input
                type="date"
                id="startDate"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setSpecificDate("");
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-2 rounded-md border border-stone-300 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)] disabled:bg-stone-50 disabled:opacity-60"
              />
            </div>
            <div className="space-y-2">
              <Label
                htmlFor="endDate"
                className="text-sm font-medium text-stone-700"
              >
                End Date
              </Label>
              <input
                type="date"
                id="endDate"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setSpecificDate("");
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-2 rounded-md border border-stone-300 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)] disabled:bg-stone-50 disabled:opacity-60"
              />
            </div>
            <div className="space-y-2">
              <Label
                htmlFor="status"
                className="text-sm font-medium text-stone-700"
              >
                Status
              </Label>
              <select
                id="status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-2 rounded-md border border-stone-300 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)] disabled:bg-stone-50 disabled:opacity-60"
              >
                <option value="">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Processing">Processing</option>
                <option value="Completed">Completed</option>
                <option value="Failed">Failed</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
            <div className="flex items-end">
              <Button
                onClick={resetFilters}
                className="w-full bg-stone-200 hover:bg-stone-300"
              >
                Reset Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Empty State */}
      {(!filteredWithdrawals || filteredWithdrawals.length === 0) && (
        <div className="p-6 text-center text-muted-foreground">
          No withdrawal requests found.
        </div>
      )}

      {/* Table */}
      {filteredWithdrawals && filteredWithdrawals.length > 0 && (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-[var(--accent)] hover:bg-[var(--accent-hover)]">
                <TableHead className="text-white">Transaction Date</TableHead>
                <TableHead className="text-white">
                  Amount
                </TableHead>
                <TableHead className="text-white">
                  Savings Account
                </TableHead>
                <TableHead className="text-white">
                  Member
                </TableHead>

                <TableHead className="text-white">
                  Status
                </TableHead>
                <TableHead className="text-white">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedWithdrawals.map((withdrawal) => (
                <TableRow key={withdrawal.reference} className="border-b">
                  <TableCell className="text-stone-700">
                    {formatDate(withdrawal.transaction_date || withdrawal.created_at)}
                  </TableCell>
                  <TableCell className="text-stone-700">
                    KES {parseFloat(withdrawal.amount).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-stone-700">
                    {withdrawal.savings_account_detail?.account_number} (
                    {withdrawal.savings_account_detail?.account_type})
                  </TableCell>
                  <TableCell className="text-stone-700">
                    {withdrawal.savings_account_detail?.member}
                  </TableCell>

                  <TableCell className="">
                    <span
                      className={`px-2 py-0.5 font-semibold uppercase tracking-wider text-[10px] rounded border ${withdrawal.transaction_status === "Completed"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-100/50"
                          : withdrawal.transaction_status === "Processing" ||
                            withdrawal.transaction_status === "Pending"
                            ? "bg-amber-50 text-amber-700 border-amber-100/50"
                            : withdrawal.transaction_status === "Approved"
                              ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                              : withdrawal.transaction_status === "Rejected"
                                ? "bg-stone-50 text-stone-700 border-stone-200"
                                : "bg-stone-50 text-stone-600 border-stone-100"
                        }`}
                    >
                      {withdrawal.transaction_status}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <Button variant="outline"
                      size="sm"
                      className="text-[12px] h-8"
                      onClick={() => handleView(withdrawal)}
                    >
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Modal */}
      {selectedWithdrawal && (
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold ">
                Withdrawal Request Details
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-stone-700">
                  Identity
                </Label>
                <p className="text-sm text-stone-900">
                  {selectedWithdrawal.identity}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium text-stone-700">
                  Reference
                </Label>
                <p className="text-sm text-stone-900">
                  {selectedWithdrawal.reference}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium text-stone-700">
                  Date
                </Label>
                <p className="text-sm text-stone-900">
                  {formatDate(selectedWithdrawal.created_at)}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium text-stone-700">
                  Amount
                </Label>
                <p className="text-sm text-stone-900">
                  KES {parseFloat(selectedWithdrawal.amount).toFixed(2)}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium text-stone-700">
                  Savings Account
                </Label>
                <p className="text-sm text-stone-900">
                  {selectedWithdrawal.savings_account_detail?.account_number} (
                  {selectedWithdrawal.savings_account_detail?.account_type})
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium text-stone-700">
                  Member
                </Label>
                <p className="text-sm text-stone-900">
                  {selectedWithdrawal.savings_account_detail?.member}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium text-stone-700">
                  Payment Method
                </Label>
                <p className="text-sm text-stone-900">
                  {selectedWithdrawal.payment_method}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium text-stone-700">
                  Status
                </Label>
                <p className="text-sm">
                  <span
                    className={`px-2 py-0.5 font-semibold uppercase tracking-wider text-[10px] rounded border ${selectedWithdrawal.transaction_status === "Completed"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-100/50"
                        : selectedWithdrawal.transaction_status ===
                          "Processing" ||
                          selectedWithdrawal.transaction_status === "Pending"
                          ? "bg-amber-50 text-amber-700 border-amber-100/50"
                          : selectedWithdrawal.transaction_status === "Approved"
                            ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                            : selectedWithdrawal.transaction_status ===
                              "Rejected"
                              ? "bg-stone-50 text-stone-700 border-stone-200"
                              : "bg-stone-50 text-stone-600 border-stone-100"
                      }`}
                  >
                    {selectedWithdrawal.transaction_status}
                  </span>
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium text-stone-700">
                  Receipt Number
                </Label>
                <p className="text-sm text-stone-900">
                  {selectedWithdrawal.receipt_number || "N/A"}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium text-stone-700">
                  Updated At
                </Label>
                <p className="text-sm text-stone-900">
                  {formatDate(selectedWithdrawal.updated_at)}
                </p>
              </div>
            </div>
            {(selectedWithdrawal.transaction_status === "Pending" ||
              selectedWithdrawal.transaction_status === "Processing") && (
                <DialogFooter>
                  <Button variant="destructive"
                    onClick={() => handleReject(selectedWithdrawal.identity)}
                  >
                    Reject
                  </Button>
                  <Button
                    className="bg-green-600 hover:bg-green-700 text-white"
                    onClick={() => handleApprove(selectedWithdrawal.identity)}
                  >
                    Approve
                  </Button>
                </DialogFooter>
              )}
          </DialogContent>
        </Dialog>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between p-4 border-t">
          <div className="text-sm text-stone-500">
            Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
            {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems}{" "}
            entries
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="text-sm disabled:opacity-50"
            >
              Previous
            </Button>
            {getPageNumbers(currentPage, totalPages).map((page, index) => page === "..." ? <span key={`ellipsis-${index}`} className="px-2 py-1 text-stone-400 text-sm select-none">...</span> : (((page) => (
              <Button
                key={page}
                onClick={() => handlePageChange(page)}
                variant={currentPage === page ? "default" : "outline"}
                className={`${currentPage === page
                    ? "bg-[var(--accent)] text-white"
                    : "border-[var(--accent)]  hover:bg-[var(--accent)] hover:text-white"
                  } text-sm`}
              >
                {page}
              </Button>
            ))(page)))}
            <Button variant="outline"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="text-sm disabled:opacity-50"
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default WithdrawalsTable;