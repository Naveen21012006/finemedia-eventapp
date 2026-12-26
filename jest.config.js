// The tests run with the clock of this place, whatever the PC uses. It changes to summer time and back.
process.env.TZ = 'Europe/Berlin';

/** @type {import('jest').Config} */
module.exports = {
  // The plain 'jest-expo' preset runs tests as iOS.
  preset: 'jest-expo/android',
  setupFiles: ['<rootDir>/tests/setup.js'],
  // Packages whose native half exists on a phone only.
  moduleNameMapper: {
    '^@react-native-community/datetimepicker$': '<rootDir>/tests/stubs/datetimepicker.js',
    '^expo-file-system$': '<rootDir>/tests/stubs/expo-file-system.js',
    '^expo-notifications$': '<rootDir>/tests/stubs/expo-notifications.js',
    '^expo-sharing$': '<rootDir>/tests/stubs/expo-sharing.js',
    '^expo-sqlite$': '<rootDir>/tests/stubs/expo-sqlite.js',
  },
  // Every test counts the calls of its own stand-ins only.
  clearMocks: true,
  modulePathIgnorePatterns: ['<rootDir>/dist/'],
  // The preset treats "no tests found" as success, which would hide a broken setup.
  passWithNoTests: false,
  // The first test of a file also loads the code, which takes a while on a busy PC.
  testTimeout: 60_000,
};
