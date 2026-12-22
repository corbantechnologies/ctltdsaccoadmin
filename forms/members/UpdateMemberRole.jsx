"use client";

import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import React, { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Form, Formik } from "formik";
import { updateMemberRoles } from "@/services/members";
import toast from "react-hot-toast";
import { apiErrorMessage } from "@/lib/apiError";

function UpdateMemberRole({ isOpen, onClose, refetchMember, member }) {
  const [loading, setLoading] = useState(false);
  const token = useAxiosAuth();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="">
            Update Member Roles
          </DialogTitle>
        </DialogHeader>

        <Formik
          initialValues={{
            is_member: member?.is_member || false,
            is_sacco_admin: member?.is_sacco_admin || false,
            // is_sacco_staff: member?.is_sacco_staff || false,
            // is_treasurer: member?.is_treasurer || false,
            // is_bookkeeper: member?.is_bookkeeper || false,
          }}
          enableReinitialize
          onSubmit={async (values) => {
            setLoading(true);
            try {
              await updateMemberRoles(member.member_no, values, token);
              toast.success("Roles updated successfully!");
              onClose();
              refetchMember();
            } catch (error) {
              toast.error(apiErrorMessage(error, "Failed to update roles!"), { duration: 8000 });
            } finally {
              setLoading(false);
            }
          }}
        >
          {({ values, setFieldValue }) => (
            <Form className="space-y-4">
              <div className="space-y-4 py-4 px-2">
                <div className="flex items-center space-x-3">
                  <Checkbox 
                    id="is_member" 
                    checked={values.is_member} 
                    onCheckedChange={(checked) => setFieldValue("is_member", checked)} 
                  />
                  <Label htmlFor="is_member" className="font-medium cursor-pointer">Member</Label>
                </div>
                <div className="flex items-center space-x-3">
                  <Checkbox 
                    id="is_sacco_admin" 
                    checked={values.is_sacco_admin} 
                    onCheckedChange={(checked) => setFieldValue("is_sacco_admin", checked)} 
                  />
                  <Label htmlFor="is_sacco_admin" className="font-medium cursor-pointer">SACCO Admin</Label>
                </div>
                <p className="rounded-md bg-stone-50 px-3 py-2 text-xs text-stone-600">
                  Staff access (bookkeeper, auditor and other roles) isn&apos;t set here. Use &quot;Give staff access&quot; on this member&apos;s page, or{" "}
                  <Link href="/sacco-admin/staff" className="underline" onClick={onClose}>Staff &amp; roles</Link>. A member can be staff too.
                </p>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onClose}
                  className="flex-1 sm:flex-none text-sm"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={loading}
                  className="flex-1 sm:flex-none text-sm"
                >
                  {loading ? "Updating..." : "Save Changes"}
                </Button>
              </DialogFooter>
            </Form>
          )}
        </Formik>
      </DialogContent>
    </Dialog>
  );
}

export default UpdateMemberRole;