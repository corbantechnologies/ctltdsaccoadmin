import { getSaccoConfig } from "@/lib/sacco-settings-server";
import { SETTINGS_REVALIDATE_SECONDS } from "@/lib/sacco-settings-server";

// Browsers ask for /favicon.ico on their own. Send them to the SACCO's logo.
export const revalidate = 15;

export async function GET(request) {
  const config = await getSaccoConfig();
  const target = new URL(config.logoSmallUrl || config.logoUrl || "/logo.png", request.url);
  return new Response(null, {
    status: 307,
    headers: { Location: target.toString(), "Cache-Control": `public, max-age=${SETTINGS_REVALIDATE_SECONDS}` },
  });
}
