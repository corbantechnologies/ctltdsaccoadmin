"use client";

import Link from "next/link";
import StatusPage, { primaryBtn, outlineBtn } from "@/components/general/StatusPage";

export default function NotFound() {
  return (
    <StatusPage
      code="404"
      title="Page not found"
      message="The page you're looking for doesn't exist or has moved. Check the address, or go back to the portal."
      actions={
        <>
          <Link href="/" className={primaryBtn}>Go to the portal</Link>
          <button type="button" onClick={() => window.history.back()} className={outlineBtn}>Go back</button>
        </>
      }
    />
  );
}
