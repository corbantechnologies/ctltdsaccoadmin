"use client";
import SaccoAdminNavbar, { SidebarProvider } from "@/components/saccoadmin/Navbar";
import React from "react";
import IdleSignOut from "@/components/general/IdleSignOut";

function SaccoAdminLayout({ children }) {
  return (
    <SidebarProvider>
      <div className="admin-theme min-h-screen bg-background">
        <SaccoAdminNavbar>{children}</SaccoAdminNavbar>
        <IdleSignOut />
      </div>
    </SidebarProvider>
  );
}

export default SaccoAdminLayout;
