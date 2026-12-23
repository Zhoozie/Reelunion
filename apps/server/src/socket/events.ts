export const SOCKET_EVENTS = {
  // Connection
  connectionConnected: 'connection:connected',
  connectionDisconnected: 'connection:disconnected',
  connectionReconnected: 'connection:reconnected',

  // Room / presence
  roomRejoin: 'room:rejoin',
  roomStateSync: 'room:state:sync',
  roomClosed: 'room:closed',
  roomError: 'room:error',
  roomMemberJoined: 'room:member:joined',
  roomMemberLeft: 'room:member:left',
  roomMemberUpdated: 'room:member:updated',
  roomPresence: 'room:presence',

  // Playback
  playbackPlay: 'playback:play',
  playbackPause: 'playback:pause',
  playbackSeek: 'playback:seek',
  playbackState: 'playback:state',
  playbackSync: 'playback:sync',
  playbackError: 'playback:error',

  // Playlist
  playlistItemAdded: 'playlist:item:added',
  playlistItemRemoved: 'playlist:item:removed',
  playlistItemUpdated: 'playlist:item:updated',
  playlistReordered: 'playlist:reordered',
  playlistCurrentChanged: 'playlist:current:changed',

  // Chat
  chatSend: 'chat:send',
  chatMessage: 'chat:message',
  chatHistoryRequest: 'chat:history:request',
  chatHistory: 'chat:history',
  chatError: 'chat:error',
} as const;

export function roomChannel(roomCode: string): string {
  return `room:${roomCode}`;
}
