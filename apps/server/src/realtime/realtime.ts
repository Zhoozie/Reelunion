import type { Server } from 'socket.io';
import { roomChannel } from '../socket/events.js';

/** Socket.IO 广播封装，服务层通过它向房间或指定连接推送实时事件 */
export class Realtime {
  constructor(private readonly io: Server) {}

  emitToRoom(roomCode: string, event: string, payload: unknown): void {
    this.io.to(roomChannel(roomCode)).emit(event, payload);
  }

  emitToSocket(socketId: string, event: string, payload: unknown): void {
    this.io.to(socketId).emit(event, payload);
  }

  joinSocketToRoom(socketId: string, roomCode: string): void {
    const socket = this.io.sockets.sockets.get(socketId);
    socket?.join(roomChannel(roomCode));
  }

  leaveSocketFromRoom(socketId: string, roomCode: string): void {
    const socket = this.io.sockets.sockets.get(socketId);
    socket?.leave(roomChannel(roomCode));
  }

  detachAllFromRoom(roomCode: string): void {
    const channel = roomChannel(roomCode);
    this.io.in(channel).socketsLeave(channel);
  }
}
