import type { GuestUser, RoomMember } from '../../types/domain.js';
import type { RoomService } from '../room/room.service.js';

export interface MemberListResult {
  members: RoomMember[];
  onlineCount: number;
}

export class MemberService {
  constructor(private readonly roomService: RoomService) {}

  getMembers(roomCode: string, user: GuestUser): MemberListResult {
    const room = this.roomService.getActiveRoom(roomCode);
    this.roomService.requireMember(room, user.userId);
    const members = [...room.members]
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((member) => ({ ...member }));
    return {
      members,
      onlineCount: members.filter((member) => member.status === 'online').length,
    };
  }
}
