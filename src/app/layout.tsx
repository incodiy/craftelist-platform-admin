import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { PlatformShell } from "@/components/PlatformShell";
import { Providers } from "@/components/Providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Craftelist Platform Admin",
  description: "SaaS Platform Superadmin Portal",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const rawTheme = cookieStore.get("craftelist_theme")?.value;
  const theme = rawTheme === "dark" ? "dark" : "light";

  return (
    <html lang="id" data-theme={theme}>
      <body className="min-h-screen bg-[var(--canvas)] font-sans text-[var(--text)] antialiased">
        <Providers>
          <PlatformShell>{children}</PlatformShell>
        </Providers>
      </body>
    </html>
  );
}
