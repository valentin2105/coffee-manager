"use client";

import { useEffect, useMemo, useState } from "react";

import { api, Agent, Stock } from "@/lib/api";

function toUserMessage(err: unknown): string {
  if (err instanceof TypeError) {
    return "Unable to reach server";
  }

  if (err instanceof Error && err.message) {
    return err.message;
  }

  return "Une erreur est survenue";
}

export default function SelfServicePage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [stock, setStock] = useState<Stock | null>(null);
  const [selectedAgentId, setSelectedAgentId] = useState<number | "">("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [agentsRes, stockRes] = await Promise.all([api.getAgents(), api.getStock()]);
      setAgents(agentsRes);
      setStock(stockRes);

      if (selectedAgentId !== "") {
        const currentAgent = agentsRes.find((a) => a.id === selectedAgentId);
        if (!currentAgent) {
          setSelectedAgentId("");
        } else if (!currentAgent.is_active) {
          setErrorMessage("Cet agent est devenu inactif. Consommation bloquée.");
        }
      }
    } catch (err) {
      setErrorMessage(toUserMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const activeAgents = useMemo(() => agents.filter((a) => a.is_active), [agents]);

  const selectedAgent = useMemo(
    () => agents.find((a) => a.id === selectedAgentId),
    [agents, selectedAgentId]
  );

  const consume = async (count: 1 | 2) => {
    if (!selectedAgentId) return;

    if (!selectedAgent?.is_active) {
      setSuccessMessage("");
      setErrorMessage("Cet agent est inactif. Consommation bloquée.");
      return;
    }

    setIsSubmitting(true);
    setSuccessMessage("");
    setErrorMessage("");

    try {
      await api.consume({ agent_id: selectedAgentId, count });
      await loadData();
      setSuccessMessage(`Consommation enregistrée: ${count} café${count > 1 ? "s" : ""}.`);
    } catch (err) {
      setErrorMessage(toUserMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const buttonsDisabled = isLoading || isSubmitting || selectedAgentId === "" || !selectedAgent?.is_active;

  return (
    <div className="card">
      <h2>Self service</h2>
      <p className="muted">Choisissez votre nom puis enregistrez votre consommation.</p>

      <label htmlFor="agent-select">Agent</label>
      <select
        id="agent-select"
        value={selectedAgentId}
        onChange={(e) => {
          setSelectedAgentId(e.target.value ? Number(e.target.value) : "");
          setErrorMessage("");
          setSuccessMessage("");
        }}
        disabled={isLoading || isSubmitting}
      >
        <option value="">Sélectionner un agent</option>
        {activeAgents.map((agent) => (
          <option key={agent.id} value={agent.id}>
            {agent.name}
          </option>
        ))}
      </select>

      <div className="grid" style={{ marginTop: 12 }}>
        <section className="card">
          <h3>Crédits actuels</h3>
          <p>{selectedAgent ? `${selectedAgent.credits_balance} crédits` : "-"}</p>
        </section>

        <section className="card">
          <h3>Stock actuel</h3>
          <p>{stock ? `${stock.available} ${stock.stock_unit}` : "-"}</p>
        </section>
      </div>

      <div className="row wrap" style={{ marginTop: 16 }}>
        <button className="touch-btn" onClick={() => consume(1)} disabled={buttonsDisabled}>
          {isSubmitting ? "Traitement..." : "Consume 1 coffee"}
        </button>
        <button className="touch-btn secondary" onClick={() => consume(2)} disabled={buttonsDisabled}>
          {isSubmitting ? "Traitement..." : "Consume 2 coffees"}
        </button>
      </div>

      {errorMessage ? <p className="flash-error" style={{ marginTop: 12 }}>{errorMessage}</p> : null}
      {successMessage ? <p className="flash-ok" style={{ marginTop: 12 }}>{successMessage}</p> : null}
    </div>
  );
}
