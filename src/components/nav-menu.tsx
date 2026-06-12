"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { logout } from "@/lib/auth-actions";

type Props = {
  userLabel: string;
  isAdmin: boolean;
};

export default function NavMenu({ userLabel, isAdmin }: Props) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      {/* Asztali navigáció (sm felett) */}
      <nav className="hidden sm:flex items-center space-x-4">
        <span className="text-sm text-muted-foreground">
          Szia, {userLabel}!
        </span>
        <Link
          href="/dashboard"
          className="text-sm font-medium hover:text-primary transition-colors"
        >
          Leltár
        </Link>
        {isAdmin && (
          <Link
            href="/dashboard/kategoriak"
            className="text-sm font-medium hover:text-primary transition-colors"
          >
            Kategóriák
          </Link>
        )}
        {isAdmin && (
          <Link
            href="/dashboard/naplo"
            className="text-sm font-medium hover:text-primary transition-colors"
          >
            Napló
          </Link>
        )}
        <Link
          href="/dashboard/fiok"
          className="text-sm font-medium hover:text-primary transition-colors"
        >
          Fiók
        </Link>
        <form action={logout}>
          <button
            type="submit"
            className="text-sm font-medium text-destructive hover:opacity-80 transition-opacity"
          >
            Kijelentkezés
          </button>
        </form>
      </nav>

      {/* Mobil: hamburger gomb */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Menü bezárása" : "Menü megnyitása"}
        aria-expanded={open}
        className="sm:hidden inline-flex items-center justify-center rounded-md p-2 text-foreground/70 hover:bg-muted transition-colors"
      >
        {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>

      {/* Mobil: lenyíló menü */}
      {open && (
        <>
          {/* Háttér overlay a koppintással bezáráshoz */}
          <div
            className="sm:hidden fixed inset-0 top-16 z-20 bg-black/20"
            onClick={close}
            aria-hidden
          />
          <div className="sm:hidden absolute left-0 right-0 top-16 z-30 border-b bg-card shadow-md animate-in fade-in-0 slide-in-from-top-2 duration-200">
            <div className="px-4 py-3 space-y-1">
              <p className="px-2 py-2 text-sm text-muted-foreground border-b mb-1">
                Szia, {userLabel}!
              </p>
              <Link
                href="/dashboard"
                onClick={close}
                className="block rounded-md px-2 py-2.5 text-sm font-medium hover:bg-muted transition-colors"
              >
                Leltár
              </Link>
              {isAdmin && (
                <Link
                  href="/dashboard/kategoriak"
                  onClick={close}
                  className="block rounded-md px-2 py-2.5 text-sm font-medium hover:bg-muted transition-colors"
                >
                  Kategóriák
                </Link>
              )}
              {isAdmin && (
                <Link
                  href="/dashboard/naplo"
                  onClick={close}
                  className="block rounded-md px-2 py-2.5 text-sm font-medium hover:bg-muted transition-colors"
                >
                  Napló
                </Link>
              )}
              <Link
                href="/dashboard/fiok"
                onClick={close}
                className="block rounded-md px-2 py-2.5 text-sm font-medium hover:bg-muted transition-colors"
              >
                Fiók
              </Link>
              <form action={logout}>
                <button
                  type="submit"
                  className="block w-full text-left rounded-md px-2 py-2.5 text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
                >
                  Kijelentkezés
                </button>
              </form>
            </div>
          </div>
        </>
      )}
    </>
  );
}
