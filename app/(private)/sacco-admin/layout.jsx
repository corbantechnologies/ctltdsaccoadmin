"use client";
import SaccoAdminNavbar, { SidebarProvider } from "@/components/saccoadmin/Navbar";
import React from "react";

function SaccoAdminLayout({ children }) {
  return (
    <SidebarProvider>
      <div className="admin-theme min-h-screen bg-background">
        <SaccoAdminNavbar>{children}</SaccoAdminNavbar>
      </div>
    </SidebarProvider>
  );
}

export default SaccoAdminLayout;
