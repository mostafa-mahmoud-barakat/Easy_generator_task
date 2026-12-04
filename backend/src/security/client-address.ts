export function clientAddress(request: Record<string, unknown>): string {
  const socket = request.socket;
  if (
    typeof socket !== 'object' ||
    socket === null ||
    !('remoteAddress' in socket)
  ) {
    return 'unknown';
  }

  const address = (socket as { remoteAddress?: unknown }).remoteAddress;
  if (typeof address === 'string' && address.length > 0) {
    return address;
  }

  return 'unknown';
}
