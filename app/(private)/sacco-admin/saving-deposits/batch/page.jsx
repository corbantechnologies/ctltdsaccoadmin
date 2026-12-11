"use client";

import { Plus } from "lucide-react";
import SubPage from "@/components/general/SubPage";
import BulkSavingDepositCreate from "@/forms/savingsdeposits/BulkSavingDepositCreate";

export default function Page() {
    return (
        <SubPage backHref="/sacco-admin/saving-accounts" backLabel="Savings Accounts" title="Manual Batch" description="Record several savings deposits at once by filling in the form." icon={Plus}>
            <BulkSavingDepositCreate />
        </SubPage>
    );
}
