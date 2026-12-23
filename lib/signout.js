import { signOut } from "next-auth/react";

// Ends the sign-in on the API too (the token can't be reused), then signs
// out of this portal. Used by "Sign out" and the inactivity sign-out.
export async function endSession(token, callbackUrl = "/login") {
  if (token && process.env.NEXT_PUBLIC_BASE_URL) {
    try {
      await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/v1/auth/logout/`, {
        method: "POST",
        headers: { Authorization: `Token ${token}` },
        keepalive: true,
      });
    } catch {
      // Signing out of the portal still goes ahead.
    }
  }
  return signOut({ callbackUrl });
}
