"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearToken, getToken } from "../lib/api";

const navLinks = [
  { href: "/", label: "Dashboard" },
  { href: "/users", label: "Users" },
  { href: "/invitations", label: "Invitations" },
  { href: "/reports", label: "Reports" },
];

// Client-side route protection (Unit 5): every route except /login requires a
// stored admin token; without one we redirect to /login. The backend's
// JwtAuthGuard + AdminGuard remain the real gate (BR-ADMIN-01/02).
export default function AdminShell({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === "/login";
  // Token lives in localStorage, so it's unknowable during SSR — resolve it
  // in an effect to keep server and first client render identical.
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!isLoginPage && !getToken()) {
      router.replace("/login");
      return;
    }
    setChecked(true);
  }, [isLoginPage, pathname, router]);

  // The login page renders full-screen without the admin chrome.
  if (isLoginPage) return <>{children}</>;

  // Don't flash protected content before the token check resolves.
  if (!checked) return null;

  function handleSignOut() {
    clearToken();
    router.replace("/login");
  }

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-56 shrink-0 flex-col border-r border-gray-200 bg-white">
        <div className="px-6 py-5 text-lg font-bold tracking-tight">
          NOAL Admin
        </div>
        <nav className="flex flex-col gap-1 px-3">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto px-3 pb-5">
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full rounded-md px-3 py-2 text-left text-sm font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-900"
          >
            Sign out
          </button>
        </div>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}