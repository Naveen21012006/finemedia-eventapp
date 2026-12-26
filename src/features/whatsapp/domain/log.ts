import { dateOf, isRecord, textOf } from '@/domain/stored';

export type ShareChannel = 'whatsapp' | 'share_sheet';

/** One prepared message. Each step has its own time, and none of them means "delivered". */
export interface MessageLog {
  id: string;
  text: string;
  preparedAt: Date;
  channel: ShareChannel | null;
  handedOverAt: Date | null;
  markedSentAt: Date | null;
}

export function newLog(id: string, text: string, now: Date): MessageLog {
  return { id, text, preparedAt: now, channel: null, handedOverAt: null, markedSentAt: null };
}

export function readLog(data: unknown): MessageLog | null {
  const preparedAt = isRecord(data) ? dateOf(data.preparedAt) : null;
  if (!isRecord(data) || !preparedAt) return null;
  return {
    id: textOf(data.id),
    text: textOf(data.text),
    preparedAt,
    channel: data.channel === 'whatsapp' || data.channel === 'share_sheet' ? data.channel : null,
    handedOverAt: dateOf(data.handedOverAt),
    markedSentAt: dateOf(data.markedSentAt),
  };
}

/** The message would read differently today, or the group may have heard "cancelled" between it and a new confirmation. */
export function isOutdated(log: MessageLog, currentText: string, confirmedAt: Date | null): boolean {
  return log.text !== currentText || (confirmedAt !== null && (log.handedOverAt ?? log.preparedAt) < confirmedAt);
}

export interface MessageState {
  /** The message that was handed over last and that is not marked as sent yet. The app asks about it. */
  toAskAbout: MessageLog | null;
  /** The newest message that was marked as sent. */
  posted: MessageLog | null;
  /** The newest message that left the app, whether or not it was marked as sent. */
  shared: MessageLog | null;
  /** An unsent message with exactly the current text, which can be handed over again. */
  reusable: MessageLog | null;
}

/** `logs` in any order. `currentText` is the message for the event as it is now. */
export function readMessageState(logs: MessageLog[], currentText: string): MessageState {
  const newestFirst = [...logs].sort((a, b) => b.preparedAt.getTime() - a.preparedAt.getTime());
  const [newest] = newestFirst;
  return {
    toAskAbout: newest && newest.handedOverAt !== null && newest.markedSentAt === null ? newest : null,
    posted: newestFirst.find((log) => log.markedSentAt !== null) ?? null,
    shared: newestFirst.find((log) => log.handedOverAt !== null) ?? null,
    reusable: newest && newest.markedSentAt === null && newest.text === currentText ? newest : null,
  };
}
