const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

// These rules enforce the layers described in docs/ARCHITECTURE.md.
const noStorage = {
  group: ['expo-sqlite', 'expo-file-system', 'expo-file-system/*', 'expo-sharing', '**/services/store'],
  message: "Only a feature's data folder may use the storage and the files of the phone. Call that folder instead.",
};
const noDataLayer = {
  group: ['**/data', 'expo-notifications'],
  message: 'Routes and screens use state hooks, not the data folder.',
};
const noState = {
  group: ['**/state'],
  message: 'The data folder only reads and writes. The state calls it, and not the other way round.',
};
const noPages = {
  group: ['**/screens', '**/components', '**/ui'],
  message: 'State, data and services must work without any page.',
};
const noFeatures = {
  group: ['**/features'],
  message: 'Code that all features share must not depend on one of them.',
};
const pureMessage = 'Business logic may import only domain files, so it can be tested without a phone.';

const restrict = (...patterns) => ({ 'no-restricted-imports': ['error', { patterns }] });

module.exports = defineConfig([
  { ignores: ['node_modules/', 'dist/', 'android/', '.expo/', 'expo-env.d.ts'] },
  expoConfig,
  // When several blocks match a file, the last one wins, so each block lists everything it needs.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/services/**', 'src/features/*/data/**', '**/*.test.{ts,tsx}'],
    rules: restrict(noStorage),
  },
  {
    files: ['src/app/**/*.{ts,tsx}', 'src/features/*/{screens,components}/**/*.{ts,tsx}'],
    ignores: ['**/*.test.tsx'],
    rules: restrict(noStorage, noDataLayer),
  },
  { files: ['src/features/*/state/**/*.{ts,tsx}'], rules: restrict(noStorage, noPages) },
  { files: ['src/features/*/data/**/*.ts'], rules: restrict(noState, noPages) },
  { files: ['src/services/**/*.ts'], rules: restrict(noFeatures, noPages) },
  { files: ['src/ui/**/*.{ts,tsx}'], rules: restrict(noStorage, noFeatures) },
  {
    files: ['src/domain/**/*.ts', 'src/features/*/domain/**/*.ts'],
    rules: {
      ...restrict({ regex: '^(?!@/|\\.)', message: pureMessage }),
      // Checks the file an import leads to, because a relative path does not always show the layer.
      'import/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: '.',
              from: './src/**',
              except: ['**/src/domain/**', '**/src/features/*/domain/**'],
              message: pureMessage,
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/domain/**/*.ts'],
    rules: restrict({ regex: '^(?!@/|\\.)', message: pureMessage }, noFeatures),
  },
  { files: ['tests/**/*.js'], languageOptions: { globals: { jest: 'readonly' } } },
]);
