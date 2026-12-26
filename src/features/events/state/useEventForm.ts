import { useState } from 'react';

import { hasErrors, type FieldErrors } from '@/domain/forms';
import { useSettings } from '@/features/settings/state/settings';
import { useToday } from '@/services/clock';
import { useAction } from '@/services/useAction';

import { detailsOf, emptyDetails, losesConfirmation, type AppEvent, type EventDetails } from '../domain/event';
import { validateEvent } from '../domain/validation';
import { createEvent, newEventId, updateEvent } from './events';

/** State of the event form. `saved` is the event being edited, or null for a new one. */
export function useEventForm(saved: AppEvent | null, initial?: Partial<EventDetails>) {
  const today = useToday();
  const { eventCategories } = useSettings();
  // Chosen once, so that a second try after a failure cannot make a second event.
  const [id] = useState(() => saved?.id ?? newEventId());
  const [details, setDetails] = useState<EventDetails>(() =>
    saved ? detailsOf(saved) : { ...emptyDetails, ...initial },
  );
  const [untouched] = useState(details);
  const [showErrors, setShowErrors] = useState(false);
  const errors: FieldErrors<EventDetails> = validateEvent(details);

  return {
    id,
    details,
    hasChanges: JSON.stringify(details) !== JSON.stringify(untouched),
    errors: showErrors ? errors : {},
    set: <Field extends keyof EventDetails>(field: Field, value: EventDetails[Field]) =>
      setDetails((current) => ({ ...current, [field]: value })),
    /** The categories from the settings, plus the event's own if it has been removed there since. */
    categories: [...new Set([...eventCategories, saved?.category ?? '', details.category])].filter(Boolean),
    /** Shows what is missing. Returns whether the form can be saved. */
    check: () => {
      setShowErrors(true);
      return !hasErrors(errors);
    },
    /** The date was moved into the past, or a new event was entered for a past date. */
    movedToPast: details.eventDate !== '' && details.eventDate < today && details.eventDate !== saved?.eventDate,
    losesConfirmation: saved !== null && losesConfirmation(saved, details),
    save: useAction(() => (saved ? updateEvent(id, details) : createEvent(id, details))),
  };
}
