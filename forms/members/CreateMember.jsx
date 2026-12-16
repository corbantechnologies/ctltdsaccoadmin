"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/page-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { addMember } from "@/services/members";
import { Field, Form, Formik } from "formik";
import { useRouter, usePathname } from "next/navigation";
import React, { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import DynamicAttributeFields from "@/components/members/DynamicAttributeFields";
import { Copy, Check, CheckCircle } from "lucide-react";

function CreateMember({ closeModal, openModal }) {
  const [loading, setLoading] = useState(false);
  const token = useAxiosAuth();
  const router = useRouter();
  const pathname = usePathname();

  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (createdCredentials) {
      const text = `Member No: ${createdCredentials.member_no}\nPassword: ${createdCredentials.password}`;
      navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Credentials copied!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDone = () => {
    closeModal();
    if (pathname.includes('/superuser')) {
      router.push(`/superuser/members/${createdCredentials.member_no}`);
    } else {
      router.push(`/sacco-admin/members/${createdCredentials.member_no}`);
    }
  };

  if (createdCredentials) {
    return (
      <Dialog open={openModal} onOpenChange={handleDone}>
        <DialogContent className="sm:max-w-[425px] p-6 bg-white">
          <DialogHeader className="text-center flex flex-col items-center">
            <div className="h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2">
              <CheckCircle className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-semibold text-stone-900">Member Onboarded!</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 my-4">
            <p className="text-sm text-stone-500 text-center">
              Please copy these login credentials for the member. They will not be displayed again.
            </p>
            
            <div className="bg-stone-50 border rounded-lg p-4 font-mono text-sm space-y-2 relative">
              <button
                type="button"
                onClick={handleCopy}
                className="absolute top-2 right-2 p-1.5 hover:bg-stone-200 rounded text-stone-500 transition-colors"
                title="Copy Credentials"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              </button>
              <div>
                <span className="text-stone-400">Member No: </span>
                <span className="text-stone-900 font-semibold">{createdCredentials.member_no}</span>
              </div>
              <div>
                <span className="text-stone-400">Password: </span>
                <span className="text-stone-900 font-semibold">{createdCredentials.password}</span>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={handleDone} className="w-full">
              Done & View Member
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={openModal} onOpenChange={closeModal}>
      <DialogContent className="w-full h-auto sm:h-auto p-4 sm:p-6 bg-white overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-semibold ">
            Create New Member
          </DialogTitle>
          <p className="text-xs text-stone-500">
            Staff who don&apos;t save with the SACCO (an external auditor, a Corban onboarding helper) aren&apos;t members: add them on{" "}
            <Link href="/sacco-admin/staff" className="underline" onClick={closeModal}>Staff &amp; roles</Link>. A member who also works for the SACCO is added here, then given staff access from their page.
          </p>
        </DialogHeader>

        <Formik
          initialValues={{
            first_name: "",
            middle_name: "",
            last_name: "",
            email: "",
            payroll_number: "",
            phone: "",
            gender: "",
            member_no: "",
            password: "",
          }}
          onSubmit={async (values) => {
            try {
              setLoading(true);
              const response = await addMember(values, token);
              toast?.success("Member created successfully!");
              
              const tempPassword = response?.data?.temporary_password;
              const memberNo = response?.data?.member_no;
              
              if (tempPassword) {
                setCreatedCredentials({ member_no: memberNo, password: tempPassword });
              } else {
                closeModal();
                if (pathname.includes('/superuser')) {
                  router.push(`/superuser/members/${memberNo}`);
                } else {
                  router.push(`/sacco-admin/members/${memberNo}`);
                }
              }
            } catch (error) {
              toast?.error("Failed to create member!");
            } finally {
              setLoading(false);
            }
          }}
        >
          {({ values, setFieldValue }) => (
            <Form className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label
                    htmlFor="member_no"
                    className="font-medium"
                  >
                    Member No (Optional)
                  </Label>
                  <Field
                    as={Input}
                    type="text"
                    name="member_no"
                    id="member_no"
                    placeholder="e.g. SCS-001"
                    className="border-stone-300 rounded text-base py-2"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="first_name"
                    className="font-medium"
                  >
                    First Name
                  </Label>
                  <Field
                    as={Input}
                    type="text"
                    name="first_name"
                    id="first_name"
                    placeholder="John"
                    className="border-stone-300 rounded text-base py-2"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="middle_name"
                    className="font-medium"
                  >
                    Middle Name (Optional)
                  </Label>
                  <Field
                    as={Input}
                    type="text"
                    name="middle_name"
                    id="middle_name"
                    placeholder="Paul"
                    className="border-stone-300 rounded text-base py-2"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="last_name"
                    className="font-medium"
                  >
                    Last Name
                  </Label>
                  <Field
                    as={Input}
                    type="text"
                    name="last_name"
                    id="last_name"
                    placeholder="Doe"
                    className="border-stone-300 rounded text-base py-2"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="gender"
                    className="font-medium"
                  >
                    Gender
                  </Label>
                  <Field
                    as="select"
                    name="gender"
                    id="gender"
                    className="w-full border border-stone-300 rounded px-3 py-2 text-base focus:ring-2 transition-colors"
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </Field>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="payroll_number"
                    className="font-medium"
                  >
                    Payroll Number (Optional)
                  </Label>
                  <Field
                    as={Input}
                    type="text"
                    name="payroll_number"
                    id="payroll_number"
                    placeholder="e.g. 12345"
                    className="border-stone-300 rounded text-base py-2"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="phone"
                    className="font-medium"
                  >
                    Phone
                  </Label>
                  <Field
                    as={Input}
                    type="text"
                    name="phone"
                    id="phone"
                    placeholder="254700000000"
                    className="border-stone-300 rounded text-base py-2"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="email"
                    className="font-medium"
                  >
                    Email
                  </Label>
                  <Field
                    as={Input}
                    type="email"
                    name="email"
                    id="email"
                    placeholder="jdoe@example.com"
                    className="border-stone-300 rounded text-base py-2"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="password"
                    className="font-medium"
                  >
                    Password (Optional)
                  </Label>
                  <Field
                    as={Input}
                    type="password"
                    name="password"
                    id="password"
                    placeholder="Set login password immediately"
                    className="border-stone-300 rounded text-base py-2"
                  />
                  <p className="text-xs text-muted-foreground">
                    If empty, an activation email will be sent to the member to set their password.
                  </p>
                </div>
                <DynamicAttributeFields values={values} setFieldValue={setFieldValue} />
              </div>
              <DialogFooter className="flex flex-col sm:flex-row gap-3 mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeModal}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
                <Button variant="outline"
                  type="submit"
                  className="w-full sm:w-auto"
                  disabled={loading}
                >
                  {loading ? "Creating..." : "Create Member"}
                </Button>
              </DialogFooter>
            </Form>
          )}
        </Formik>
      </DialogContent>
    </Dialog>
  );
}

export default CreateMember;
