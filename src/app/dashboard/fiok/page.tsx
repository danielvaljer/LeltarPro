import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AccountSettings from "@/components/account-settings";

export const dynamic = "force-dynamic";

export default async function FiokPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/");

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-300">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard"
          className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Vissza a leltárhoz
        </Link>
      </div>

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Fiók</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          A fiókod adatai, jelszó módosítása és a fiók törlése.
        </p>
      </div>

      <AccountSettings
        name={session.user.name ?? null}
        email={session.user.email}
        isAdmin={session.user.role === "ADMIN"}
      />
    </div>
  );
}
