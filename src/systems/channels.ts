/** A gate or switch that belongs to a named channel. */
export interface ChannelTarget {
  channel: string;
}

/** Result of trying to open a channel: a new set plus what actually changed. */
export interface ChannelResult {
  opened: Set<string>;
  newlyOpened: string[];
}

/** Gates whose channel matches the one that was triggered. */
export function gatesForChannel(
  gates: readonly ChannelTarget[],
  channel: string,
): ChannelTarget[] {
  return gates.filter((gate) => gate.channel === channel);
}

/**
 * Open a channel. Pure: the caller owns the returned set. Opening an already
 * open channel is a no-op, so switching twice cannot double-fire a gate.
 */
export function openChannel(
  opened: ReadonlySet<string>,
  gates: readonly ChannelTarget[],
  channel: string,
): ChannelResult {
  if (!channel || opened.has(channel) || gatesForChannel(gates, channel).length === 0) {
    return { opened: new Set(opened), newlyOpened: [] };
  }
  const next = new Set(opened);
  next.add(channel);
  return { opened: next, newlyOpened: [channel] };
}

/** A fresh, empty channel state (used on level start and on R). */
export function resetChannels(): Set<string> {
  return new Set<string>();
}
