import type { Metadata } from "next";
import { AuthSessionProvider } from "@/components/providers/session-provider";
import { GlobalSearch } from "@/components/search/global-search";
import { getSession } from "@/lib/auth/server";
import "./globals.css";

export const metadata: Metadata = {
  title: "Eduverse Code",
  description: "Institutional Learning Management System for coding education",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();
  return (
    <html lang="en">
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <AuthSessionProvider session={session}>
          <GlobalSearch />
          {children}
        </AuthSessionProvider>
      </body>
    </html>
  );
}
