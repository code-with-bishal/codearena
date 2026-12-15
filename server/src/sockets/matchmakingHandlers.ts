import { eq } from 'drizzle-orm';
import { getDb, schema } from '../db/index.js';
import { matchmakingService } from '../services/matchmakingService.js';
import type { TypedServer, TypedSocket } from './roomHandlers.js';

export function registerMatchmakingHandlers(_io: TypedServer, socket: TypedSocket): void {
  const socketUser = socket.data.user!;

  socket.on('matchmaking:join', async (_payload, ack) => {
    try {
      const db = getDb();
      const [user] = await db
        .select({ name: schema.users.name, rating: schema.users.rating })
        .from(schema.users)
        .where(eq(schema.users.id, socketUser.id))
        .limit(1);

      if (!user) {
        if (ack) ack({ error: 'User not found' });
        return;
      }

      const entry = await matchmakingService.enqueue({
        userId: socketUser.id,
        name: user.name,
        rating: user.rating,
        socketId: socket.id,
      });

      socket.emit('matchmaking:queued', {
        rating: entry.rating,
        joinedAt: entry.joinedAt,
      });

      await matchmakingService.processQueue();

      if (ack) ack({ ok: true, joinedAt: entry.joinedAt });
    } catch (err) {
      if (ack) ack({ error: err instanceof Error ? err.message : 'Matchmaking failed' });
    }
  });

  socket.on('matchmaking:cancel', async (_payload, ack) => {
    const removed = await matchmakingService.dequeue(socketUser.id);
    socket.emit('matchmaking:cancelled', { removed });
    if (ack) ack({ ok: true, removed });
  });

  socket.on('disconnect', () => {
    matchmakingService.dequeue(socketUser.id).catch(() => {});
  });
}
