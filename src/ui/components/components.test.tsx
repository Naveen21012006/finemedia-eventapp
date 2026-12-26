import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from './Button';
import { StateView } from './StateView';
import { StatusBadge } from './StatusBadge';

describe('StatusBadge', () => {
  test.each([
    ['pending_confirmation', 'Pending'],
    ['confirmed', 'Confirmed'],
    ['cancelled', 'Cancelled'],
  ] as const)('%s is shown as text, not only as a colour', async (status, label) => {
    await render(<StatusBadge status={status} />);
    expect(screen.getByText(label)).toBeTruthy();
    expect(screen.getByLabelText(`Status: ${label}`)).toBeTruthy();
  });
});

describe('Button', () => {
  test('calls onPress once per press', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['loading', { loading: true }],
    ['disabled', { disabled: true }],
  ])('ignores presses while %s, so a double tap cannot submit twice', async (_name, props) => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} {...props} />);
    const button = screen.getByRole('button', { name: 'Save' });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
  });

  test('tells screen readers when it is busy', async () => {
    await render(<Button label="Save" onPress={jest.fn()} loading />);
    expect(screen.getByRole('button', { name: 'Save' })).toBeBusy();
  });
});

describe('StateView', () => {
  test('error state offers a retry', async () => {
    const onRetry = jest.fn();
    await render(<StateView kind="error" message="No connection" onRetry={onRetry} />);
    expect(screen.getByText('Something went wrong')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  test('error state without a retry shows no button', async () => {
    await render(<StateView kind="error" message="No access" />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
