from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Optional

from fastapi import HTTPException

from db import get_connection, transaction


@dataclass
class BusinessError(Exception):
    code: str
    message: str
    details: Optional[dict] = None

    def to_http(self, status_code: int = 400) -> HTTPException:
        return HTTPException(
            status_code=status_code,
            detail={"error_code": self.code, "message": self.message, "details": self.details},
        )


def ensure_agent_exists(conn, agent_id: int, require_active: bool = False) -> dict:
    row = conn.execute("SELECT * FROM agents WHERE id = ?", (agent_id,)).fetchone()
    if not row:
        raise BusinessError("AGENT_NOT_FOUND", "Agent introuvable", {"agent_id": agent_id})
    if require_active and row["is_active"] != 1:
        raise BusinessError("AGENT_INACTIVE", "Agent inactif", {"agent_id": agent_id})
    return dict(row)


def get_settings_map(conn) -> dict[str, str]:
    rows = conn.execute("SELECT key, value FROM settings").fetchall()
    return {r["key"]: r["value"] for r in rows}


def get_agent_balance(conn, agent_id: int) -> int:
    row = conn.execute(
        "SELECT COALESCE(SUM(credits_delta), 0) AS balance FROM transactions WHERE agent_id = ?",
        (agent_id,),
    ).fetchone()
    return int(row["balance"])


def get_stock_available(conn) -> int:
    row = conn.execute("SELECT amount_available FROM coffee_stock WHERE id = 1").fetchone()
    return int(row["amount_available"])


def add_transaction(
    conn,
    tx_type: str,
    agent_id: Optional[int] = None,
    credits_delta: Optional[int] = None,
    stock_delta: Optional[int] = None,
    note: Optional[str] = None,
):
    conn.execute(
        """
        INSERT INTO transactions (type, agent_id, credits_delta, stock_delta, note, created_at)
        VALUES (?, ?, ?, ?, ?, datetime('now'))
        """,
        (tx_type, agent_id, credits_delta, stock_delta, note),
    )


def adjust_stock(conn, delta: int):
    conn.execute(
        """
        UPDATE coffee_stock
        SET amount_available = amount_available + ?, updated_at = datetime('now')
        WHERE id = 1
        """,
        (delta,),
    )


def add_credits(agent_id: int, amount: int, note: Optional[str]):
    with transaction() as conn:
        ensure_agent_exists(conn, agent_id)
        add_transaction(conn, "CREDIT_ADD", agent_id=agent_id, credits_delta=amount, note=note)


def adjust_credits(agent_id: int, amount_delta: int, note: Optional[str]):
    with transaction() as conn:
        ensure_agent_exists(conn, agent_id)
        add_transaction(conn, "ADJUSTMENT", agent_id=agent_id, credits_delta=amount_delta, note=note)


def add_stock(amount: int, note: Optional[str]):
    with transaction() as conn:
        add_transaction(conn, "STOCK_ADD", stock_delta=amount, note=note)
        adjust_stock(conn, amount)


def adjust_stock_admin(amount_delta: int, note: Optional[str]):
    with transaction() as conn:
        current = get_stock_available(conn)
        if current + amount_delta < 0:
            raise BusinessError(
                "INSUFFICIENT_STOCK",
                "Stock insuffisant pour cet ajustement",
                {"available": current, "requested_delta": amount_delta},
            )
        add_transaction(conn, "ADJUSTMENT", stock_delta=amount_delta, note=note)
        adjust_stock(conn, amount_delta)


def consume(agent_id: int, count: int, note: Optional[str]):
    with transaction() as conn:
        ensure_agent_exists(conn, agent_id, require_active=True)
        settings = get_settings_map(conn)
        credits_per_coffee = int(settings.get("credits_per_coffee", "1"))
        stock_unit = settings.get("stock_unit", "grams")
        grams_per_coffee = int(settings.get("grams_per_coffee", "8"))

        credits_to_deduct = count * credits_per_coffee
        stock_per_coffee = grams_per_coffee if stock_unit == "grams" else 1
        stock_to_deduct = count * stock_per_coffee

        balance = get_agent_balance(conn, agent_id)
        available_stock = get_stock_available(conn)

        if balance < credits_to_deduct:
            raise BusinessError(
                "INSUFFICIENT_CREDITS",
                "Crédits insuffisants",
                {"balance": balance, "required": credits_to_deduct},
            )

        if available_stock < stock_to_deduct:
            raise BusinessError(
                "INSUFFICIENT_STOCK",
                "Stock insuffisant",
                {"available": available_stock, "required": stock_to_deduct},
            )

        suffix = f" ({count} café(s))" if count > 1 else ""
        final_note = (note or "Consommation") + suffix

        add_transaction(
            conn,
            "CREDIT_DEDUCT",
            agent_id=agent_id,
            credits_delta=-credits_to_deduct,
            note=final_note,
        )
        add_transaction(conn, "STOCK_DEDUCT", stock_delta=-stock_to_deduct, note=final_note)
        adjust_stock(conn, -stock_to_deduct)


