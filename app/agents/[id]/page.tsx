"use client";

import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { Flash } from "@/components/Flash";
import { api, AgentDetails, Tx } from "@/lib/api";

export default function AgentDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [agent, setAgent] = useState<AgentDetails | null>(null);
  const [tx, setTx] = useState<Tx[]>([]);
  const [amount, setAmount] = useState(10);
  const [flash, setFlash] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = async () => {
    const [agentRes, txRes] = await Promise.all([api.getAgent(id), api.getTransactions(`?agent_id=${id}&limit=100`)]);
    setAgent(agentRes);
    setTx(agentRes.history?.length ? agentRes.history : txRes);
  };

  useEffect(() => {
    if (!Number.isNaN(id)) {
      load().catch((e: Error) => setFlash({ kind: "error", text: e.message }));
    }
  }, [id]);

  const doAddCredit = async () => {
    try {
      await api.addCredits({ agent_id: id, amount, note: `Recharge ${amount}` });
      await load();
      setFlash({ kind: "ok", text: "Crédits ajoutés" });
    } catch (e) {
      setFlash({ kind: "error", text: (e as Error).message });
    }
  };

  const doConsume = async () => {
    try {
      await api.consume({ agent_id: id, count: 1 });
      await load();
      setFlash({ kind: "ok", text: "Consommation enregistrée" });
    } catch (e) {
      setFlash({ kind: "error", text: (e as Error).message });
    }
  };

  const doToggleActive = async () => {
    if (!agent) return;
    try {
      await api.updateAgent(id, { is_active: !agent.is_active });
      await load();
      setFlash({ kind: "ok", text: "Statut mis à jour" });
    } catch (e) {
      setFlash({ kind: "error", text: (e as Error).message });
    }
  };

  const creditTx = useMemo(
    () => tx.filter((t) => t.agent_id === id || t.type === "STOCK_DEDUCT" || t.type === "STOCK_ADD"),
    [tx, id]
  );

  return (
    <div className="grid">
      <section className="card">
        <h2>{agent?.name ?? "Agent"}</h2>
        <p className="muted">Email: {agent?.email || "-"}</p>
        <p>
          Solde crédits: <strong>{agent?.credits_balance ?? "-"}</strong>
        </p>
        <div className="row wrap">
          <input
            type="number"
            min={1}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value || 1))}
          />
          <button onClick={doAddCredit}>+ Crédits</button>
          <button className="secondary" onClick={doConsume}>
            Consommer 1
          </button>
          <button className="danger" onClick={doToggleActive}>
            {agent?.is_active ? "Désactiver" : "Réactiver"}
          </button>
        </div>
        {flash && <Flash kind={flash.kind} text={flash.text} />}
      </section>

      <section className="card">
        <h3>Historique agent</h3>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Δ Crédits</th>
              <th>Δ Stock</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {creditTx.map((t) => (
              <tr key={t.id}>
                <td>{new Date(t.created_at).toLocaleString()}</td>
                <td>{t.type}</td>
                <td>{t.credits_delta ?? "-"}</td>
                <td>{t.stock_delta ?? "-"}</td>
                <td>{t.note ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
