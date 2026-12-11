"use client";

import { FileUp } from "lucide-react";
import SubPage from "@/components/general/SubPage";
import BulkSavingDepositUploadCreate from "@/forms/savingsdeposits/BulkSavingDepositUploadCreate";

export default function Page() {
    return (
        <SubPage backHref="/sacco-admin/saving-accounts" backLabel="Savings Accounts" title="CSV Import" description="Record savings deposits in bulk from a CSV file." icon={FileUp}>
            <BulkSavingDepositUploadCreate />
        </SubPage>
    );
}
