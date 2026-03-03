"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearToken, getToken } from "@/lib/auth";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const loggedIn = typeof window !== "undefined" && !!getToken();

  function NavLink({
    href,
    label,
    active
  }: {
    href: string;
    label: string;
    active: boolean;
  }) {
    return (
      <Link
        href={href}
        className={[
          "relative px-1 py-2 text-sm font-medium transition-colors",
          active
            ? "text-neutral-900"
            : "text-neutral-500 hover:text-neutral-900"
        ].join(" ")}
      >
        {label}
        {active && (
          <span className="absolute -bottom-[6px] left-0 right-0 h-[2px] rounded-full bg-neutral-900" />
        )}
      </Link>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur border-b border-neutral-200">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          
          {/* Brand */}
          <Link
            href="/"
            className="flex items-center gap-3 group"
          >
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-neutral-900 text-white text-sm font-semibold shadow-sm">
              SF
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-base font-semibold tracking-tight">
                SaaS File Manager
              </span>
              <span className="text-[11px] text-neutral-500">
                Secure subscription storage
              </span>
            </div>
          </Link>

          {/* Navigation */}
          <nav className="flex items-center gap-8">
            <div className="flex items-center gap-6">
              <NavLink
                href="/dashboard"
                label="Dashboard"
                active={pathname === "/dashboard"}
              />
              <NavLink
                href="/billing"
                label="Billing"
                active={pathname === "/billing"}
              />
              <NavLink
                href="/admin/login"
                label="Admin"
                active={pathname.startsWith("/admin")}
              />
            </div>

            <div className="h-6 w-px bg-neutral-200" />

            {/* Auth Buttons */}
            {loggedIn ? (
              <button
                onClick={() => {
                  clearToken();
                  router.push("/login");
                }}
                className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-100"
              >
                Logout
              </button>
            ) : (
              <Link
                href="/login"
                className="rounded-xl bg-neutral-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-neutral-800"
              >
                Login
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        {children}
      </main>
    </div>
  );
}