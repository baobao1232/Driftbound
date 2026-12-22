import { WebSocket, WebSocketServer } from "ws";
import type { Server } from "node:http";
import { jwtVerify } from "jose";
import { config } from "./config.js";
import { db } from "./db/pool.js";

type PlayerState = { playerId: string; username: string; x: number; y: number; z: number; yaw: number; updatedAt: number };
type Client = { ws: WebSocket; player: PlayerState; worldId: string };
const secret = new TextEncoder().encode(config.JWT_SECRET);
const rooms = new Map<string, Map<string, Client>>();

function send(ws: WebSocket, value: unknown): void {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(value));
}
function broadcast(worldId: string, exceptPlayerId: string, value: unknown): void {
  for (const [id, client] of rooms.get(worldId) ?? []) if (id !== exceptPlayerId) send(client.ws, value);
}

export function attachMultiplayer(server: Server): void {
  const wss = new WebSocketServer({ server, path: "/ws" });
  wss.on("connection", (ws) => {
    let client: Client | null = null;
    const authTimeout = setTimeout(() => { if (!client) ws.close(4401, "Authentication required"); }, 8000);
    ws.on("message", async (raw) => {
      let message: any;
      try { message = JSON.parse(raw.toString()); } catch { ws.close(4400, "Invalid JSON"); return; }
      if (!client) {
        if (message?.type !== "auth" || typeof message.token !== "string") { ws.close(4401, "Authenticate first"); return; }
        try {
          const { payload } = await jwtVerify(message.token, secret, { issuer: "driftbound-server", audience: "driftbound-client", algorithms: ["HS256"] });
          if (!payload.sub || typeof payload.sid !== "string") throw new Error("Invalid claims");
          const [rows] = await db.execute<any[]>(
            `SELECT a.account_id, a.username, p.player_id
               FROM accounts a JOIN players p ON p.account_id=a.account_id
               JOIN refresh_sessions s ON s.account_id=a.account_id
              WHERE a.account_id=? AND s.session_id=? AND s.revoked_at IS NULL
                AND s.expires_at>UTC_TIMESTAMP() AND a.status='active' LIMIT 1`,
            [payload.sub, payload.sid]
          );
          const account = rows[0];
          if (!account) throw new Error("Session expired");
          const worldId = typeof message.worldId === "string" && /^[a-zA-Z0-9_-]{3,64}$/.test(message.worldId) ? message.worldId : "driftbound-public-1";
          const room = rooms.get(worldId) ?? new Map<string, Client>();
          rooms.set(worldId, room);
          const player: PlayerState = { playerId: account.player_id, username: account.username, x: 0, y: 0, z: 0, yaw: 0, updatedAt: Date.now() };
          client = { ws, player, worldId };
          clearTimeout(authTimeout);
          send(ws, { type: "welcome", playerId: player.playerId, players: [...room.values()].map((entry) => entry.player) });
          room.set(player.playerId, client);
          broadcast(worldId, player.playerId, { type: "player:join", player });
        } catch {
          clearTimeout(authTimeout);
          ws.close(4401, "Invalid session");
        }
        return;
      }
      if (message?.type === "player:update") {
        const values = [message.x, message.y, message.z, message.yaw];
        if (!values.every((v) => typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 100000)) return;
        client.player.x = message.x; client.player.y = message.y; client.player.z = message.z;
        client.player.yaw = message.yaw; client.player.updatedAt = Date.now();
        broadcast(client.worldId, client.player.playerId, { type: "player:update", player: client.player });
      }
    });
    ws.on("close", () => {
      clearTimeout(authTimeout);
      if (!client) return;
      const room = rooms.get(client.worldId);
      room?.delete(client.player.playerId);
      broadcast(client.worldId, client.player.playerId, { type: "player:leave", playerId: client.player.playerId });
      if (room?.size === 0) rooms.delete(client.worldId);
    });
    ws.on("error", () => {});
  });
}
