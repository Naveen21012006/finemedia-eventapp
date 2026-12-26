import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import type { AppEvent } from '@/features/events/domain/event';
import { useEvent } from '@/features/events/state/events';
import { useSettings } from '@/features/settings/state/settings';
import { AppText, Button, Card, colors, ListRow, Notice, Screen, spacing, StateView } from '@/ui';

import { MessageSteps } from '../components/MessageSteps';
import type { ShareChannel } from '../domain/log';
import { useMessage } from '../state/messages';

export function MessageScreen({ eventId }: { eventId: string }) {
  const event = useEvent(eventId);

  return (
    <Screen>
      {event?.status === 'confirmed' ? (
        <Message event={event} />
      ) : (
        <StateView
          kind="empty"
          title="Nothing to share yet"
          message="The message can be shared once the event is confirmed."
        />
      )}
    </Screen>
  );
}

function Message({ event }: { event: AppEvent }) {
  const router = useRouter();
  const { companyName, whatsappGroupName } = useSettings();
  const [answeredNotYet, setAnsweredNotYet] = useState<string | null>(null);
  const { text, logs, toAskAbout, posted, isOutdated, share, markSent } = useMessage(event);
  const group = whatsappGroupName ? `“${whatsappGroupName}”` : 'your group';
  const isAsking = toAskAbout !== null && answeredNotYet !== toAskAbout.id;
  const isDone = posted !== null && !isOutdated(posted);

  const start = (way: ShareChannel) => {
    setAnsweredNotYet(null);
    void share.run(way);
  };

  return (
    <>
      {isAsking ? (
        <Card>
          <AppText variant="heading">{`Did you post it in ${group}?`}</AppText>
          <AppText color={colors.textMuted}>
            WhatsApp does not tell the app, so only you know whether the message was sent.
          </AppText>
          {isOutdated(toAskAbout) ? (
            <Notice tone="warning" message="It is out of date by now. After this, share the new message as well." />
          ) : null}
          {markSent.error ? <Notice tone="error" message={markSent.error} /> : null}
          <Button label="Yes, it is posted" loading={markSent.busy} onPress={() => void markSent.run()} />
          <Button
            label="Not yet"
            variant="secondary"
            disabled={markSent.busy}
            onPress={() => setAnsweredNotYet(toAskAbout.id)}
          />
        </Card>
      ) : null}

      {posted && !isAsking ? (
        isDone ? (
          <Notice tone="success" title="Marked as sent" message="The message has not changed since then." />
        ) : (
          <Notice
            tone="warning"
            title="The message is out of date"
            message="It has changed since it was posted, or the event was confirmed again. Share it again."
          />
        )
      ) : null}

      <Card>
        <AppText variant="heading">Message</AppText>
        <AppText selectable>{text}</AppText>
        <AppText variant="caption" color={colors.textMuted}>
          WhatsApp shows the line between the stars in bold.
        </AppText>
        {companyName ? null : (
          <ListRow
            icon="company"
            title="Add your company name"
            detail="It then stands below every message"
            onPress={() => router.push('/company')}
          />
        )}
      </Card>

      {share.error ? <Notice tone="error" message={share.error} /> : null}
      <View style={{ gap: spacing.sm }}>
        <AppText color={colors.textMuted}>{`Choose ${group} in WhatsApp and tap send there.`}</AppText>
        <Button
          label="Open WhatsApp"
          variant={isAsking || isDone ? 'secondary' : 'primary'}
          disabled={share.busy}
          onPress={() => start('whatsapp')}
        />
        <Button
          label="Share another way"
          variant="secondary"
          disabled={share.busy}
          onPress={() => start('share_sheet')}
        />
      </View>

      {logs.length > 0 ? (
        <Card>
          <AppText variant="heading">What has happened</AppText>
          {[...logs]
            .sort((a, b) => b.preparedAt.getTime() - a.preparedAt.getTime())
            .map((log) => (
              <MessageSteps key={log.id} log={log} />
            ))}
        </Card>
      ) : null}
    </>
  );
}
