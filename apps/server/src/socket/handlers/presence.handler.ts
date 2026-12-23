import type { Socket } from 'socket.io';
import type { PresenceService } from '../../modules/presence/presence.service.js';

export function registerPresenceHandlers(socket: Socket, presenceService: PresenceService): void {
  socket.on('disconnect', () => {
    presenceService.handleSocketDisconnect(socket.id);
  });
}
