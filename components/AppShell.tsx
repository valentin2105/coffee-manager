"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PropsWithChildren, useEffect, useState } from "react";

import { api, Stock } from "@/lib/api";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/self-service", label: "Self service" },
  { href: "/agents", label: "Agents" },
  { href: "/transactions", label: "Transactions" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({ children }: PropsWithChildren) {
  const pathname = usePathname();
  const [stock, setStock] = useState<Stock | null>(null);
  const [settings, setSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    Promise.all([api.getStock(), api.getSettings()])
      .then(([stockRes, settingsRes]) => {
        setStock(stockRes);
        setSettings(settingsRes);
      })
      .catch(() => {
        setStock(null);
      });
  }, []);

  return (
    <div className="container">
      <header className="header">
        <div>
          <h1>☕ CafeCredits Manager</h1>
          <p className="muted">Gestion des crédits café et du stock</p>
        </div>
        <div className="header-metrics">
          <span>
            Stock: {stock ? `${stock.available} ${stock.stock_unit}` : "-"}
          </span>
          <span>Crédits/café: {settings.credits_per_coffee ?? "-"}</span>
        </div>
      </header>

      <nav className="nav">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={pathname === link.href ? "active" : ""}
          >
            {link.label}
          </Link>
        ))}
      </nav>

      <main>{children}</main>
    </div>
  );
}
