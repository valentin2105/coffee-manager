"use client";

import { useEffect, useMemo, useState } from "react";

import { Flash } from "@/components/Flash";
import { api, Agent, Stats, Stock } from "@/lib/api";

export default function DashboardPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [stock, setStock] = useState<Stock | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [agentId, setAgentId] = useState<number | "">("");
  const [flash, setFlash] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const refresh = async () => {
    const [a, s, st, cfg] = await Promise.all([
      api.getAgents(),
      api.getStock(),
      api.getStats(),
      api.getSettings(),
    ]);
    setAgents(a);
    setStock(s);
    setStats(st);
    setSettings(cfg);

    if (a.length && agentId === "") {
      const first = a.find((x) => x.is_active);
      if (first) setAgentId(first.id);
    }
  };

  useEffect(() => {
    refresh().catch((e: Error) => setFlash({ kind: "error", text: e.message }));
  }, []);

  const lowStock = useMemo(() => {
    const threshold = Number(settings.low_stock_threshold ?? 100);
    if (!stock) return false;
    return stock.available <= threshold;
  }, [settings.low_stock_threshold, stock]);

  const zeroCreditAgents = useMemo(
    () => agents.filter((a) => a.is_active && a.credits_balance <= 0),
    [agents]
  );

  const activeAgents = agents.filter((a) => a.is_active);

  const consumeQuick = async (count: number) => {
    if (!agentId) return;
    try {
      await api.consume({ agent_id: agentId, count });
      setFlash({ kind: "ok", text: `Consommation enregistrée (+${count} café)` });
      await refresh();
    } catch (e) {
      setFlash({ kind: "error", text: (e as Error).message });
    }
  };

  return (
    <div className="grid">
      <section className="card">
        <h2>Stock actuel</h2>
        <p>
          {stock ? `${stock.available} ${stock.stock_unit}` : "Chargement..."}
        </p>
        <p className="muted">Seuil alerte: {settings.low_stock_threshold ?? "-"}</p>
      </section>

      <section className="card">
        <h2>Consommation rapide</h2>
        <div className="row wrap">
          <select
            value={agentId}
            onChange={(e) => setAgentId(e.target.value ? Number(e.target.value) : "")}
          >
            <option value="">Choisir un agent</option>
            {activeAgents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.credits_balance} crédits)
              </option>
            ))}
          </select>
          <button onClick={() => consumeQuick(1)}>+1 café</button>
          <button className="secondary" onClick={() => consumeQuick(2)}>
            +2 cafés
          </button>
        </div>
        {flash && <Flash kind={flash.kind} text={flash.text} />}
      </section>

      <section className="card">
        <h2>Top 5 consommateurs (30 jours)</h2>
        <ol>
          {(stats?.top_consumers_30d ?? []).map((item) => (
            <li key={item.agent_id}>
              {item.name}: {item.coffees_equivalent}
            </li>
          ))}
        </ol>
      </section>

      <section className="card">
        <h2>Alertes</h2>
        <ul>
          <li>{lowStock ? "Stock bas détecté" : "Stock OK"}</li>
          <li>
            {zeroCreditAgents.length
              ? `Agents à 0 crédit: ${zeroCreditAgents.map((a) => a.name).join(", ")}`
              : "Aucun agent à 0 crédit"}
          </li>
        </ul>
      </section>
    </div>
  );
}
