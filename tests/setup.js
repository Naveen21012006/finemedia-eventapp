// The real package waits for measurements that only a phone can give.
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
