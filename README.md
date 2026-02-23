# CafeCredits Manager

Application interne de gestion de consommation de cafe:
- annuaire d'agents
- credits par agent
- stock cafe (grams/units)
- journal des transactions
- dashboard de suivi

## Stack
- Frontend: Next.js (App Router) + React + TypeScript
- Backend: FastAPI + SQLite

## Structure

- `frontend/`: interface web
- `backend/`: API Python + SQLite (`backend/data.sqlite` cree au runtime)

## Prerequis

- Python 3.11+
- Node.js 20+
- npm

## Lancer le backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API disponible sur `http://localhost:8000`.

## Lancer le frontend

```bash
cd frontend
npm install
npm run dev
```

App disponible sur `http://localhost:3000`.

## Variables d'environnement

Frontend (`frontend/.env.local`):

```bash
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Donnees de demo (premier run)

Au demarrage backend:
- 5 agents demo
- stock initial: 1000
- settings par defaut:
  - `credits_per_coffee=1`
  - `stock_unit=grams`
  - `grams_per_coffee=8`
  - `low_stock_threshold=100`
- recharge initiale de 10 credits par agent

Le seed n'est injecte que si la table `agents` est vide.

## Script seed manuel

```bash
cd backend
python seed.py
```

## Endpoints principaux

- `GET /health`
- `GET/POST/PATCH /agents`
- `GET /agents/{id}` (inclut details + historique)
- `GET /stock`, `POST /stock/add`, `POST /stock/adjust`
- `POST /credits/add`, `POST /credits/adjust`
- `POST /consume` (transaction atomique)
- `GET /transactions`
- `GET /stats`
- `GET/PUT /settings`

## Regles metier couvertes

- Solde credits calcule depuis le journal (`transactions`)
- Refus consommation si credits insuffisants
- Refus consommation si stock insuffisant
- `POST /consume` atomique (rollback complet)
- Erreurs JSON structurees:

```json
{
  "error_code": "INSUFFICIENT_CREDITS",
  "message": "Crédits insuffisants",
  "details": {"balance": 0, "required": 2}
}
```
