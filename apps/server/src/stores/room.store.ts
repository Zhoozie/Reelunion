import type { Room, RoomAuditLogEntry } from '../types/domain.js';

/** 内存房间 Store：保存运行中的房间、聊天与播放状态；关闭后仅保留轻量审计记录 */
export class RoomStore {
  private readonly roomsByCode = new Map<string, Room>();
  private readonly roomCodeById = new Map<string, string>();
  private readonly closedRooms = new Map<string, RoomAuditLogEntry>();

  get(roomCode: string): Room | undefined {
    return this.roomsByCode.get(roomCode);
  }

  has(roomCode: string): boolean {
    return this.roomsByCode.has(roomCode);
  }

  save(room: Room): Room {
    this.roomsByCode.set(room.roomCode, room);
    this.roomCodeById.set(room.roomId, room.roomCode);
    return room;
  }

  delete(roomCode: string): void {
    const room = this.roomsByCode.get(roomCode);
    if (!room) return;
    this.roomsByCode.delete(roomCode);
    this.roomCodeById.delete(room.roomId);
  }

  list(): Room[] {
    return [...this.roomsByCode.values()];
  }

  getByRoomId(roomId: string): Room | undefined {
    const code = this.roomCodeById.get(roomId);
    return code ? this.roomsByCode.get(code) : undefined;
  }

  markClosed(entry: RoomAuditLogEntry): void {
    this.closedRooms.set(entry.roomCode, entry);
  }

  getClosed(roomCode: string): RoomAuditLogEntry | undefined {
    return this.closedRooms.get(roomCode);
  }

  isClosed(roomCode: string): boolean {
    return this.closedRooms.has(roomCode);
  }

  listClosed(): RoomAuditLogEntry[] {
    return [...this.closedRooms.values()];
  }
}
