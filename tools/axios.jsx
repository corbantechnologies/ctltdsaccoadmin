import axios from "axios";
import { signOut } from "next-auth/react";
import { requestEnded, requestStarted, writeSucceeded } from "@/lib/pendingRequests";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

// The API's login tokens expire (TOKEN_TTL_HOURS on the API, 7 days by
// default) and are renewed on password change, but the portal session can
// outlive them. When the API says the token is no longer valid, sign the user
// out once and send them to the login page instead of leaving every screen
// failing with "Failed to load".
let signingOut = false;

function handleExpiredSession(error) {
  const status = error?.response?.status;
  const detail = String(error?.response?.data?.detail || "").toLowerCase();
  // Pages can fire requests before the session has loaded, sending
  // "Token undefined". Those are retried once the session is ready, so only a
  // real token being rejected means the session is over.
  const sentHeader = String(error?.config?.headers?.Authorization || "");
  const sentRealToken =
    sentHeader.startsWith("Token ") && !/^Token\s*(undefined|null)?\s*$/.test(sentHeader);
  const tokenRejected =
    status === 401 &&
    sentRealToken &&
    (detail.includes("session expired") || detail.includes("invalid token"));

  if (tokenRejected && typeof window !== "undefined" && !signingOut) {
    const onLoginPage = window.location.pathname.startsWith("/login");
    if (!onLoginPage) {
      signingOut = true;
      signOut({ callbackUrl: "/login" });
    }
  }
  return Promise.reject(error);
}

// A member who is also staff ("hybrid") uses this portal for everything. On
// their own "Me" pages (/sacco-admin/personal) the API must treat them as a
// member, so they see their own savings and loans whatever their staff role.
let memberViewOnPersonalPages = false;

export function setMemberViewOnPersonalPages(on) {
  memberViewOnPersonalPages = !!on;
}

function addMemberPortal(config) {
  if (
    memberViewOnPersonalPages &&
    typeof window !== "undefined" &&
    window.location.pathname.startsWith("/sacco-admin/personal")
  ) {
    config.params = { ...(config.params || {}), portal: "member" };
  }
  return config;
}


// Saves over a weak connection (Dec 2026). Every write carries a one-time
// Idempotency-Key. If the connection drops before the answer arrives, the
// same request is sent again with the same key; the API recognises the key
// and replays its first answer instead of saving twice. A 409 means the
// first attempt is still being saved, so wait and ask again.
const WRITE_METHODS = new Set(["post", "put", "patch"]);
const RETRY_DELAYS_MS = [1500, 3000, 6000];

function newKey() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
}

function addIdempotencyKey(config) {
  const method = String(config.method || "get").toLowerCase();
  if (WRITE_METHODS.has(method)) {
    config.headers = config.headers || {};
    const has = typeof config.headers.get === "function" ? config.headers.get("Idempotency-Key") : config.headers["Idempotency-Key"];
    if (!has) {
      if (typeof config.headers.set === "function") config.headers.set("Idempotency-Key", newKey());
      else config.headers["Idempotency-Key"] = newKey();
    }
  }
  return config;
}

function retryAfterDrop(instance, error) {
  const config = error?.config;
  if (!config || typeof window === "undefined") return null;
  const method = String(config.method || "get").toLowerCase();
  if (!WRITE_METHODS.has(method)) return null;
  const lostConnection = !error.response; // network error or timeout: the answer never arrived
  const stillSaving = error.response?.status === 409 && /still being saved/i.test(String(error.response?.data?.detail || ""));
  if (!lostConnection && !stillSaving) return null;
  const attempt = config.__retryCount || 0;
  if (attempt >= RETRY_DELAYS_MS.length) return null;
  config.__retryCount = attempt + 1;
  return new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt])).then(() => instance.request(config));
}

function withSessionHandling(instance) {
  instance.interceptors.request.use((config) => {
    if (typeof window !== "undefined") requestStarted();
    return addIdempotencyKey(addMemberPortal(config));
  });
  instance.interceptors.response.use(
    (response) => {
      if (typeof window !== "undefined") {
        requestEnded();
        const method = String(response?.config?.method || "get").toLowerCase();
        if (method !== "get" && method !== "head" && method !== "options") writeSucceeded();
      }
      return response;
    },
    (error) => {
      if (typeof window !== "undefined") requestEnded();
      const retry = retryAfterDrop(instance, error);
      if (retry) return retry;
      return handleExpiredSession(error);
    }
  );
  return instance;
}

export default withSessionHandling(
  axios?.create({
    baseURL: BASE_URL,
    headers: { "Content-Type": "application/json" },
    withCredentials: true,
  })
);

export const apiActions = withSessionHandling(
  axios?.create({
    baseURL: BASE_URL,
    headers: { "Content-Type": "application/json" },
    withCredentials: true,
  })
);

export const apiMultipartActions = withSessionHandling(
  axios?.create({
    baseURL: BASE_URL,
    withCredentials: true,
  })
);

// Lists are paged at 1,000 rows by the API. For lists a page needs in full
// (members, savings accounts, loans), read every page. Pages are requested
// by number rather than through the `next` link, which can come back as
// http:// behind the hosting proxy.
export async function getAllPages(url, token, params = {}) {
  const pageSize = 1000;
  const all = [];
  for (let page = 1; page < 200; page++) {
    const response = await apiActions.get(url, {
      ...token,
      params: { ...params, page, page_size: pageSize },
    });
    const data = response?.data;
    const rows = Array.isArray(data) ? data : data?.results || [];
    all.push(...rows);
    if (Array.isArray(data) || !data?.next || rows.length < pageSize) break;
  }
  return all;
}
