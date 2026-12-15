import { eq } from 'drizzle-orm';
import type { Server, Socket } from 'socket.io';
import { getDb, schema } from '../db/index.js';
import {
  buildMatchStatePayload,
  cancelDisconnectForfeit,
  completeMatch,
  scheduleDisconnectForfeit,
  startMatch,
} from '../services/matchManager.js';
import type { ClientToServerEvents, ServerToClientEvents } from '../../../shared/types.js';

export interface SocketUser {
  id: string;
  name: string;
  rating: number;
  role: string;
}

export interface SocketData {
  user?: SocketUser;
  activeRooms?: Set<string>;
}

export type TypedServer = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;
export type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;

export function registerRoomHandlers(io: TypedServer, socket: TypedSocket): void {
  if (!socket.data.activeRooms) {
    socket.data.activeRooms = new Set();
  }

  const user = socket.data.user!;

  socket.on('room:join', async ({ roomCode } = { roomCode: '' }, ack) => {
    try {
      const code = String(roomCode || '').trim().toUpperCase();
      if (!code) {
        if (ack) ack({ error: 'roomCode is required' });
        return;
      }

      const db = getDb();
      const [match] = await db
        .select()
        .from(schema.matches)
        .where(eq(schema.matches.roomCode, code))
        .limit(1);

      if (!match) {
        if (ack) ack({ error: 'Room not found' });
        return;
      }

      const players = await db
        .select()
        .from(schema.matchPlayers)
        .where(eq(schema.matchPlayers.matchId, match.id));

      const player = players.find((p) => p.userId === user.id);
      if (!player) {
        if (ack) ack({ error: 'Not a participant in this room' });
        return;
      }

      await db
        .update(schema.matchPlayers)
        .set({ connected: true })
        .where(eq(schema.matchPlayers.id, player.id));

      cancelDisconnectForfeit(match.id, user.id);
      await socket.join(code);
      socket.data.activeRooms!.add(code);

      const payload = await buildMatchStatePayload(match.id);
      if (payload) {
        io.to(code).emit('room:state', payload);
      }
      socket.to(code).emit('opponent:status', {
        userId: user.id,
        status: 'online',
        timestamp: Date.now(),
      });

      if (ack) ack({ ok: true, ...(payload || {}) });
    } catch (err) {
      if (ack) ack({ error: err instanceof Error ? err.message : 'Room join failed' });
    }
  });

  socket.on('player:ready', async ({ roomCode, ready } = { roomCode: '' }, ack) => {
    try {
      const code = String(roomCode || '').trim().toUpperCase();
      const db = getDb();
      const [match] = await db
        .select()
        .from(schema.matches)
        .where(eq(schema.matches.roomCode, code))
        .limit(1);

      if (!match) {
        if (ack) ack({ error: 'Room not found' });
        return;
      }
      if (match.status !== 'waiting') {
        if (ack) ack({ error: 'Match is not in waiting state' });
        return;
      }

      const players = await db
        .select()
        .from(schema.matchPlayers)
        .where(eq(schema.matchPlayers.matchId, match.id));

      const player = players.find((p) => p.userId === user.id);
      if (!player) {
        if (ack) ack({ error: 'Not a participant' });
        return;
      }

      const nextReady = Boolean(ready);
      await db
        .update(schema.matchPlayers)
        .set({ ready: nextReady, connected: true })
        .where(eq(schema.matchPlayers.id, player.id));

      const payload = await buildMatchStatePayload(match.id);
      if (payload) {
        io.to(code).emit('room:state', payload);
      }

      const updatedPlayers = await db
        .select()
        .from(schema.matchPlayers)
        .where(eq(schema.matchPlayers.matchId, match.id));

      const bothReady =
        updatedPlayers.length === 2 && updatedPlayers.every((p) => p.connected && p.ready);

      if (bothReady) {
        await startMatch(match.id);
      }

      if (ack) ack({ ok: true });
    } catch (err) {
      if (ack) ack({ error: err instanceof Error ? err.message : 'Ready update failed' });
    }
  });

  socket.on('submission:running', ({ roomCode } = { roomCode: '' }) => {
    const code = String(roomCode || '').trim().toUpperCase();
    if (!code) return;
    socket.to(code).emit('submission:update', {
      userId: user.id,
      status: 'running',
      verdict: 'Pending',
      timestamp: Date.now(),
    });
  });

  socket.on('anticheat:tab_switch', async ({ roomCode } = { roomCode: '' }) => {
    try {
      const code = String(roomCode || '').trim().toUpperCase();
      if (!code) return;

      const db = getDb();
      const [match] = await db
        .select()
        .from(schema.matches)
        .where(eq(schema.matches.roomCode, code))
        .limit(1);

      if (!match || match.status !== 'active' || match.externalProblemId) {
        return;
      }

      const players = await db
        .select()
        .from(schema.matchPlayers)
        .where(eq(schema.matchPlayers.matchId, match.id));

      const player = players.find((p) => p.userId === user.id);
      if (!player) return;

      const nextSwitches = (player.tabSwitches || 0) + 1;
      await db
        .update(schema.matchPlayers)
        .set({ tabSwitches: nextSwitches })
        .where(eq(schema.matchPlayers.id, player.id));

      socket.to(code).emit('opponent:status', {
        userId: user.id,
        status: `tab switch (${nextSwitches}/3)`,
        timestamp: Date.now(),
      });

      if (nextSwitches >= 3) {
        const opponent = players.find((p) => p.userId !== user.id);
        await completeMatch(match.id, {
          endReason: 'forfeit',
          winnerId: opponent ? opponent.userId : null,
        });
      }
    } catch {
      // ignore anti-cheat socket errors
    }
  });

  socket.on('match:forfeit', async ({ roomCode } = { roomCode: '' }, ack) => {
    try {
      const code = String(roomCode || '').trim().toUpperCase();
      const db = getDb();
      const [match] = await db
        .select()
        .from(schema.matches)
        .where(eq(schema.matches.roomCode, code))
        .limit(1);

      if (!match || match.status !== 'active') {
        if (ack) ack({ error: 'No active match to forfeit' });
        return;
      }

      const players = await db
        .select()
        .from(schema.matchPlayers)
        .where(eq(schema.matchPlayers.matchId, match.id));

      const isParticipant = players.some((p) => p.userId === user.id);
      if (!isParticipant) {
        if (ack) ack({ error: 'Not a participant' });
        return;
      }

      const opponent = players.find((p) => p.userId !== user.id);
      await completeMatch(match.id, {
        endReason: 'forfeit',
        winnerId: opponent ? opponent.userId : null,
        isDraw: !opponent,
      });

      if (ack) ack({ ok: true });
    } catch (err) {
      if (ack) ack({ error: err instanceof Error ? err.message : 'Forfeit failed' });
    }
  });

  socket.on(
    'rematch:invite',
    async ({ previousRoomCode, newRoomCode } = { previousRoomCode: '', newRoomCode: '' }, ack) => {
      try {
        const prevCode = String(previousRoomCode || '').trim().toUpperCase();
        const nextCode = String(newRoomCode || '').trim().toUpperCase();
        if (!prevCode || !nextCode) {
          if (ack) ack({ error: 'Room codes are required' });
          return;
        }

        const db = getDb();
        const [match] = await db
          .select()
          .from(schema.matches)
          .where(eq(schema.matches.roomCode, prevCode))
          .limit(1);

        if (!match) {
          if (ack) ack({ error: 'Previous match not found' });
          return;
        }

        const players = await db
          .select()
          .from(schema.matchPlayers)
          .where(eq(schema.matchPlayers.matchId, match.id));

        const isParticipant = players.some((p) => p.userId === user.id);
        if (!isParticipant) {
          if (ack) ack({ error: 'Not a participant in this match' });
          return;
        }

        const opponent = players.find((p) => p.userId !== user.id);
        if (opponent) {
          io.to(`user:${opponent.userId}`).emit('rematch:invited', {
            previousRoomCode: prevCode,
            newRoomCode: nextCode,
            fromUser: {
              _id: user.id,
              name: user.name,
              rating: user.rating,
            },
          });
        }

        if (ack) ack({ ok: true, invited: Boolean(opponent) });
      } catch (err) {
        if (ack) ack({ error: err instanceof Error ? err.message : 'Rematch invite failed' });
      }
    }
  );

  socket.on('rematch:decline', ({ previousRoomCode, toUserId } = { previousRoomCode: '', toUserId: '' }) => {
    const prevCode = String(previousRoomCode || '').trim().toUpperCase();
    const targetId = String(toUserId || '').trim();
    if (!prevCode || !targetId) return;
    io.to(`user:${targetId}`).emit('rematch:declined', {
      previousRoomCode: prevCode,
      byName: user.name,
    });
  });

  socket.on('disconnect', async () => {
    const rooms = Array.from(socket.data.activeRooms || []);
    if (rooms.length === 0) return;

    const userSockets = await io.in(`user:${user.id}`).fetchSockets();
    const stillConnected = userSockets.some((s) => s.id !== socket.id);
    if (stillConnected) return;

    const db = getDb();
    for (const code of rooms) {
      try {
        const [match] = await db
          .select()
          .from(schema.matches)
          .where(eq(schema.matches.roomCode, code))
          .limit(1);
        if (!match) continue;
        if (match.status !== 'waiting' && match.status !== 'active') continue;

        const players = await db
          .select()
          .from(schema.matchPlayers)
          .where(eq(schema.matchPlayers.matchId, match.id));

        const player = players.find((p) => p.userId === user.id);
        if (!player) continue;

        await db
          .update(schema.matchPlayers)
          .set({ connected: false })
          .where(eq(schema.matchPlayers.id, player.id));

        const payload = await buildMatchStatePayload(match.id);
        if (payload) {
          io.to(code).emit('room:state', payload);
        }
        io.to(code).emit('opponent:status', {
          userId: user.id,
          status: 'disconnected',
          timestamp: Date.now(),
        });

        if (match.status === 'active') {
          scheduleDisconnectForfeit(match.id, user.id, 60000);
        }
      } catch (err) {
        console.error('Socket disconnect cleanup error:', err);
      }
    }
  });
}
