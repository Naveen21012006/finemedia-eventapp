import { existsSync } from 'node:fs';
import path from 'node:path';

import type { ConfigContext, ExpoConfig } from 'expo/config';
import { AndroidConfig, withAndroidManifest, withAndroidStyles } from 'expo/config-plugins';

const APP_ENVS = ['development', 'production'] as const;
type AppEnv = (typeof APP_ENVS)[number];

const VERSION = '1.0.0';
if (!/^\d+\.\d\d?\.\d\d?$/.test(VERSION)) throw new Error('VERSION needs three numbers, such as 1.0.1.');
/** Android refuses an update whose number is lower. So the number follows from the version: 1.2.3 gives 10203. */
const VERSION_CODE = VERSION.split('.').reduce((code, part) => code * 100 + Number(part), 0);
/** Always the same, so that testers can install each new test version over the old one, also next to the final app. */
const TEST_PACKAGE = 'com.example.eventmanager.dev';

const NAVY = '#0F2344';
const BLUE = '#2563EB';

// Expo CLI reads .env by itself, but EAS CLI does not. Variables that are already set win over the file.
const envFile = path.join(__dirname, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

function readAppEnv(): AppEnv {
  const value = process.env.APP_ENV || 'development';
  const match = APP_ENVS.find((env) => env === value);
  if (!match) throw new Error(`APP_ENV is "${value}". Use one of: ${APP_ENVS.join(', ')}.`);
  return match;
}

/** Android ties the saved events to this ID, so the final version must set it on purpose and never change it. */
function readAndroidPackage(appEnv: AppEnv): string {
  if (appEnv === 'development') return TEST_PACKAGE;
  const value = process.env.ANDROID_PACKAGE;
  if (!value) throw new Error(`ANDROID_PACKAGE is required when APP_ENV is "${appEnv}". See .env.example.`);
  if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(value)) {
    throw new Error(`ANDROID_PACKAGE "${value}" is not a valid Android application ID, such as com.company.events.`);
  }
  if (value.startsWith('com.example.')) {
    throw new Error('ANDROID_PACKAGE still uses com.example. Choose an ID of your own, such as com.company.events.');
  }
  return value;
}

/** Android's own date and time pickers take their colour from the theme, which would make them teal. */
const withAccentColor = (config: ExpoConfig): ExpoConfig =>
  withAndroidStyles(config, (mod) => {
    mod.modResults = AndroidConfig.Styles.assignStylesValue(mod.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: 'colorAccent',
      value: BLUE,
    });
    return mod;
  });

/** The app is in English only. On a phone set to Arabic or Hebrew, Android would mirror its pages, but not its arrows. */
const withLeftToRight = (config: ExpoConfig): ExpoConfig =>
  withAndroidManifest(config, (mod) => {
    AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults).$['android:supportsRtl'] = 'false';
    return mod;
  });

export default ({ config }: ConfigContext): ExpoConfig => {
  // .env stays on the PC. Without this check, a cloud build with a missing value would quietly use the defaults above.
  if (process.env.EAS_BUILD && !(process.env.APP_ENV && process.env.ANDROID_PACKAGE)) {
    throw new Error(
      'Set APP_ENV and ANDROID_PACKAGE in the Expo project for this build environment. See .env.example.',
    );
  }
  const appEnv = readAppEnv();
  const easProjectId = process.env.EAS_PROJECT_ID;

  const expoConfig: ExpoConfig = {
    ...config,
    name: appEnv === 'production' ? 'Event Manager' : 'Event Manager (test)',
    slug: 'event-manager',
    version: VERSION,
    scheme: 'eventmanager',
    platforms: ['android'],
    orientation: 'default',
    userInterfaceStyle: 'light',
    primaryColor: NAVY,
    icon: './assets/icon.png',
    android: {
      package: readAndroidPackage(appEnv),
      versionCode: VERSION_CODE,
      // The events are on this phone only, so Android may keep a copy in the Google account of its owner.
      allowBackup: true,
      // Without these, Android may hold a reminder back for an hour. The first is for Android 13 and newer, the other
      // for Android 12.
      permissions: ['android.permission.USE_EXACT_ALARM', 'android.permission.SCHEDULE_EXACT_ALARM'],
      // Expo's template asks for these, and this app needs none of them.
      blockedPermissions: [
        'android.permission.SYSTEM_ALERT_WINDOW',
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.WRITE_EXTERNAL_STORAGE',
      ],
      // Same setting as Expo's own SDK 58 template.
      predictiveBackGestureEnabled: false,
      adaptiveIcon: {
        backgroundColor: NAVY,
        foregroundImage: './assets/android-icon-foreground.png',
        monochromeImage: './assets/android-icon-monochrome.png',
      },
    },
    plugins: [
      'expo-router',
      ['expo-splash-screen', { backgroundColor: NAVY, image: './assets/splash-icon.png', imageWidth: 160 }],
      ['expo-notifications', { icon: './assets/notification-icon.png', color: BLUE }],
    ],
    experiments: { typedRoutes: true },
    extra: {
      appEnv,
      ...(easProjectId ? { eas: { projectId: easProjectId } } : {}),
    },
  };
  return withLeftToRight(withAccentColor(expoConfig));
};
