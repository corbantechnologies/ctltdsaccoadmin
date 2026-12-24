"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, Lock, User } from "lucide-react";
import { getSession, signIn, signOut } from "next-auth/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { SACCO_CONFIG } from "@/lib/sacco-config";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";

function LoginForm() {
  // Sent here by the inactivity sign-out (components/general/IdleSignOut).
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("reason") === "idle") {
      toast("You were signed out because there was no activity for a while.", { id: "idle-signout" });
    }
  }, []);

  const [loading, setLoading] = useState(false);
  const [member_no, setMemberNo] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  // Admins, staff and superusers also type a code emailed to them.
  const [challenge, setChallenge] = useState("");
  const [emailHint, setEmailHint] = useState("");
  const [code, setCode] = useState("");
  const [elsewhere, setElsewhere] = useState(null);
  const router = useRouter();

  // Portal addresses come from SACCO Settings (the env var is only a
  // fallback). If none is set, sign out here and say so instead of leaving
  // the button on "Logging in..." forever.
  const redirectExternal = async (baseUrl, defaultPath = "/login", portalName = "another portal") => {
    // Sign out here first: this portal must not keep a session for an account
    // that belongs elsewhere, and a stale session can bounce the user back.
    await signOut({ redirect: false });
    setLoading(false);
    setChallenge("");
    if (!baseUrl || baseUrl === "undefined") {
      toast?.error(
        `This account signs in on ${portalName}, but its address isn't set yet. Ask your system administrator to add it in SACCO Settings.`,
        { duration: 8000 }
      );
      return;
    }
    const target = `${baseUrl.replace(/\/+$/, "")}${defaultPath}`;
    let sameSite = false;
    try {
      sameSite = new URL(target).origin === window.location.origin;
    } catch {
      sameSite = false;
    }
    if (sameSite) {
      toast?.error(
        `The ${portalName} address in SACCO Settings points to this portal. Ask your system administrator to correct it.`,
        { duration: 8000 }
      );
      return;
    }
    // Show a link too, in case the other portal is slow to open.
    setElsewhere({ url: target, name: portalName });
    window.location.assign(target);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await signIn("credentials", {
        redirect: false,
        ...(challenge ? { challenge, code } : { member_no, password }),
      });
      if (response?.error?.startsWith("TWO_STEP|")) {
        const [, id, hint] = response.error.split("|");
        setChallenge(id);
        setEmailHint(hint);
        setCode("");
        setLoading(false);
        toast.success(`We emailed a sign-in code to ${hint || "your email address"}.`);
        return;
      }
      if (response?.error && challenge) {
        toast.error(response.error);
        if (/expired|again/i.test(response.error)) setChallenge("");
        setLoading(false);
        return;
      }

      const session = await getSession();
      if (response?.error) {
        toast?.error(
          response.error === "CredentialsSignin" ? "Invalid member number or password" : response.error
        );
        setLoading(false);
      } else {
        if (session?.user?.is_superuser === true || session?.user?.is_staff === true) {
          toast?.error("Superuser account. Redirecting to Superuser Portal...");
          redirectExternal(SACCO_CONFIG.superuserUrl, "/login", "the superuser portal");
        } else if (session?.user?.user_type === "hybrid" && session?.user?.staff_access_problem) {
          // A member whose staff access has ended can still use the member portal.
          toast?.error(`${session.user.staff_access_problem} Redirecting to the Member Portal...`);
          redirectExternal(SACCO_CONFIG.memberUrl, "/login", "the member portal");
        } else if (session?.user?.is_sacco_admin === true || ["staff", "hybrid"].includes(session?.user?.user_type)) {
          toast?.success("Login successful! Redirecting...");
          router.push("/sacco-admin/dashboard");
        } else {
          toast?.error("Member account. Redirecting to Member Portal...");
          redirectExternal(SACCO_CONFIG.memberUrl, "/login", "the member portal");
        }
      }
    } catch (error) {
      setLoading(false);
      toast?.error("Login failed. Please try again.");
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto shadow-2xl border-white/20 bg-white/70 backdrop-blur-xl supports-[backdrop-filter]:bg-white/60 relative z-10 overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-accent"></div>
      <CardHeader className="space-y-2 items-center text-center pb-6">
        <div className="w-20 h-20 relative mb-2 mx-auto">
          <Image
            src={SACCO_CONFIG.logoUrl}
            alt={`${SACCO_CONFIG.name} Logo`}
            fill
            className="object-contain"
          />
        </div>
        <CardTitle className="text-2xl font-semibold tracking-tight text-stone-900">
          Welcome Back
        </CardTitle>
        <CardDescription className="text-stone-500 text-base">
          Sign in to access your account
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {elsewhere && (
          <div className="mb-4 rounded-md border border-stone-200 bg-stone-50 p-3 text-sm text-stone-700">
            This account signs in on {elsewhere.name}. Opening it now...{" "}
            <a href={elsewhere.url} className="font-medium underline underline-offset-2">
              Open {elsewhere.name}
            </a>
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-5">
          {challenge ? (
            <div className="space-y-2">
              <Label htmlFor="code" className="text-sm font-medium text-stone-700">Sign-in code</Label>
              <Input
                id="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={6}
                placeholder="6-digit code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className="tracking-[0.3em] text-center"
                required
              />
              <p className="text-xs text-stone-500">
                Sent to {emailHint || "your email address"}. It works once, for 10 minutes.{" "}
                <button type="button" className="font-medium text-primary hover:underline" onClick={() => { setChallenge(""); setCode(""); }}>
                  Start again
                </button>
              </p>
            </div>
          ) : (
          <>
          <div className="space-y-2">
            <Label
              htmlFor="member_no"
              className="text-sm font-medium text-stone-700"
            >
              Member Number
            </Label>
            <div className="relative group">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 h-5 w-5 group-focus-within:text-primary transition-colors" />
              <Input
                type="text"
                id="member_no"
                placeholder="Enter your member number"
                className="pl-10 transition-all bg-white/50"
                value={member_no}
                onChange={(e) => setMemberNo(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="password"
                className="text-sm font-medium text-stone-700"
              >
                Password
              </Label>
              <a
                href="/forgot-password"
                className="text-xs text-primary hover:text-accent font-semibold hover:underline transition-colors"
              >
                Forgot Password?
              </a>
            </div>
            <div className="relative group">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 h-5 w-5 group-focus-within:text-primary transition-colors" />
              <Input
                type={showPassword ? "text" : "password"}
                id="password"
                placeholder="Enter your password"
                className="pl-10 pr-10 transition-all bg-white/50"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 transition-colors"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5" />
                ) : (
                  <Eye className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>

          </>
          )}
          <Button
            type="submit"
            className="w-full bg-gradient-to-r from-primary to-[var(--primary)] hover:bg-gradient-to-l hover:from-primary hover:to-[var(--primary)] active:scale-[0.98]"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </Button>
        </form>

        <div className="rounded-md border border-stone-200 bg-stone-50/80 px-3 py-2.5 text-center text-sm text-stone-600">
          Can&apos;t sign in?{" "}
          <a href="/get-help" className="font-semibold text-primary hover:text-accent hover:underline">
            Get help from the SACCO office
          </a>
        </div>

        <div className="text-center pt-2">
          <p className="text-xs text-stone-400">Secure Access • {SACCO_CONFIG.name}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default LoginForm;
