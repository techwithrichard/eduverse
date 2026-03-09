import dynamic from "next/dynamic";
import type { Metadata } from "next";
import { SkipLink } from "@/components/a11y/skip-link";
import { AuthSessionProvider } from "@/components/providers/session-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { getSession } from "@/lib/auth/server";
import "./globals.css";

const GlobalSearch = dynamic(
  () => import("@/components/search/global-search").then((m) => ({ default: m.GlobalSearch })),
  { ssr: false }
);

export const metadata: Metadata = {
  title: "Eduverse Code",
  description: "Institutional Learning Management System for coding education",
  icons: { icon: "/icon.svg" },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let session = null;
  try {
    session = await getSession();
  } catch (e) {
    console.error("Root layout: getSession failed", e);
  }
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased" suppressHydrationWarning>
        <ThemeProvider>
          <AuthSessionProvider session={session}>
            <SkipLink />
            <GlobalSearch />
            <div id="main-content" role="main" tabIndex={-1} className="min-h-screen">
              {children}
            </div>
          </AuthSessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
