import { AppText, Button, Card, Notice, SelectField, TextField, TimeField, useLeaveGuard } from '@/ui';

import { DEFAULT_SETTINGS, MAX_LEAD_DAYS, MIN_LEAD_DAYS } from '../domain/settings';
import { useCompanyForm } from '../state/useCompanyForm';
import { CategoryEditor } from './CategoryEditor';

const leadDays = Array.from({ length: MAX_LEAD_DAYS - MIN_LEAD_DAYS + 1 }, (_, index) => {
  const days = MIN_LEAD_DAYS + index;
  return { value: days, label: days === 1 ? '1 day before' : `${days} days before` };
});

export function CompanyForm({ onSaved }: { onSaved: () => void }) {
  const { settings, set, newCategory, setNewCategory, addCategory, hasChanges, errors, check, save } = useCompanyForm();
  const guard = useLeaveGuard(hasChanges);

  const submit = async () => {
    if (!check() || !(await save.run())) return;
    guard.allow();
    onSaved();
  };

  return (
    <>
      <Card>
        <AppText variant="heading">Company</AppText>
        <TextField
          label="Company name"
          value={settings.companyName}
          onChangeText={(text) => set('companyName', text)}
          error={errors.companyName}
          hint="Shown in the app and below each WhatsApp message."
          autoCapitalize="words"
          optional
        />
        <TextField
          label="WhatsApp group"
          value={settings.whatsappGroupName}
          onChangeText={(text) => set('whatsappGroupName', text)}
          error={errors.whatsappGroupName}
          hint="Reminds you which group to choose in WhatsApp."
          optional
        />
      </Card>
      <Card>
        <AppText variant="heading">Confirmation reminders</AppText>
        <SelectField
          label="First reminder"
          value={settings.reminderLeadDays}
          options={leadDays}
          onChange={(days) => set('reminderLeadDays', days)}
          error={errors.reminderLeadDays}
        />
        <TimeField
          label="Time of day"
          value={settings.reminderTime}
          initial={DEFAULT_SETTINGS.reminderTime}
          onChange={(time) => set('reminderTime', time)}
          error={errors.reminderTime}
          hint="Every day at this time, until you confirm or cancel the event."
        />
      </Card>
      <Card>
        <AppText variant="heading">Event categories</AppText>
        <CategoryEditor
          categories={settings.eventCategories}
          onChange={(categories) => set('eventCategories', categories)}
          draft={newCategory}
          onDraft={setNewCategory}
          onAdd={addCategory}
          error={errors.eventCategories}
        />
      </Card>
      {Object.keys(errors).length > 0 ? <Notice tone="error" message="Some fields need your attention." /> : null}
      {save.error ? <Notice tone="error" message={save.error} /> : null}
      <Button label="Save settings" loading={save.busy} onPress={() => void submit()} />
      {guard.question}
    </>
  );
}
