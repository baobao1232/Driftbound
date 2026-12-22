import { Router, type Request, type Response, type NextFunction } from "express";
import { jwtVerify } from "jose";
import type { RowDataPacket } from "mysql2/promise";
import { config } from "../config.js";
import { db } from "../db/pool.js";

const router = Router();
const secret = new TextEncoder().encode(config.JWT_SECRET);
type AdminRequest = Request & { accountId?: string; accountRole?: string };

async function requireAdmin(request: AdminRequest, response: Response, next: NextFunction): Promise<void> {
  const token = request.header("authorization")?.match(/^Bearer\\s+(.+)$/i)?.[1];
  if (!token) { response.status(401).json({ error: "missing_access_token" }); return; }
  try {
    const { payload } = await jwtVerify(token, secret, {
      issuer: "driftbound-server", audience: "driftbound-client", algorithms: ["HS256"]
    });
    if (!payload.sub || typeof payload.sid !== "string") throw new Error("Invalid claims");
    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT a.account_id, a.role
         FROM accounts a JOIN refresh_sessions s ON s.account_id=a.account_id
        WHERE a.account_id=? AND s.session_id=? AND s.revoked_at IS NULL
          AND s.expires_at>UTC_TIMESTAMP() AND a.status='active'
        LIMIT 1`,
      [payload.sub, payload.sid]
    );
    const account = rows[0];
    if (!account) { response.status(401).json({ error: "session_expired" }); return; }
    if (account.role !== "admin") { response.status(403).json({ error: "admin_only" }); return; }
    request.accountId = String(account.account_id);
    request.accountRole = String(account.role);
    next();
  } catch {
    response.status(401).json({ error: "invalid_access_token" });
  }
}

async function readConfig(includeAdminTools = false): Promise<Record<string, unknown>> {
  const [rows] = await db.execute<RowDataPacket[]>(
    "SELECT config_key, config_data FROM global_game_config"
  );
  const result: Record<string, unknown> = {};
  for (const row of rows) {
    if (!includeAdminTools && String(row.config_key) === "island_generator") continue;
    let value = row.config_data;
    if (typeof value === "string") { try { value = JSON.parse(value); } catch { value = null; } }
    result[String(row.config_key)] = value;
  }
  return result;
}

router.get("/world-config", async (_request, response) => {
  try { response.json({ ok: true, config: await readConfig(false) }); }
  catch (error) {
    console.error("Could not read global game config:", error);
    response.status(500).json({ error: "global_config_load_failed" });
  }
});

router.get("/config", requireAdmin, async (_request, response) => {
  try { response.json({ ok: true, config: await readConfig(true) }); }
  catch (error) {
    console.error("Could not read admin config:", error);
    response.status(500).json({ error: "global_config_load_failed" });
  }
});

router.put("/config/:key", requireAdmin, async (request: AdminRequest, response) => {
  const key = String(request.params.key || "");
  if (!["build_editor", "asset_editor", "island_generator"].includes(key)) {
    response.status(404).json({ error: "unknown_config_key" }); return;
  }
  const value = request.body?.config;
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    response.status(400).json({ error: "invalid_config" }); return;
  }
  const encoded = JSON.stringify(value);
  if (Buffer.byteLength(encoded, "utf8") > (key === "island_generator" ? 5_000_000 : 24000)) {
    response.status(413).json({ error: "config_too_large" }); return;
  }
  try {
    await db.execute(
      `INSERT INTO global_game_config (config_key, config_data, updated_by)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE config_data=VALUES(config_data), updated_by=VALUES(updated_by)`,
      [key, encoded, request.accountId]
    );
    response.json({ ok: true, key, config: value });
  } catch (error) {
    console.error("Could not save global game config:", error);
    response.status(500).json({ error: "global_config_save_failed" });
  }
});

export default router;
