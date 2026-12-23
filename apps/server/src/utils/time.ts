export function nowMs(): number {
  return Date.now();
}

export function addMs(timestamp: number, durationMs: number): number {
  return timestamp + durationMs;
}
