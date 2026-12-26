const { AndroidImportance } = require('expo-notifications/build/NotificationChannelManager.types');
const { SchedulableTriggerInputTypes } = require('expo-notifications/build/Notifications.types');
const { PermissionStatus } = require('expo-modules-core');

const { scheduled } = require('./alarms');

const granted = { status: PermissionStatus.GRANTED, granted: true, canAskAgain: true, expires: 'never' };

module.exports = require('./empty')({
  AndroidImportance,
  PermissionStatus,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync: jest.fn(async (request) => {
    scheduled.set(request.identifier, request);
    return request.identifier;
  }),
  cancelScheduledNotificationAsync: jest.fn(async (id) => void scheduled.delete(id)),
  getAllScheduledNotificationsAsync: jest.fn(async () => [...scheduled.values()]),
  getPermissionsAsync: jest.fn(async () => granted),
  requestPermissionsAsync: jest.fn(async () => granted),
  setNotificationChannelAsync: jest.fn(async () => ({ importance: AndroidImportance.HIGH })),
  useLastNotificationResponse: jest.fn(() => null),
});
