const { Pool } = require("pg");

let pool;

function getPool() {
  if (!pool) {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL environment variable is not set");
    }
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.PGSSL === "false" ? false : { rejectUnauthorized: false }
    });
  }
  return pool;
}

async function ensureTable(db) {
  await db.query(`
    CREATE TABLE IF NOT EXISTS siteboard_state (
      id TEXT PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");

  if (!process.env.DATABASE_URL) {
    return res.status(503).json({ error: "DATABASE_URL is not configured" });
  }

  try {
    const db = getPool();
    await ensureTable(db);

    if (req.method === "GET") {
      const result = await db.query(
        "SELECT data, updated_at FROM siteboard_state WHERE id = $1",
        ["default"]
      );
      if (result.rows.length === 0) {
        return res.status(200).json({ empty: true });
      }
      return res.status(200).json({
        empty: false,
        data: result.rows[0].data,
        updatedAt: result.rows[0].updated_at
      });
    }

    if (req.method === "POST") {
      if (process.env.BOARD_SECRET) {
        const provided = req.headers["x-board-secret"];
        if (provided !== process.env.BOARD_SECRET) {
          return res.status(401).json({ error: "Invalid board secret" });
        }
      }

      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      if (!body || typeof body !== "object") {
        return res.status(400).json({ error: "Invalid payload" });
      }

      const payload = {
        items: Array.isArray(body.items) ? body.items : [],
        vault: Array.isArray(body.vault) ? body.vault : [],
        strokes: Array.isArray(body.strokes) ? body.strokes : [],
        shapes: Array.isArray(body.shapes) ? body.shapes : [],
        notes: Array.isArray(body.notes) ? body.notes : [],
        theme: body.theme === "dark" ? "dark" : "light"
      };

      await db.query(
        `INSERT INTO siteboard_state (id, data, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE
         SET data = EXCLUDED.data, updated_at = NOW()`,
        ["default", JSON.stringify(payload)]
      );

      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("Board API error:", err);
    return res.status(500).json({ error: "Database error" });
  }
};
