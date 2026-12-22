import { WebSocket, WebSocketServer } from "ws";
import type { Server } from "node:http";
import { jwtVerify } from "jose";
import { config } from "./config.js";
import { db } from "./db/pool.js";

const WORLD_ID = "driftbound-public-1";
const VISIBILITY_RADIUS = 650;
const MIN_SPAWN_DISTANCE = 12000;
const secret = new TextEncoder().encode(config.JWT_SECRET);

type StructureState = {
  structure_id: string; type_id: string; x: number; y: number; z: number;
  rotation: number; w?: number; d?: number;
};
type PlayerState = {
  playerId: string; username: string;
  x: number; y: number; z: number; yaw: number; onRaft: boolean;
  raftX: number; raftY: number; raftZ: number; raftYaw: number;
  structures: StructureState[];
  updatedAt: number;
};
type Client = {
  ws: WebSocket; player: PlayerState; worldId: string;
  visiblePlayers: Set<string>; lastPersistAt: number; lastUpdateAt: number;
};
const rooms = new Map<string, Map<string, Client>>();

function send(ws: WebSocket, value: unknown): void {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(value));
}
function distance(a: PlayerState, b: PlayerState): number {
  return Math.hypot(a.raftX - b.raftX, a.raftZ - b.raftZ);
}
function stateForWire(player: PlayerState): PlayerState {
  return { ...player, structures: player.structures };
}
function decodeStructures(value: unknown): StructureState[] {
  let rows = value;
  if (typeof rows === "string") { try { rows = JSON.parse(rows); } catch { rows = []; } }
  if (!Array.isArray(rows)) return [];
  return rows.slice(0, 500).flatMap((row: any) => {
    if (!row || typeof row.type_id !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(row.type_id)) return [];
    const nums = [row.x, row.y ?? 0.325, row.z, row.rotation ?? 0];
    if (!nums.every((v) => typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 1000)) return [];
    return [{
      structure_id: typeof row.structure_id === "string" ? row.structure_id.slice(0, 100) : `structure_${Math.random().toString(36).slice(2)}`,
      type_id: row.type_id, x: nums[0], y: nums[1], z: nums[2], rotation: nums[3],
      ...(Number.isFinite(row.w) ? { w: Math.max(0, Math.min(100, row.w)) } : {}),
      ...(Number.isFinite(row.d) ? { d: Math.max(0, Math.min(100, row.d)) } : {})
    }];
  });
}

