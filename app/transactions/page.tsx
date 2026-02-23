"use client";

import { useEffect, useState } from "react";

import { Flash } from "@/components/Flash";
import { api, Agent, Tx } from "@/lib/api";

export default function TransactionsPage() {
  const [tx, setTx] = useState<Tx[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [type, setType] = useState("");
  const [agentId, setAgentId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [flash, setFlash] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = async () => {
    const qs = new URLSearchParams();
    qs.set("limit", "200");
    if (type) qs.set("type", type);
    if (agentId) qs.set("agent_id", agentId);
    if (startDate) qs.set("start_date", `${startDate} 00:00:00`);
    if (endDate) qs.set("end_date", `${endDate} 23:59:59`);

    const [txRes, agentsRes] = await Promise.all([
      api.getTransactions(`?${qs.toString()}`),
      api.getAgents(),
    ]);
    setTx(txRes);
    setAgents(agentsRes);
  };

  useEffect(() => {
    load().catch((e: Error) => setFlash({ kind: "error", text: e.message }));
  }, []);

  return (
    <div className="card">
      <h2>Transactions</h2>

      <div className="row wrap" style={{ marginBottom: 12 }}>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Tous types</option>
          <option value="CREDIT_ADD">CREDIT_ADD</option>
          <option value="CREDIT_DEDUCT">CREDIT_DEDUCT</option>
          <option value="STOCK_ADD">STOCK_ADD</option>
          <option value="STOCK_DEDUCT">STOCK_DEDUCT</option>
          <option value="ADJUSTMENT">ADJUSTMENT</option>
        </select>
        <select value={agentId} onChange={(e) => setAgentId(e.target.value)}>
          <option value="">Tous agents</option>
          {agents.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        <button onClick={() => load()}>Filtrer</button>
      </div>

      {flash && <Flash kind={flash.kind} text={flash.text} />}

      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Type</th>
            <th>Agent</th>
            <th>Δ Crédits</th>
            <th>Δ Stock</th>
            <th>Note</th>
          </tr>
        </thead>
        <tbody>
          {tx.map((t) => (
            <tr key={t.id}>
              <td>{new Date(t.created_at).toLocaleString()}</td>
              <td>{t.type}</td>
              <td>{t.agent_name ?? "-"}</td>
              <td>{t.credits_delta ?? "-"}</td>
              <td>{t.stock_delta ?? "-"}</td>
              <td>{t.note ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
