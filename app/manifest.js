import { getSaccoConfig } from "@/lib/sacco-settings-server";
import { displayShortName, describe } from "@/lib/sacco-config";

export default async function manifest() {
  const SACCO_CONFIG = await getSaccoConfig();
  return {
    name: SACCO_CONFIG.name,
    short_name: displayShortName(SACCO_CONFIG),
    description: describe(SACCO_CONFIG),
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: SACCO_CONFIG.primaryColor,
    icons: [
      {
        src: SACCO_CONFIG.logoSmallUrl,
        sizes: "192x192",
      },
      {
        src: SACCO_CONFIG.logoUrl,
        sizes: "512x512",
      },
    ],
  };
}
