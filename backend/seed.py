from db import get_connection


def seed_if_empty():
    conn = get_connection()
    try:
        count = conn.execute("SELECT COUNT(*) as c FROM agents").fetchone()["c"]
        if count:
            return

        agents = [
            ("Alice Martin", "alice@team.local"),
            ("Benoit Leroy", "benoit@team.local"),
            ("Chloe Dupont", "chloe@team.local"),
            ("David Bernard", "david@team.local"),
            ("Emma Petit", "emma@team.local"),
        ]
        conn.executemany(
            "INSERT INTO agents (name, email, is_active, created_at) VALUES (?, ?, 1, datetime('now'))",
            agents,
        )

        conn.execute(
            "UPDATE coffee_stock SET amount_available = 1000, updated_at = datetime('now') WHERE id = 1"
        )

        ids = conn.execute("SELECT id FROM agents ORDER BY id").fetchall()
        for row in ids:
            conn.execute(
                """
                INSERT INTO transactions (type, agent_id, credits_delta, note, created_at)
                VALUES ('CREDIT_ADD', ?, 10, 'Crédits initiaux (demo)', datetime('now'))
                """,
                (row["id"],),
            )

        conn.execute(
            """
            INSERT INTO transactions (type, stock_delta, note, created_at)
            VALUES ('STOCK_ADD', 1000, 'Stock initial demo', datetime('now'))
            """
        )
        conn.commit()
    finally:
        conn.close()


if __name__ == "__main__":
    from db import init_db

    init_db()
    seed_if_empty()
    print("Seed completed")
