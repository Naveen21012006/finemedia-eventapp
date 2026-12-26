import type { ConfigContext } from 'expo/config';

import buildConfig from '../app.config';

const context = {
  config: {},
  projectRoot: '',
  staticConfigPath: null,
  packageJsonPath: null,
} as unknown as ConfigContext;
const originalEnv = process.env;

function configWith(env: Record<string, string>) {
  const unset = { EAS_BUILD: '', APP_ENV: '', ANDROID_PACKAGE: '', EAS_PROJECT_ID: '' };
  process.env = { ...originalEnv, ...unset, ...env };
  return buildConfig(context);
}

afterEach(() => {
  process.env = originalEnv;
});

describe('app.config', () => {
  test('development works with no configuration', () => {
    const config = configWith({});
    expect(config.android?.package).toBe('com.example.eventmanager.dev');
    expect(config.extra).toEqual({ appEnv: 'development' });
  });

  test('the test version keeps its ID after the final version got one, so testers can update it', () => {
    expect(configWith({ ANDROID_PACKAGE: 'com.acme.events' }).android?.package).toBe('com.example.eventmanager.dev');
  });

  test('production refuses to build without an application ID', () => {
    expect(() => configWith({ APP_ENV: 'production' })).toThrow('ANDROID_PACKAGE is required');
  });

  test.each<Record<string, string>>([{}, { APP_ENV: 'development' }, { ANDROID_PACKAGE: 'com.acme.events' }])(
    'a cloud build stops instead of using a default: %j',
    (env) => {
      expect(() => configWith({ EAS_BUILD: 'true', ...env })).toThrow('Set APP_ENV and ANDROID_PACKAGE');
    },
  );

  test('a cloud build with both values set works', () => {
    const env = { EAS_BUILD: 'true', APP_ENV: 'production', ANDROID_PACKAGE: 'com.acme.events' };
    expect(configWith(env).android?.package).toBe('com.acme.events');
  });

  test('production refuses the com.example placeholder', () => {
    expect(() => configWith({ APP_ENV: 'production', ANDROID_PACKAGE: 'com.example.events' })).toThrow('com.example');
  });

  test.each(['events', 'com.Company.events', 'com.company.', 'com.1company.events', 'com company events'])(
    'rejects the malformed application ID "%s"',
    (ANDROID_PACKAGE) => {
      expect(() => configWith({ APP_ENV: 'production', ANDROID_PACKAGE })).toThrow(
        'not a valid Android application ID',
      );
    },
  );

  test('rejects an unknown environment name', () => {
    expect(() => configWith({ APP_ENV: 'prod' })).toThrow('APP_ENV is "prod"');
  });

  test('production uses the real ID and links the EAS project', () => {
    const config = configWith({ APP_ENV: 'production', ANDROID_PACKAGE: 'com.acme.events', EAS_PROJECT_ID: 'abc' });
    expect(config.name).toBe('Event Manager');
    expect(config.android?.package).toBe('com.acme.events');
    expect(config.extra).toEqual({ appEnv: 'production', eas: { projectId: 'abc' } });
  });

  test('the number for Android follows from the version', () => {
    const { version, android } = configWith({});
    const [major = NaN, minor = NaN, patch = NaN] = String(version).split('.').map(Number);
    expect(android?.versionCode).toBe(major * 10000 + minor * 100 + patch);
  });

  test('Android may set reminders to the minute', () => {
    expect(configWith({}).android?.permissions).toEqual([
      'android.permission.USE_EXACT_ALARM',
      'android.permission.SCHEDULE_EXACT_ALARM',
    ]);
  });
});
