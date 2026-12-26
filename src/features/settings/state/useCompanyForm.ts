import { useState } from 'react';

import { hasErrors, type FieldErrors } from '@/domain/forms';
import { useAction } from '@/services/useAction';

import { validateSettings, type AppSettings } from '../domain/settings';
import { saveSettings, useSettings } from './settings';

export function useCompanyForm() {
  const [settings, setSettings] = useState<AppSettings>(useSettings.getState);
  const [untouched] = useState(settings);
  const [newCategory, setNewCategory] = useState('');
  const [showErrors, setShowErrors] = useState(false);

  // With the category that was typed but not added yet, because the button that saves looks like the end of it all.
  const complete: AppSettings = newCategory.trim()
    ? { ...settings, eventCategories: [...settings.eventCategories, newCategory.trim()] }
    : settings;
  const errors: FieldErrors<AppSettings> = validateSettings(complete);

  return {
    settings,
    set: <Field extends keyof AppSettings>(field: Field, value: AppSettings[Field]) =>
      setSettings((current) => ({ ...current, [field]: value })),
    newCategory,
    setNewCategory,
    addCategory: () => {
      setSettings(complete);
      setNewCategory('');
    },
    hasChanges: JSON.stringify(complete) !== JSON.stringify(untouched),
    errors: showErrors ? errors : {},
    check: () => {
      setShowErrors(true);
      return !hasErrors(errors);
    },
    save: useAction(() => saveSettings(complete)),
  };
}
