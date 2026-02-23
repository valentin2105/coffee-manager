"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Flash } from "@/components/Flash";
import { api, Agent } from "@/lib/api";

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [flash, setFlash] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = async () => {
    setAgents(await api.getAgents());
  };

  useEffect(() => {
    load().catch((e: Error) => setFlash({ kind: "error", text: e.message }));
  }, []);

  const addAgent = async () => {
    try {
      await api.createAgent({ name, email: email || undefined });
      setName("");
      setEmail("");
      await load();
      setFlash({ kind: "ok", text: "Agent créé" });
    } catch (e) {
      setFlash({ kind: "error", text: (e as Error).message });
    }
  };

  const consume = async (agentId: number) => {
    try {
      await api.consume({ agent_id: agentId, count: 1 });
      await load();
      setFlash({ kind: "ok", text: "Café consommé" });
    } catch (e) {
      setFlash({ kind: "error", text: (e as Error).message });
    }
  };

  const addCredits = async (agentId: number) => {
    try {
      await api.addCredits({ agent_id: agentId, amount: 10, note: "Recharge rapide +10" });
      await load();
      setFlash({ kind: "ok", text: "+10 crédits ajoutés" });
    } catch (e) {
      setFlash({ kind: "error", text: (e as Error).message });
    }
  };

  return (
    <div className="card">
      <h2>Agents</h2>

      <div className="row wrap" style={{ marginBottom: 12 }}>
        <input
          placeholder="Nom"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          placeholder="Email (optionnel)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button onClick={addAgent}>Ajouter un agent</button>
      </div>

      {flash && <Flash kind={flash.kind} text={flash.text} />}

      <table>
        <thead>
          <tr>
            <th>Nom</th>
            <th>Actif</th>
            <th>Solde crédits</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {agents.map((a) => (
            <tr key={a.id}>
              <td>{a.name}</td>
              <td>{a.is_active ? "Oui" : "Non"}</td>
              <td>{a.credits_balance}</td>
              <td>
                <div className="row wrap">
                  <button onClick={() => consume(a.id)}>Consommer</button>
                  <button className="secondary" onClick={() => addCredits(a.id)}>
                    + Crédits
                  </button>
                  <Link href={`/agents/${a.id}`}>
                    <button className="secondary">Voir</button>
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
