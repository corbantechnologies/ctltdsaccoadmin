import "./globals.css";
import { Geist, Geist_Mono } from "next/font/google";
import TanstackQueryProvider from "@/providers/TanstackQueryProvider";
import NextAuthProvider from "@/providers/NextAuthProvider";

import AppToaster from "@/components/general/AppToaster";
import StaleBuildReloader from "@/components/general/StaleBuildReloader";
import { Theme } from "@radix-ui/themes";
import { loadSaccoSettings, getSaccoConfig } from "@/lib/sacco-settings-server";
import { PORTAL_LABEL, displayShortName, describe } from "@/lib/sacco-config";
import SaccoSettingsProvider from "@/providers/SaccoSettingsProvider";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export async function generateMetadata() {
  const SACCO_CONFIG = await getSaccoConfig();
  const icon = SACCO_CONFIG.logoSmallUrl || SACCO_CONFIG.logoUrl;
  const title = `${SACCO_CONFIG.name} ${PORTAL_LABEL}`;
  const description = describe(SACCO_CONFIG);
  return {
    title: { default: title, template: `%s | ${SACCO_CONFIG.name}` },
    description,
    applicationName: SACCO_CONFIG.name,
    openGraph: { title, description, siteName: SACCO_CONFIG.name, type: "website" },
    twitter: { card: "summary", title, description },
    appleWebApp: { capable: true, title: displayShortName(SACCO_CONFIG), statusBarStyle: "default" },
    icons: { icon, shortcut: icon, apple: icon },
  };
}

export default async function RootLayout({ children }) {
  const settings = await loadSaccoSettings();
  const SACCO_CONFIG = await getSaccoConfig();
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`} suppressHydrationWarning style={{
      '--primary': SACCO_CONFIG.primaryColor,
      '--primary-hover': SACCO_CONFIG.primaryHoverColor,
      '--accent': SACCO_CONFIG.accentColor,
      '--accent-hover': SACCO_CONFIG.accentHoverColor,
      '--ring': SACCO_CONFIG.primaryColor,
      '--sidebar-primary': SACCO_CONFIG.primaryColor,
      '--sidebar-ring': SACCO_CONFIG.primaryColor,
      '--admin-primary': SACCO_CONFIG.primaryColor,
      '--admin-ring': SACCO_CONFIG.primaryColor,
    }}>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />

        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="theme-color" content={SACCO_CONFIG.primaryColor} />

      </head>
      <body>
        <SaccoSettingsProvider settings={settings}>
          <AppToaster />
          <StaleBuildReloader />
          <NextAuthProvider>
            <TanstackQueryProvider>
              <Theme>{children}</Theme>
            </TanstackQueryProvider>
          </NextAuthProvider>
        </SaccoSettingsProvider>
      </body>
    </html>
  );
}
