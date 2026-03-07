import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Eduverse Code",
  description: "Institutional Learning Management System for coding education",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
