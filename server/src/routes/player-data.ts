import { Router, type Request, type Response, type NextFunction } from "express";
import { jwtVerify } from "jose";
import type { RowDataPacket } from "mysql2/promise";
import { config } from "../config.js";
import { db } from "../db/pool.js";

const router = Router();
const secret = new TextEncoder().encode(config.JWT_SECRET);

interface PlayerAuthRequest extends Request { playerId?: string; }

async function requirePlayer(request: PlayerAuthRequest, response: Response, next: NextFunction): Promise<void> {
  const match = request.header("authorization")?.match(/^Bearer\s+(.+)$/i);
  if (!match?.[1]) { response.status(401).json({ error: "missing_access_token" }); return; }
  try {
    const { payload } = await jwtVerify(match[1], secret, {
      issuer: "driftbound-server", audience: "driftbound-client", algorithms: ["HS256"]
    });
    if (!payload.sub || typeof payload.sid !== "string") throw new Error("Invalid claims");
    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT p.player_id
         FROM players p JOIN accounts a ON a.account_id=p.account_id
         JOIN refresh_sessions s ON s.account_id=a.account_id
        WHERE a.account_id=? AND s.session_id=? AND s.revoked_at IS NULL
          AND s.expires_at>UTC_TIMESTAMP() AND a.status='active'
        LIMIT 1`,
      [payload.sub, payload.sid]
    );
    if (!rows[0]) { response.status(401).json({ error: "session_expired" }); return; }
    request.playerId = String(rows[0].player_id);
    next();
  } catch {
    response.status(401).json({ error: "invalid_access_token" });
  }
}

router.get("/state", requirePlayer, async (request: PlayerAuthRequest, response) => {
  try {
    const playerId = request.playerId;
    if (!playerId) { response.status(401).json({ error: "missing_player" }); return; }
    const [rows] = await db.execute<RowDataPacket[]>(
      "SELECT game_data FROM player_game_data WHERE player_id=? LIMIT 1",
      [playerId]
    );
    let gameData = rows[0]?.game_data ?? null;
    if (typeof gameData === "string") { try { gameData = JSON.parse(gameData); } catch { gameData = null; } }
    response.json({ ok: true, playerId: request.playerId, gameData });
  } catch (error) {
    console.error("Could not load player game data:", error);
    response.status(500).json({ error: "player_data_load_failed" });
  }
});

router.put("/state", requirePlayer, async (request: PlayerAuthRequest, response) => {
  const data = request.body?.gameData;
  const playerId = request.playerId;
  const encoded = data && typeof data === "object" && !Array.isArray(data) ? JSON.stringify(data) : null;
  if (!playerId || !encoded || Buffer.byteLength(encoded, "utf8") > 24000) {
    response.status(400).json({ error: "invalid_game_data" }); return;
  }
  try {
    await db.execute(
      `INSERT INTO player_game_data (player_id, game_data)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE game_data=VALUES(game_data)`,
      [playerId, encoded]
    );
    response.json({ ok: true });
  } catch (error) {
    console.error("Could not save player game data:", error);
    response.status(500).json({ error: "player_data_save_failed" });
  }
});

export default router;