def list_agents_with_balances() -> list[dict]:
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT
              a.id,
              a.name,
              a.email,
              a.is_active,
              a.created_at,
              COALESCE(SUM(t.credits_delta), 0) as credits_balance
            FROM agents a
            LEFT JOIN transactions t ON t.agent_id = a.id
            GROUP BY a.id
            ORDER BY a.name COLLATE NOCASE ASC
            """
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def get_agent_details(agent_id: int) -> dict:
    conn = get_connection()
    try:
        row = conn.execute(
            """
            SELECT
              a.id,
              a.name,
              a.email,
              a.is_active,
              a.created_at,
              COALESCE(SUM(t.credits_delta), 0) as credits_balance
            FROM agents a
            LEFT JOIN transactions t ON t.agent_id = a.id
            WHERE a.id = ?
            GROUP BY a.id
            """,
            (agent_id,),
        ).fetchone()
        if not row:
            raise BusinessError("AGENT_NOT_FOUND", "Agent introuvable", {"agent_id": agent_id})
        history = conn.execute(
            """
            SELECT t.*, a.name AS agent_name
            FROM transactions t
            LEFT JOIN agents a ON a.id = t.agent_id
            WHERE t.agent_id = ?
            ORDER BY t.created_at DESC, t.id DESC
            LIMIT 200
            """,
            (agent_id,),
        ).fetchall()

        payload = dict(row)
        payload["history"] = [dict(h) for h in history]
        return payload
    finally:
        conn.close()


def create_agent(name: str, email: Optional[str]) -> dict:
    conn = get_connection()
    try:
        cursor = conn.execute(
            "INSERT INTO agents (name, email, is_active, created_at) VALUES (?, ?, 1, datetime('now'))",
            (name.strip(), email),
        )
        conn.commit()
        return get_agent_details(cursor.lastrowid)
    except Exception as exc:
        conn.rollback()
        if "UNIQUE constraint failed" in str(exc):
            raise BusinessError("AGENT_NAME_EXISTS", "Un agent avec ce nom existe déjà")
        raise
    finally:
        conn.close()


def update_agent(agent_id: int, name: Optional[str], email: Optional[str], is_active: Optional[bool]) -> dict:
    conn = get_connection()
    try:
        ensure_agent_exists(conn, agent_id)
        fields = []
        params = []
        if name is not None:
            fields.append("name = ?")
            params.append(name.strip())
        if email is not None:
            fields.append("email = ?")
            params.append(email)
        if is_active is not None:
            fields.append("is_active = ?")
            params.append(1 if is_active else 0)

        if fields:
            params.append(agent_id)
            conn.execute(f"UPDATE agents SET {', '.join(fields)} WHERE id = ?", params)
            conn.commit()

        row = conn.execute(
            """
            SELECT
              a.id,
              a.name,
              a.email,
              a.is_active,
              a.created_at,
              COALESCE(SUM(t.credits_delta), 0) as credits_balance
            FROM agents a
            LEFT JOIN transactions t ON t.agent_id = a.id
            WHERE a.id = ?
            GROUP BY a.id
            """,
            (agent_id,),
        ).fetchone()
        return dict(row)
    except Exception as exc:
        conn.rollback()
        if "UNIQUE constraint failed" in str(exc):
            raise BusinessError("AGENT_NAME_EXISTS", "Un agent avec ce nom existe déjà")
        raise
    finally:
        conn.close()


def get_stock() -> dict:
    conn = get_connection()
    try:
        settings = get_settings_map(conn)
        row = conn.execute("SELECT amount_available, updated_at FROM coffee_stock WHERE id = 1").fetchone()
        return {
            "stock_unit": settings.get("stock_unit", "grams"),
            "available": int(row["amount_available"]),
            "updated_at": row["updated_at"],
        }
    finally:
        conn.close()


def list_transactions(
    limit: int,
    offset: int,
    tx_type: Optional[str],
    agent_id: Optional[int],
    start_date: Optional[str],
    end_date: Optional[str],
) -> list[dict]:
    conn = get_connection()
    try:
        query = """
            SELECT t.*, a.name AS agent_name
            FROM transactions t
            LEFT JOIN agents a ON a.id = t.agent_id
            WHERE 1=1
        """
        params: list = []
        if tx_type:
            query += " AND t.type = ?"
            params.append(tx_type)
        if agent_id is not None:
            query += " AND t.agent_id = ?"
            params.append(agent_id)
        if start_date:
            query += " AND t.created_at >= ?"
            params.append(start_date)
        if end_date:
            query += " AND t.created_at <= ?"
            params.append(end_date)

        query += " ORDER BY t.created_at DESC, t.id DESC LIMIT ? OFFSET ?"
        params.extend([limit, offset])
        rows = conn.execute(query, params).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def get_settings() -> dict[str, str]:
    conn = get_connection()
    try:
        return get_settings_map(conn)
    finally:
        conn.close()


def update_settings(values: dict):
    with transaction() as conn:
        for key, value in values.items():
            conn.execute(
                """
                INSERT INTO settings (key, value)
                VALUES (?, ?)
                ON CONFLICT(key) DO UPDATE SET value = excluded.value
                """,
                (key, str(value)),
            )


def get_stats() -> dict:
    conn = get_connection()
    try:
        top_rows = conn.execute(
            """
            SELECT a.id as agent_id, a.name, ABS(SUM(t.credits_delta)) AS coffees_equivalent
            FROM transactions t
            JOIN agents a ON a.id = t.agent_id
            WHERE t.type = 'CREDIT_DEDUCT' AND t.created_at >= datetime('now', '-30 days')
            GROUP BY a.id
            ORDER BY coffees_equivalent DESC
            LIMIT 5
            """
        ).fetchall()

        credits_added = conn.execute(
            """
            SELECT COALESCE(SUM(credits_delta), 0) as total
            FROM transactions
            WHERE type='CREDIT_ADD' AND created_at >= datetime('now', '-30 days')
            """
        ).fetchone()["total"]

        credits_consumed = conn.execute(
            """
            SELECT COALESCE(SUM(ABS(credits_delta)), 0) as total
            FROM transactions
            WHERE type='CREDIT_DEDUCT' AND created_at >= datetime('now', '-30 days')
            """
        ).fetchone()["total"]

        stock_added = conn.execute(
            """
            SELECT COALESCE(SUM(stock_delta), 0) as total
            FROM transactions
            WHERE type='STOCK_ADD' AND created_at >= datetime('now', '-30 days')
            """
        ).fetchone()["total"]

        stock_consumed = conn.execute(
            """
            SELECT COALESCE(SUM(ABS(stock_delta)), 0) as total
            FROM transactions
            WHERE type='STOCK_DEDUCT' AND created_at >= datetime('now', '-30 days')
            """
        ).fetchone()["total"]

        weekly = conn.execute(
            """
            SELECT strftime('%Y-%W', created_at) as period,
                   COALESCE(SUM(ABS(credits_delta)), 0) as consumed
            FROM transactions
            WHERE type='CREDIT_DEDUCT' AND created_at >= datetime('now', '-84 days')
            GROUP BY period
            ORDER BY period ASC
            """
        ).fetchall()

        monthly = conn.execute(
            """
            SELECT strftime('%Y-%m', created_at) as period,
                   COALESCE(SUM(ABS(credits_delta)), 0) as consumed
            FROM transactions
            WHERE type='CREDIT_DEDUCT' AND created_at >= datetime('now', '-365 days')
            GROUP BY period
            ORDER BY period ASC
            """
        ).fetchall()

        return {
            "top_consumers_30d": [dict(r) for r in top_rows],
            "credits_added_30d": int(credits_added or 0),
            "credits_consumed_30d": int(credits_consumed or 0),
            "stock_added_30d": int(stock_added or 0),
            "stock_consumed_30d": int(stock_consumed or 0),
            "consumption_weekly_12w": [dict(r) for r in weekly],
            "consumption_monthly_12m": [dict(r) for r in monthly],
        }
    finally:
        conn.close()
