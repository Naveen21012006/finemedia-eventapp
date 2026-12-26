import { create } from 'zustand';

import type { AppEvent } from '@/features/events/domain/event';
import { useSettings } from '@/features/settings/state/settings';
import { useAction } from '@/services/useAction';

import { openWhatsApp, shareWithSheet } from '../data/handOff';
import { loadLogs, saveLogs } from '../data/messageLogs';
import { isOutdated, newLog, readMessageState, type MessageLog, type ShareChannel } from '../domain/log';
import { eventMessage } from '../domain/message';

/** The records of all prepared messages, by event ID. */
export const useMessageStore = create<Record<string, MessageLog[]>>(() => ({}));

export const refreshMessages = () => useMessageStore.setState(loadLogs(), true);

const NONE: MessageLog[] = [];

function store(eventId: string, change: (logs: MessageLog[]) => MessageLog[]): void {
  const logs = change(useMessageStore.getState()[eventId] ?? NONE);
  saveLogs(eventId, logs);
  useMessageStore.setState({ [eventId]: logs });
}

const update = (eventId: string, id: string, changes: Partial<MessageLog>) =>
  store(eventId, (logs) => logs.map((log) => (log.id === id ? { ...log, ...changes } : log)));

/** What the group may believe about an event, as far as messages have left the app and were marked as sent. */
export function useGroupState(event: AppEvent) {
  const { companyName } = useSettings();
  const logs = useMessageStore((all) => all[event.id] ?? NONE);
  const text = eventMessage(event, companyName);
  const { shared, posted } = readMessageState(logs, text);
  const isCurrent = (log: MessageLog | null) => log !== null && !isOutdated(log, text, event.confirmedAt);
  return {
    wasShared: shared !== null,
    hasOldMessage: shared !== null && !isCurrent(shared),
    isPosted: isCurrent(posted),
  };
}

/** The WhatsApp message of an event: its text, what has happened with it, and the next steps. */
export function useMessage(event: AppEvent) {
  const { companyName } = useSettings();
  const logs = useMessageStore((all) => all[event.id] ?? NONE);
  const text = eventMessage(event, companyName);
  const state = readMessageState(logs, text);

  const handOver = async (way: ShareChannel) => {
    const now = new Date();
    const id = state.reusable?.id ?? now.getTime().toString(36);
    if (!state.reusable) store(event.id, (before) => [...before, newLog(id, text, now)]);
    const channel = await (way === 'whatsapp' ? openWhatsApp : shareWithSheet)(text);
    update(event.id, id, { channel, handedOverAt: new Date() });
  };

  return {
    text,
    logs,
    ...state,
    isOutdated: (log: MessageLog) => isOutdated(log, text, event.confirmedAt),
    share: useAction(handOver),
    markSent: useAction(() => {
      if (state.toAskAbout) update(event.id, state.toAskAbout.id, { markedSentAt: new Date() });
    }),
  };
}
