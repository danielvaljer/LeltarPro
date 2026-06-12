import type { Metadata } from "next";
import "./globals.css";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { auth } from "@/auth";
import NavMenu from "@/components/nav-menu";
import { ThemeProvider } from "@/components/theme-provider";
import ThemeToggle from "@/components/theme-toggle";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  title: "Népviselet Leltározó",
  description: "Webalkalmazás népviseletek leltározására és kölcsönzésére",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  return (
    <html
      lang="hu"
      className={cn("font-sans", geist.variable)}
      suppressHydrationWarning
    >
      <body
        className={cn(
          "min-h-screen bg-background text-foreground antialiased",
          session && "flex flex-col"
        )}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          {session ? (
            <>
              <header className="bg-card/80 supports-[backdrop-filter]:bg-card/60 backdrop-blur-sm shadow-sm border-b sticky top-0 z-30">
                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                  <div className="flex-shrink-0 font-bold text-xl text-primary">
                    <Link href="/dashboard">Népviselet Leltár</Link>
                  </div>
                  <div className="flex items-center gap-1">
                    <ThemeToggle />
                    <NavMenu
                      userLabel={
                        session.user?.name ?? session.user?.email ?? "Felhasználó"
                      }
                      isAdmin={session.user.role === "ADMIN"}
                    />
                  </div>
                </div>
              </header>
              <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
                {children}
              </main>
            </>
          ) : (
            children
          )}
        </ThemeProvider>
      </body>
    </html>
  );
}
