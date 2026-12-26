// Builds a signed APK on this Windows PC. docs/SETUP.md says what has to be in the two folders below.
//   npm run apk:test   the test version
//   npm run apk        the final version, with the application ID from .env
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';

const TOOLS = 'C:\\android';
const KEYS = 'C:\\keys';
/** The build makes very long file names, and Windows allows 260 characters. So it runs in a copy with a short path. */
const COPY = `${TOOLS}\\em`;

const project = path.resolve(import.meta.dirname, '..');
const isTest = process.argv[2] === 'test';
const signer = `${TOOLS}\\build-tools\\37.0.0\\apksigner.bat`;
const [keystore, password] = [`${KEYS}\\events.keystore`, `${KEYS}\\password.txt`];

const env = {
  ...process.env,
  APP_ENV: isTest ? 'development' : 'production',
  JAVA_HOME: `${TOOLS}\\jdk-17`,
  ANDROID_HOME: TOOLS,
  GRADLE_USER_HOME: `${TOOLS}\\gradle`,
  // Otherwise Google's tools keep files in the folder of the Windows user.
  ANDROID_USER_HOME: `${TOOLS}\\user`,
  // Without questions, because nobody may be there to answer them.
  CI: '1',
};

function stop(message) {
  console.error(message);
  process.exit(1);
}

function run(command, { attempts = 1, ...options } = {}) {
  try {
    return execSync(command, { cwd: COPY, env, stdio: 'inherit', ...options });
  } catch ({ status }) {
    // robocopy reports success with the numbers 1 to 7.
    if (command.startsWith('robocopy') && status < 8) return '';
    if (attempts > 1) {
      console.log('\nThe build stopped. Trying once more from there.');
      return run(command, { ...options, attempts: attempts - 1 });
    }
    return stop('\nStopped. The lines above say why.');
  }
}

const missing = [env.JAVA_HOME, `${TOOLS}\\ndk`, signer, keystore, password].filter((file) => !existsSync(file));
if (missing.length > 0) stop(`Not found: ${missing.join(', ')}. See "On this PC" in docs/SETUP.md.`);
if (!isTest && !existsSync(path.join(project, '.env'))) {
  stop('The final version needs its application ID in .env. See docs/SETUP.md. For the test version: npm run apk:test');
}

console.log('1/5  Reading the settings');
const settings = run('npx expo config --json', {
  cwd: project,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit'],
});
const { name, version, android } = JSON.parse(settings);
console.log(`     ${name} ${version}, ${android.package}`);

console.log(`2/5  Copying the project to ${COPY}`);
const own = ['.git', '.expo', 'android', 'dist'].map((folder) => `"${path.join(project, folder)}"`);
// The log takes the thousands of lines about files of the last build that are deleted now.
const log = `/LOG:${TOOLS}\\copy.log`;
run(`robocopy "${project}" ${COPY} /MIR /MT /R:1 /W:1 /NFL /NDL /NP ${log} /XD ${own.join(' ')}`, { cwd: project });

console.log('3/5  Creating the Android project');
run('npx expo prebuild --platform android --clean --no-install');

console.log('4/5  Building. This takes a while');
const options = [
  // For all phones: nearly all have 64 bits, some cheap ones only 32.
  '-PreactNativeArchitectures=arm64-v8a,armeabi-v7a',
  // Expo allows longer paths than Ninja can open. Zero brings back the limit that shortens them in time.
  '-Pexpo.android.cmakeObjectPathMax=0',
  '"-Dorg.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=1024m"',
  // Gives the memory back at the end.
  '--no-daemon',
];
const gradle = (task) =>
  run(`.\\gradlew.bat ${task} --console=plain ${options.join(' ')}`, { cwd: `${COPY}\\android`, attempts: 2 });
// Google's tool for texts and pictures must start within 30 seconds. On a busy PC it cannot do that next to the C++ compilers.
gradle('app:processReleaseResources');
gradle('app:assembleRelease');

console.log('5/5  Signing');
const unsigned = 'android\\app\\build\\outputs\\apk\\release\\app-release.apk';
const apk = path.join(project, 'dist', `event-manager-${version}${isTest ? '-test' : ''}.apk`);
mkdirSync(path.dirname(apk), { recursive: true });
run(`${signer} sign --v4-signing-enabled false --ks ${keystore} --ks-pass file:${password} --out "${apk}" ${unsigned}`);
run(`${signer} verify --print-certs "${apk}"`);

console.log(`\nFinished: ${apk} (${Math.round(statSync(apk).size / 1e6)} MB)`);
