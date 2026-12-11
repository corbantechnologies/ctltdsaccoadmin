"use client";

import { CalendarClock } from "lucide-react";
import SubPage from "@/components/general/SubPage";
import BulkSavingDepositEditUpload from "@/forms/savingsdeposits/BulkSavingDepositEditUpload";

export default function Page() {
    return (
        <SubPage backHref="/sacco-admin/saving-accounts" backLabel="Savings Accounts" title="Fix Deposit Dates" description="Correct the dates of deposits already saved, from a CSV file." icon={CalendarClock}>
            <BulkSavingDepositEditUpload />
        </SubPage>
    );
}
