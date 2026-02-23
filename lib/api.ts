export type Agent = {
  id: number;
  name: string;
  email?: string | null;
  is_active: boolean;
  created_at: string;
  credits_balance: number;
};

export type Stock = {
  stock_unit: "grams" | "units";
  available: number;
  updated_at: string;
};

export type Tx = {
  id: number;
  type: string;
  agent_id?: number | null;
  agent_name?: string | null;
  credits_delta?: number | null;
  stock_delta?: number | null;
  note?: string | null;
  created_at: string;
};

export type AgentDetails = Agent & {
  history: Tx[];
};

export type Stats = {
  top_consumers_30d: Array<{ agent_id: number; name: string; coffees_equivalent: number }>;
  credits_added_30d: number;
  credits_consumed_30d: number;
  stock_added_30d: number;
  stock_consumed_30d: number;
  consumption_weekly_12w: Array<{ period: string; consumed: number }>;
  consumption_monthly_12m: Array<{ period: string; consumed: number }>;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type ApiError = {
  error_code: string;
  message: string;
  details?: Record<string, unknown>;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiError | null;
    throw new Error(body?.message ?? `API error ${res.status}`);
  }

  return res.json() as Promise<T>;
}

export const api = {
  getAgents: () => request<Agent[]>("/agents"),
  createAgent: (payload: { name: string; email?: string }) =>
    request<Agent>("/agents", { method: "POST", body: JSON.stringify(payload) }),
  updateAgent: (id: number, payload: Partial<{ name: string; email: string; is_active: boolean }>) =>
    request<Agent>(`/agents/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  getAgent: (id: number) => request<AgentDetails>(`/agents/${id}`),

  getStock: () => request<Stock>("/stock"),
  addStock: (payload: { amount: number; note?: string }) =>
    request<{ status: string }>("/stock/add", { method: "POST", body: JSON.stringify(payload) }),
  adjustStock: (payload: { amount_delta: number; note?: string }) =>
    request<{ status: string }>("/stock/adjust", { method: "POST", body: JSON.stringify(payload) }),

  addCredits: (payload: { agent_id: number; amount: number; note?: string }) =>
    request<{ status: string }>("/credits/add", { method: "POST", body: JSON.stringify(payload) }),
  adjustCredits: (payload: { agent_id: number; amount_delta: number; note?: string }) =>
    request<{ status: string }>("/credits/adjust", { method: "POST", body: JSON.stringify(payload) }),

  consume: (payload: { agent_id: number; count?: number; note?: string }) =>
    request<{ status: string }>("/consume", { method: "POST", body: JSON.stringify(payload) }),

  getTransactions: (query: string = "") => request<Tx[]>(`/transactions${query}`),
  getStats: () => request<Stats>("/stats"),

  getSettings: () => request<Record<string, string>>("/settings"),
  updateSettings: (payload: {
    credits_per_coffee: number;
    stock_unit: "grams" | "units";
    grams_per_coffee: number;
    low_stock_threshold: number;
  }) => request<{ status: string }>("/settings", { method: "PUT", body: JSON.stringify(payload) }),
};
