import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';

import { formatDay, formatTime, instantOf, localMoment, type LocalDate, type LocalTime } from '@/domain/dates';

import type { FieldProps } from './Field';
import { PressableField } from './PressableField';

const MONDAY = 1;

interface DateFieldProps extends FieldProps {
  value: LocalDate | '';
  /** The date that the picker starts from while nothing is chosen. */
  initial: LocalDate;
  onChange: (date: LocalDate) => void;
}

export function DateField({ value, initial, onChange, ...field }: DateFieldProps) {
  const open = () => {
    DateTimePickerAndroid.open({
      mode: 'date',
      firstDayOfWeek: MONDAY,
      value: instantOf({ date: value || initial, time: '12:00' }),
      onValueChange: (_, instant) => onChange(localMoment(instant).date),
    });
  };
  return (
    <PressableField
      {...field}
      value={value ? formatDay(value) : ''}
      placeholder="Choose a date"
      icon="calendar"
      onPress={open}
    />
  );
}

interface TimeFieldProps extends FieldProps {
  value: LocalTime | '';
  initial: LocalTime;
  onChange: (time: LocalTime) => void;
}

export function TimeField({ value, initial, onChange, ...field }: TimeFieldProps) {
  const open = () => {
    DateTimePickerAndroid.open({
      mode: 'time',
      // In UTC, because the phone and the JavaScript engine can disagree about the local time of a day long ago.
      timeZoneName: 'UTC',
      value: new Date(`2000-01-01T${value || initial}:00Z`),
      onValueChange: (_, instant) => onChange(instant.toISOString().slice(11, 16)),
    });
  };
  return (
    <PressableField
      {...field}
      value={value ? formatTime(value) : ''}
      placeholder="Choose a time"
      icon="clock"
      onPress={open}
    />
  );
}
