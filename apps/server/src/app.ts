import cors from '@fastify/cors';
import Fastify from 'fastify';
import type { FastifyInstance } from 'fastify';
import type { Server as SocketServer } from 'socket.io';
import { buildCorsOptions } from './config/cors.js';
import { loadConfig } from './config/env.js';
import type { ServerConfig } from './config/env.js';
import { createAuthHook } from './plugins/auth.js';
import { registerErrorHandler } from './plugins/error-handler.js';
import { ChatService } from './modules/chat/chat.service.js';
import { MemberService } from './modules/member/member.service.js';
import { registerMemberRoutes } from './modules/member/member.routes.js';
import { PlaybackService } from './modules/playback/playback.service.js';
import { registerPlaybackRoutes } from './modules/playback/playback.routes.js';
import { PlaylistService } from './modules/playlist/playlist.service.js';
import { registerPlaylistRoutes } from './modules/playlist/playlist.routes.js';
import { PresenceService } from './modules/presence/presence.service.js';
import { RoomService } from './modules/room/room.service.js';
import { registerRoomRoutes } from './modules/room/room.routes.js';
import { SourceService } from './modules/source/source.service.js';
import { UserService } from './modules/user/user.service.js';
import { registerUserRoutes } from './modules/user/user.routes.js';
import { Realtime } from './realtime/realtime.js';
import { createSocketIo, registerSocketHandlers } from './socket/socket.server.js';
import { RoomStore } from './stores/room.store.js';
import { UserStore } from './stores/user.store.js';

export interface AppServices {
  userService: UserService;
  roomService: RoomService;
  memberService: MemberService;
  playbackService: PlaybackService;
  playlistService: PlaylistService;
  chatService: ChatService;
  sourceService: SourceService;
  presenceService: PresenceService;
}

export interface AppContext {
  app: FastifyInstance;
  io: SocketServer;
  config: ServerConfig;
  realtime: Realtime;
  services: AppServices;
  close: () => Promise<void>;
}

export function createApp(config: ServerConfig = loadConfig()): AppContext {
  const app = Fastify({ logger: true });
  app.register(cors, buildCorsOptions(config.corsOrigins));
  registerErrorHandler(app);

  // Socket.IO 绑定到 Fastify 底层 HTTP Server，供实时服务层广播使用
  const io = createSocketIo(app, config);
  const realtime = new Realtime(io);

  const userStore = new UserStore();
  const roomStore = new RoomStore();

  const userService = new UserService(userStore);
  const chatService = new ChatService(config, roomStore, realtime);
  const roomService = new RoomService(config, roomStore, chatService, realtime);
  const sourceService = new SourceService();
  const playbackService = new PlaybackService(roomService, chatService, realtime);
  const playlistService = new PlaylistService(
    config,
    roomService,
    sourceService,
    playbackService,
    chatService,
    realtime,
  );
  const memberService = new MemberService(roomService);
  const presenceService = new PresenceService(
    config,
    roomService,
    chatService,
    playbackService,
    realtime,
  );

  roomService.onRoomClosed((roomCode) => {
    presenceService.handleRoomClosed(roomCode);
  });

  const authHook = createAuthHook(userService);

  registerUserRoutes(app, { userService, roomService, authHook });
  registerRoomRoutes(app, { roomService, presenceService, authHook });
  registerMemberRoutes(app, { memberService, authHook });
  registerPlaylistRoutes(app, { playlistService, authHook });
  registerPlaybackRoutes(app, { playbackService, authHook });

  app.get('/api/health', async () => ({
    success: true,
    message: 'Reelunion server is running!',
    data: {
      status: 'ok',
      uptime: process.uptime(),
      timestamp: Date.now(),
    },
  }));

  registerSocketHandlers(io, {
    userService,
    roomService,
    playbackService,
    chatService,
    presenceService,
    logger: app.log,
  });

  // 定时清理空房间（30 分钟）与超过最长生命周期（24 小时）的房间
  const cleanupTimer = setInterval(() => {
    try {
      const closedCodes = roomService.sweepRooms();
      if (closedCodes.length > 0) {
        app.log.info({ closedCodes }, 'Expired rooms cleaned up');
      }
    } catch (error) {
      app.log.error(error, 'Room cleanup failed');
    }
  }, config.cleanupIntervalMs);
  cleanupTimer.unref?.();

  const close = async (): Promise<void> => {
    clearInterval(cleanupTimer);
    presenceService.clearAllTimers();
    await new Promise<void>((resolve) => {
      io.close(() => resolve());
    });
    await app.close();
  };

  return {
    app,
    io,
    config,
    realtime,
    services: {
      userService,
      roomService,
      memberService,
      playbackService,
      playlistService,
      chatService,
      sourceService,
      presenceService,
    },
    close,
  };
}
