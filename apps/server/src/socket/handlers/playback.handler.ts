import type { Socket } from 'socket.io';
import type { PlaybackService } from '../../modules/playback/playback.service.js';
import {
  playbackPauseSchema,
  playbackPlaySchema,
  playbackSeekSchema,
} from '../../modules/playback/playback.schema.js';
import { SOCKET_EVENTS } from '../events.js';
import { getSocketUser } from '../socket.auth.js';
import { serializeSocketError } from './utils.js';

type Ack = (response: unknown) => void;

export interface PlaybackHandlerDeps {
  playbackService: PlaybackService;
}

function runWithAck(socket: Socket, ack: unknown, action: () => unknown): void {
  const reply = typeof ack === 'function' ? (ack as Ack) : undefined;
  try {
    const result = action();
    reply?.({ ok: true, ...(result as Record<string, unknown>) });
  } catch (error) {
    const payload = serializeSocketError(error);
    socket.emit(SOCKET_EVENTS.playbackError, payload);
    reply?.({ ok: false, error: payload });
  }
}

export function registerPlaybackHandlers(socket: Socket, deps: PlaybackHandlerDeps): void {
  const { playbackService } = deps;

  socket.on(SOCKET_EVENTS.playbackPlay, (payload: unknown, ack?: unknown) => {
    runWithAck(socket, ack, () => {
      const user = getSocketUser(socket);
      const input = playbackPlaySchema.parse(payload);
      return playbackService.play(input.roomCode, user, input);
    });
  });

  socket.on(SOCKET_EVENTS.playbackPause, (payload: unknown, ack?: unknown) => {
    runWithAck(socket, ack, () => {
      const user = getSocketUser(socket);
      const input = playbackPauseSchema.parse(payload);
      return playbackService.pause(input.roomCode, user, input);
    });
  });

  socket.on(SOCKET_EVENTS.playbackSeek, (payload: unknown, ack?: unknown) => {
    runWithAck(socket, ack, () => {
      const user = getSocketUser(socket);
      const input = playbackSeekSchema.parse(payload);
      return playbackService.seek(input.roomCode, user, input);
    });
  });
}
