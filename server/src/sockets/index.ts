import type { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { env } from '../config/env.js';
import { getDb, schema } from '../db/index.js';
import { isValidUuid } from '../db/helpers.js';
import { completeMatch, setSocketServer } from '../services/matchManager.js';
import { matchmakingService } from '../services/matchmakingService.js';
import { registerSubmissionMatchHooks } from '../controllers/submissionController.js';
import { registerRoomHandlers, type SocketData, type TypedServer } from './roomHandlers.js';
import { registerMatchmakingHandlers } from './matchmakingHandlers.js';
import type { ClientToServerEvents, ServerToClientEvents } from '../../../shared/types.js';

export function initSocketServer(
  httpServer: HttpServer,
  { startMatchmakingLoop = true }: { startMatchmakingLoop?: boolean } = {}
): TypedServer {
  const io = new Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>(
    httpServer,
    {
      cors: {
        origin: (origin, callback) => {
          if (!origin) return callback(null, true);
          const normalized = origin.replace(/\/+$/, '');
          if (
            env.ALLOWED_ORIGINS.includes(normalized) ||
            normalized === 'http://localhost:5173'
          ) {
            return callback(null, true);
          }
          return callback(new Error('Not allowed by CORS'));
        },
        credentials: true,
      },
    }
  );

  setSocketServer(io as unknown as Server<ClientToServerEvents, ServerToClientEvents>);

  registerSubmissionMatchHooks({
    onSubmissionUpdate: (roomCode, data) => {
      (io.to(roomCode) as unknown as { emit: (ev: string, payload: unknown) => void }).emit(
        'submission:update',
        data
      );
    },
    onAllTestsPassed: async (matchId, winnerUserId) => {
      await completeMatch(matchId, {
        endReason: 'all_tests_passed',
        winnerId: winnerUserId,
        isDraw: false,
      });
    },
  });

  if (startMatchmakingLoop) {
    matchmakingService.start(2000);
  }

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token as string | undefined;
      if (!token) {
        return next(new Error('Unauthorized: missing token'));
      }

      const payload = jwt.verify(token, env.JWT_SECRET) as { sub?: string };
      if (!payload.sub || !isValidUuid(payload.sub)) {
        return next(new Error('Unauthorized: invalid token'));
      }

      const db = getDb();
      const [user] = await db
        .select({
          id: schema.users.id,
          name: schema.users.name,
          rating: schema.users.rating,
          role: schema.users.role,
        })
        .from(schema.users)
        .where(eq(schema.users.id, payload.sub))
        .limit(1);

      if (!user) {
        return next(new Error('Unauthorized: user not found'));
      }

      socket.data.user = {
        id: user.id,
        name: user.name,
        rating: user.rating,
        role: user.role,
      };
      return next();
    } catch {
      return next(new Error('Unauthorized: invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const uid = socket.data.user!.id;
    socket.join(`user:${uid}`);
    getDb()
      .update(schema.users)
      .set({ lastActiveAt: new Date() })
      .where(eq(schema.users.id, uid))
      .catch(() => {});
    registerRoomHandlers(io, socket);
    registerMatchmakingHandlers(io, socket);
  });

  return io;
}
