import "./globals.css";
import type { Metadata } from "next";

import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "☕ CafeCredits Manager",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
