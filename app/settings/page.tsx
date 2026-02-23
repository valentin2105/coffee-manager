"use client";

import { useEffect, useState } from "react";

import { Flash } from "@/components/Flash";
import { api } from "@/lib/api";

export default function SettingsPage() {
  const [creditsPerCoffee, setCreditsPerCoffee] = useState(1);
  const [stockUnit, setStockUnit] = useState<"grams" | "units">("grams");
  const [gramsPerCoffee, setGramsPerCoffee] = useState(8);
  const [lowStock, setLowStock] = useState(100);
  const [stockAdd, setStockAdd] = useState(250);
  const [stockNote, setStockNote] = useState("Achat paquet");
  const [flash, setFlash] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = async () => {
    const s = await api.getSettings();
    setCreditsPerCoffee(Number(s.credits_per_coffee ?? 1));
    setStockUnit((s.stock_unit as "grams" | "units") ?? "grams");
    setGramsPerCoffee(Number(s.grams_per_coffee ?? 8));
    setLowStock(Number(s.low_stock_threshold ?? 100));
  };

  useEffect(() => {
    load().catch((e: Error) => setFlash({ kind: "error", text: e.message }));
  }, []);

  const saveSettings = async () => {
    try {
      await api.updateSettings({
        credits_per_coffee: creditsPerCoffee,
        stock_unit: stockUnit,
        grams_per_coffee: gramsPerCoffee,
        low_stock_threshold: lowStock,
      });
      setFlash({ kind: "ok", text: "Settings enregistrés" });
    } catch (e) {
      setFlash({ kind: "error", text: (e as Error).message });
    }
  };

  const addStock = async () => {
    try {
      await api.addStock({ amount: stockAdd, note: stockNote });
      setFlash({ kind: "ok", text: "Stock ajouté" });
    } catch (e) {
      setFlash({ kind: "error", text: (e as Error).message });
    }
  };

  return (
    <div className="grid">
      <section className="card">
        <h2>Paramètres</h2>
        <label>Crédits par café</label>
        <input
          type="number"
          min={1}
          value={creditsPerCoffee}
          onChange={(e) => setCreditsPerCoffee(Number(e.target.value || 1))}
        />

        <label>Unité de stock</label>
        <select value={stockUnit} onChange={(e) => setStockUnit(e.target.value as "grams" | "units")}>
          <option value="grams">grams</option>
          <option value="units">units</option>
        </select>

        <label>Grams par café (si grams)</label>
        <input
          type="number"
          min={1}
          value={gramsPerCoffee}
          onChange={(e) => setGramsPerCoffee(Number(e.target.value || 1))}
        />

        <label>Seuil alerte stock bas</label>
        <input
          type="number"
          min={0}
          value={lowStock}
          onChange={(e) => setLowStock(Number(e.target.value || 0))}
        />

        <div className="row" style={{ marginTop: 10 }}>
          <button onClick={saveSettings}>Enregistrer</button>
        </div>
      </section>

      <section className="card">
        <h2>Stock</h2>
        <label>Quantité à ajouter</label>
        <input
          type="number"
          min={1}
          value={stockAdd}
          onChange={(e) => setStockAdd(Number(e.target.value || 1))}
        />
        <label>Note</label>
        <input value={stockNote} onChange={(e) => setStockNote(e.target.value)} />
        <div className="row" style={{ marginTop: 10 }}>
          <button onClick={addStock}>Ajouter stock</button>
        </div>
      </section>

      {flash && <Flash kind={flash.kind} text={flash.text} />}
    </div>
  );
}