async function loadOrCreateWorldState(playerId: string, username: string): Promise<PlayerState> {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    // Lock the shared world row so two first-time logins cannot select the same spawn.
    await connection.execute("SELECT world_id FROM game_worlds WHERE world_id=? FOR UPDATE", [WORLD_ID]);
    const [existingRows] = await connection.execute<any[]>(
      `SELECT * FROM player_world_state WHERE player_id=? AND world_id=? LIMIT 1 FOR UPDATE`,
      [playerId, WORLD_ID]
    );
    let row = existingRows[0];
    if (!row) {
      const [spawnRows] = await connection.execute<any[]>(
        "SELECT spawn_x, spawn_z FROM player_world_state WHERE world_id=?",
        [WORLD_ID]
      );
      let spawnX = 0, spawnZ = 0, found = false;
      for (let attempt = 0; attempt < 600; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = 18000 + Math.random() * 82000 + Math.floor(attempt / 150) * 50000;
        const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
        if (spawnRows.every((other: any) => Math.hypot(x - Number(other.spawn_x), z - Number(other.spawn_z)) >= MIN_SPAWN_DISTANCE)) {
          spawnX = x; spawnZ = z; found = true; break;
        }
      }
      if (!found) { const angle = Math.random() * Math.PI * 2; spawnX = Math.cos(angle) * 500000; spawnZ = Math.sin(angle) * 500000; }
      await connection.execute(
        `INSERT INTO player_world_state
          (player_id, world_id, spawn_x, spawn_z, raft_x, raft_y, raft_z, player_x, player_y, player_z, structures_json)
         VALUES (?, ?, ?, ?, ?, 0.22, ?, ?, 0.545, ?, JSON_ARRAY())`,
        [playerId, WORLD_ID, spawnX, spawnZ, spawnX, spawnZ, spawnX, spawnZ]
      );
      const [createdRows] = await connection.execute<any[]>(
        "SELECT * FROM player_world_state WHERE player_id=? LIMIT 1",
        [playerId]
      );
      row = createdRows[0];
    }
    await connection.commit();
    return {
      playerId, username,
      x: Number(row.player_x), y: Number(row.player_y), z: Number(row.player_z),
      yaw: Number(row.player_yaw), onRaft: !!row.player_on_raft,
      raftX: Number(row.raft_x), raftY: Number(row.raft_y), raftZ: Number(row.raft_z),
      raftYaw: Number(row.raft_yaw), structures: decodeStructures(row.structures_json),
      updatedAt: Date.now()
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function persistPlayer(client: Client): Promise<void> {
  const p = client.player;
  await db.execute(
    `UPDATE player_world_state
        SET raft_x=?, raft_y=?, raft_z=?, raft_yaw=?,
            player_x=?, player_y=?, player_z=?, player_yaw=?, player_on_raft=?
      WHERE player_id=? AND world_id=?`,
    [p.raftX, p.raftY, p.raftZ, p.raftYaw, p.x, p.y, p.z, p.yaw, p.onRaft ? 1 : 0, p.playerId, client.worldId]
  );
}
function refreshVisibility(room: Map<string, Client>): void {
  const clients = [...room.values()];
  for (let i = 0; i < clients.length; i++) for (let j = i + 1; j < clients.length; j++) {
    const a = clients[i]!, b = clients[j]!, near = distance(a.player, b.player) <= VISIBILITY_RADIUS;
    const aKnowsB = a.visiblePlayers.has(b.player.playerId);
    const bKnowsA = b.visiblePlayers.has(a.player.playerId);
    if (near && !aKnowsB) {
      a.visiblePlayers.add(b.player.playerId); b.visiblePlayers.add(a.player.playerId);
      send(a.ws, { type: "player:join", player: stateForWire(b.player) });
      send(b.ws, { type: "player:join", player: stateForWire(a.player) });
    } else if (!near && aKnowsB) {
      a.visiblePlayers.delete(b.player.playerId); b.visiblePlayers.delete(a.player.playerId);
      send(a.ws, { type: "player:leave", playerId: b.player.playerId });
      send(b.ws, { type: "player:leave", playerId: a.player.playerId });
    } else if (near && aKnowsB) {
      send(a.ws, { type: "player:update", player: stateForWire(b.player) });
      send(b.ws, { type: "player:update", player: stateForWire(a.player) });
    }
  }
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
          const player = await loadOrCreateWorldState(account.player_id, account.username);
          const room = rooms.get(WORLD_ID) ?? new Map<string, Client>();
          rooms.set(WORLD_ID, room);
          const nearby = [...room.values()].filter((other) => distance(player, other.player) <= VISIBILITY_RADIUS);
          client = { ws, player, worldId: WORLD_ID, visiblePlayers: new Set(nearby.map((other) => other.player.playerId)), lastPersistAt: Date.now(), lastUpdateAt: Date.now() };
          clearTimeout(authTimeout);
          send(ws, { type: "welcome", worldId: WORLD_ID, playerId: player.playerId, player: stateForWire(player), players: nearby.map((other) => stateForWire(other.player)) });
          room.set(player.playerId, client);
          for (const other of nearby) {
            other.visiblePlayers.add(player.playerId);
            send(other.ws, { type: "player:join", player: stateForWire(player) });
          }
        } catch (error) {
          clearTimeout(authTimeout);
          console.error("Multiplayer authentication failed:", error);
          ws.close(4401, "Invalid session");
        }
        return;
      }

      if (message?.type === "player:update") {
        const values = [message.x, message.y, message.z, message.yaw, message.raftX, message.raftY, message.raftZ, message.raftYaw];
        if (!values.every((v) => typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 1000000)) return;

        // Treat client transforms as movement input, not authoritative state.
        // The client currently sends world-space transforms every 100 ms; allow
        // a small burst margin for frame stalls while rejecting teleports.
        const now = Date.now();
        const elapsed = Math.max(0.05, Math.min(1, (now - client.lastUpdateAt) / 1000));
        const maxTravel = 8.5 * elapsed + 1.25;
        const playerTravel = Math.hypot(
          message.x - client.player.x,
          message.z - client.player.z
        );
        const raftTravel = Math.hypot(
          message.raftX - client.player.raftX,
          message.raftZ - client.player.raftZ
        );
        const verticalTravel = Math.abs(message.y - client.player.y);
        const raftVerticalTravel = Math.abs(message.raftY - client.player.raftY);
        if (playerTravel > maxTravel || raftTravel > maxTravel ||
            verticalTravel > 12 * elapsed + 1.5 ||
            raftVerticalTravel > 4 * elapsed + 0.75) return;

        client.lastUpdateAt = now;
        Object.assign(client.player, {
          x: message.x, y: message.y, z: message.z, yaw: message.yaw,
          raftX: message.raftX, raftY: message.raftY, raftZ: message.raftZ, raftYaw: message.raftYaw,
          onRaft: !!message.onRaft, updatedAt: now
        });
        const room = rooms.get(client.worldId);
        if (room) refreshVisibility(room);
        if (now - client.lastPersistAt > 1000) {
          client.lastPersistAt = now;
          void persistPlayer(client).catch((error) => console.error("Could not persist player world state:", error));
        }
      } else if (message?.type === "raft:structures") {
        client.player.structures = decodeStructures(message.structures);
        await db.execute(
          "UPDATE player_world_state SET structures_json=? WHERE player_id=? AND world_id=?",
          [JSON.stringify(client.player.structures), client.player.playerId, client.worldId]
        );
        for (const otherId of client.visiblePlayers) {
          const other = rooms.get(client.worldId)?.get(otherId);
          if (other) send(other.ws, { type: "raft:structures", playerId: client.player.playerId, structures: client.player.structures });
        }
      }
    });
    ws.on("close", () => {
      clearTimeout(authTimeout);
      if (!client) return;
      void persistPlayer(client).catch((error) => console.error("Could not save player on disconnect:", error));
      const room = rooms.get(client.worldId);
      room?.delete(client.player.playerId);
      for (const otherId of client.visiblePlayers) {
        const other = room?.get(otherId);
        if (other) { other.visiblePlayers.delete(client.player.playerId); send(other.ws, { type: "player:leave", playerId: client.player.playerId }); }
      }
      if (room?.size === 0) rooms.delete(client.worldId);
    });
    ws.on("error", () => {});
  });
}
