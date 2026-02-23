import sqlite3
from contextlib import contextmanager
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "data.sqlite"


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


@contextmanager
def transaction():
    conn = get_connection()
    try:
        conn.execute("BEGIN")
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    conn = get_connection()
    try:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS agents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE,
                email TEXT,
                is_active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS coffee_stock (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                amount_available INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                type TEXT NOT NULL CHECK (type IN ('CREDIT_ADD','CREDIT_DEDUCT','STOCK_ADD','STOCK_DEDUCT','ADJUSTMENT')),
                agent_id INTEGER,
                credits_delta INTEGER,
                stock_delta INTEGER,
                note TEXT,
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                FOREIGN KEY(agent_id) REFERENCES agents(id)
            );

            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            """
        )

        conn.execute(
            """
            INSERT INTO coffee_stock (id, amount_available, updated_at)
            VALUES (1, 0, datetime('now'))
            ON CONFLICT(id) DO NOTHING;
            """
        )

        default_settings = {
            "credits_per_coffee": "1",
            "stock_unit": "grams",
            "grams_per_coffee": "8",
            "low_stock_threshold": "100",
        }

        for key, value in default_settings.items():
            conn.execute(
                """
                INSERT INTO settings (key, value)
                VALUES (?, ?)
                ON CONFLICT(key) DO NOTHING;
                """,
                (key, value),
            )

        conn.commit()
    finally:
        conn.close()


def db_has_data() -> bool:
    conn = get_connection()
    try:
        row = conn.execute("SELECT COUNT(*) as c FROM agents;").fetchone()
        return bool(row["c"])
    finally:
        conn.close()
