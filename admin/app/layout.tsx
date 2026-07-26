import type { Metadata } from "next";
import AdminShell from "./admin-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "NOAL Admin",
  description: "Admin panel for the NOAL dating app",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-gray-50 text-gray-900 antialiased">
        <AdminShell>{children}</AdminShell>
      </body>
    </html>
  );
}