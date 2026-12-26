import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import type { Action } from '@/services/useAction';

import { ConfirmButton } from './ConfirmButton';
import { DateField, TimeField } from './DateTimeFields';
import { SelectField } from './SelectField';
import { TextField } from './TextField';

describe('TextField', () => {
  test('shows what is wrong instead of the hint, also to screen readers', async () => {
    const { rerender } = await render(
      <TextField label="Phone" value="" onChangeText={jest.fn()} hint="With country code" />,
    );
    expect(screen.getByText('With country code')).toBeTruthy();
    await rerender(
      <TextField label="Phone" value="" onChangeText={jest.fn()} hint="With country code" error="Enter a number." />,
    );
    expect(screen.queryByText('With country code')).toBeNull();
    expect(screen.getByText('Enter a number.')).toBeTruthy();
    expect(screen.getByLabelText('Phone').props.accessibilityHint).toBe('Enter a number.');
  });
});

describe('SelectField', () => {
  const options = [
    { value: 1, label: '1 day' },
    { value: 2, label: '2 days' },
  ];

  test('opens a list, marks the current choice and reports the new one', async () => {
    const onChange = jest.fn();
    await render(<SelectField label="First reminder" value={2} options={options} onChange={onChange} />);
    expect(screen.queryByRole('radio')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'First reminder' }));
    expect(screen.getByRole('radio', { name: '2 days' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '1 day' })).not.toBeChecked();

    await fireEvent.press(screen.getByRole('radio', { name: '1 day' }));
    expect(onChange).toHaveBeenCalledWith(1);
    expect(screen.queryByRole('radio')).toBeNull();
  });
});

describe('date and time fields', () => {
  /** Answers Android's picker like a person who chooses this moment. */
  const choose = (date: Date) => {
    const [settings] = jest.mocked(DateTimePickerAndroid.open).mock.lastCall ?? [];
    settings?.onValueChange?.({} as never, date);
  };

  test('read the day on the face of the picker', async () => {
    const onChange = jest.fn();
    await render(<DateField label="Date" value="2027-01-16" initial="2027-01-01" onChange={onChange} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Date' }));
    const shown = jest.mocked(DateTimePickerAndroid.open).mock.lastCall?.[0].value;
    expect([shown?.getFullYear(), shown?.getMonth(), shown?.getDate()]).toEqual([2027, 0, 16]);

    choose(new Date(2027, 1, 3, 23, 59));
    expect(onChange).toHaveBeenLastCalledWith('2027-02-03');
    choose(new Date(2027, 11, 31, 0, 0));
    expect(onChange).toHaveBeenLastCalledWith('2027-12-31');
  });

  test('read the time on the face of the picker', async () => {
    const onChange = jest.fn();
    await render(<TimeField label="Start" value="" initial="18:00" onChange={onChange} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Start' }));
    expect(jest.mocked(DateTimePickerAndroid.open).mock.lastCall?.[0]).toMatchObject({
      timeZoneName: 'UTC',
      value: new Date('2000-01-01T18:00:00Z'),
    });
    choose(new Date('2000-01-01T07:05:00Z'));
    expect(onChange).toHaveBeenCalledWith('07:05');
  });
});

describe('ConfirmButton', () => {
  const actionThat = (succeeds: boolean, changes: Partial<Action<[]>> = {}): Action<[]> => ({
    run: jest.fn(async () => succeeds),
    busy: false,
    error: null,
    clearError: jest.fn(),
    ...changes,
  });
  const show = (action: Action<[]>, onDone = jest.fn()) =>
    render(
      <ConfirmButton
        label="Delete event"
        variant="dangerOutline"
        title="Delete this event?"
        message="This cannot be undone."
        confirmLabel="Yes, delete it"
        action={action}
        onDone={onDone}
      />,
    );

  test('acts only after the question is answered', async () => {
    const action = actionThat(true);
    const onDone = jest.fn();
    await show(action, onDone);
    await fireEvent.press(screen.getByRole('button', { name: 'Delete event' }));
    expect(screen.getByText('This cannot be undone.')).toBeTruthy();
    expect(action.run).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Yes, delete it' }));
    expect(action.run).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('This cannot be undone.')).toBeNull();
  });

  test('going back does nothing', async () => {
    const action = actionThat(true);
    await show(action);
    await fireEvent.press(screen.getByRole('button', { name: 'Delete event' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(action.run).not.toHaveBeenCalled();
    expect(screen.queryByText('This cannot be undone.')).toBeNull();
  });

  test('a failure keeps the question open and says why', async () => {
    const onDone = jest.fn();
    function Failing() {
      const [error, setError] = useState<string | null>(null);
      const run = async () => {
        setError('No connection. Nothing was changed.');
        return false;
      };
      return (
        <ConfirmButton
          label="Delete event"
          title="Delete this event?"
          message="This cannot be undone."
          confirmLabel="Yes, delete it"
          action={{ run, busy: false, error, clearError: () => setError(null) }}
          onDone={onDone}
        />
      );
    }
    await render(<Failing />);
    await fireEvent.press(screen.getByRole('button', { name: 'Delete event' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Yes, delete it' }));
    expect(screen.getByText('No connection. Nothing was changed.')).toBeTruthy();
    expect(screen.getByText('This cannot be undone.')).toBeTruthy();
    expect(onDone).not.toHaveBeenCalled();
  });

  test('cannot be left while the work is running', async () => {
    const action = actionThat(true);
    const { rerender } = await show(action);
    await fireEvent.press(screen.getByRole('button', { name: 'Delete event' }));
    await rerender(
      <ConfirmButton
        label="Delete event"
        variant="dangerOutline"
        title="Delete this event?"
        message="This cannot be undone."
        confirmLabel="Yes, delete it"
        action={{ ...action, busy: true }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Go back' })).toBeDisabled();
    await fireEvent.press(screen.getByLabelText('Close'));
    expect(screen.getByText('This cannot be undone.')).toBeTruthy();
  });
});
