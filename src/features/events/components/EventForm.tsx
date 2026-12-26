import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useToday } from '@/services/clock';
import {
  AppText,
  Button,
  Card,
  colors,
  DateField,
  Dialog,
  Notice,
  SelectField,
  spacing,
  TextField,
  TimeField,
  useLeaveGuard,
} from '@/ui';

import { plainNumber } from '../domain/event';
import { endsNextDay } from '../domain/schedule';
import type { useEventForm } from '../state/useEventForm';

interface EventFormProps {
  form: ReturnType<typeof useEventForm>;
  saveLabel: string;
  onSaved: () => void;
}

export function EventForm({ form, saveLabel, onSaved }: EventFormProps) {
  const today = useToday();
  const [askAboutPast, setAskAboutPast] = useState(false);
  const { details, errors, set, save } = form;
  const guard = useLeaveGuard(form.hasChanges);
  const hasTimes = details.startTime !== '' && details.endTime !== '' && details.startTime !== details.endTime;

  const store = async () => {
    setAskAboutPast(false);
    if (!(await save.run())) return;
    guard.allow();
    onSaved();
  };
  const submit = () => {
    if (!form.check()) return;
    if (form.movedToPast) setAskAboutPast(true);
    else void store();
  };

  return (
    <>
      <Card>
        <AppText variant="heading">Event</AppText>
        <TextField
          label="Event name"
          value={details.name}
          onChangeText={(text) => set('name', text)}
          error={errors.name}
          autoCapitalize="sentences"
        />
        <SelectField
          label="Category"
          value={details.category}
          options={[
            { value: '', label: 'No category' },
            ...form.categories.map((category) => ({ value: category, label: category })),
          ]}
          onChange={(category) => set('category', category)}
          error={errors.category}
          optional
        />
        <TextField
          label="Client name"
          value={details.clientName}
          onChangeText={(text) => set('clientName', text)}
          error={errors.clientName}
          autoCapitalize="words"
        />
        <TextField
          label="Contact number"
          value={details.contactNumber}
          onChangeText={(text) => set('contactNumber', plainNumber(text))}
          error={errors.contactNumber}
          keyboardType="phone-pad"
          optional
        />
      </Card>

      <Card>
        <AppText variant="heading">When</AppText>
        <DateField
          label="Date"
          value={details.eventDate}
          initial={today}
          onChange={(date) => set('eventDate', date)}
          error={errors.eventDate}
        />
        <View style={styles.row}>
          <View style={styles.half}>
            <TimeField
              label="Start"
              value={details.startTime}
              initial="18:00"
              onChange={(time) => set('startTime', time)}
              error={errors.startTime}
            />
          </View>
          <View style={styles.half}>
            <TimeField
              label="End"
              value={details.endTime}
              initial={details.startTime || '22:00'}
              onChange={(time) => set('endTime', time)}
              error={errors.endTime}
            />
          </View>
        </View>
        {hasTimes && endsNextDay(details) ? (
          <AppText variant="caption" color={colors.textMuted}>
            The event ends on the next day.
          </AppText>
        ) : null}
        {form.losesConfirmation ? (
          <Notice
            tone="warning"
            message="With a new date, this event goes back to pending, because the client agreed to the old date."
          />
        ) : null}
      </Card>

      <Card>
        <AppText variant="heading">Where</AppText>
        <TextField
          label="Venue"
          value={details.venue}
          onChangeText={(text) => set('venue', text)}
          error={errors.venue}
          autoCapitalize="words"
          optional
        />
        <TextField
          label="Location"
          value={details.location}
          onChangeText={(text) => set('location', text)}
          error={errors.location}
          hint="Address or map link"
          multiline
          optional
        />
      </Card>

      <Card>
        <AppText variant="heading">Notes</AppText>
        <TextField
          label="Description"
          value={details.description}
          onChangeText={(text) => set('description', text)}
          error={errors.description}
          hint="Part of the WhatsApp message."
          multiline
          optional
        />
        <TextField
          label="Internal notes"
          value={details.internalNotes}
          onChangeText={(text) => set('internalNotes', text)}
          error={errors.internalNotes}
          hint="Never part of the WhatsApp message."
          multiline
          optional
        />
      </Card>

      {save.error ? <Notice tone="error" message={save.error} /> : null}
      {Object.keys(errors).length > 0 ? <Notice tone="error" message="Some fields need your attention." /> : null}
      <Button label={saveLabel} loading={save.busy} onPress={submit} />

      {guard.question}
      <Dialog visible={askAboutPast} title="This date is in the past" onClose={() => setAskAboutPast(false)}>
        <AppText color={colors.textMuted}>Save the event anyway?</AppText>
        <View style={{ gap: spacing.sm }}>
          <Button label="Save anyway" onPress={() => void store()} />
          <Button label="Change the date" variant="secondary" onPress={() => setAskAboutPast(false)} />
        </View>
      </Dialog>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
});
