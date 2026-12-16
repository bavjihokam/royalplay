export function emitRealtimeEvent(event, payload, room = null) {
  try {
    const io = global.__royalPlayIO;
    if (!io) return false;
    if (room) {
      io.to(room).emit(event, payload);
    } else {
      io.emit(event, payload);
    }
    return true;
  } catch {
    return false;
  }
}

export function emitUserEvent(userId, event, payload) {
  if (!userId) return false;
  return emitRealtimeEvent(event, payload, `user:${String(userId)}`);
}

export function emitMatchEvent(matchId, event, payload) {
  if (!matchId) return false;
  emitRealtimeEvent(event, payload, `match:${String(matchId)}`);
  emitRealtimeEvent(event, payload, "live-feed");
  return true;
}
