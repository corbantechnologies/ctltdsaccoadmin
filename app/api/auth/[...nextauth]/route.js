// app/api/auth/[...nextauth]/route.js
import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Sign In with your credentials",
      credentials: {
        member_no: {
          label: "Member Number",
          type: "text",
          placeholder: "Enter your member number",
        },
        password: {
          label: "Password",
          type: "password",
          placeholder: "Password",
        },
      },
      async authorize(credentials, req) {
        const { member_no, password, challenge, code } = credentials;
        // Step 2 of an admin sign-in: the code emailed after the password.
        const step2 = Boolean(challenge);
        let response;
        try {
          response = await fetch(
            `${process.env.NEXT_PUBLIC_BASE_URL}/api/v1/auth/${step2 ? "token/verify/" : "token/"}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(step2 ? { challenge, code } : { member_no, password }),
            }
          );
        } catch (error) {
          return null;
        }
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          if (step2) throw new Error(data?.detail || "That code is not right.");
          // e.g. the sign-in code could not be emailed
          if (response.status >= 500 && data?.detail) throw new Error(data.detail);
          // Too many wrong passwords: the account is locked for a while.
          if (response.status === 429 && data?.detail) throw new Error(data.detail);
          return null;
        }
        if (data?.two_step) {
          // The login page shows the code box (see LoginForm).
          throw new Error(`TWO_STEP|${data.challenge}|${data.email_hint || ""}`);
        }
        return data?.token ? data : null;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      return { ...token, ...user };
    },
    async session({ session, token }) {
      session.user = token;
      return session;
    },
  },
  pages: { signIn: "/login" },
  // Match the API token lifetime (TOKEN_TTL_HOURS, 7 days by default) so the
  // portal never shows a user as signed in with an expired API token.
  session: { maxAge: 60 * 60 * 24 * 7 },
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
