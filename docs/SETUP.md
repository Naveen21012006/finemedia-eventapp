# Set up the app

1. [Try it with Expo Go](#1-try-it-with-expo-go), without building anything
2. [Build the APK](#2-build-the-apk), the installation file of the app
3. [Install it on the phone](#3-install-it-on-the-phone)
4. [Prepare the phone](#4-prepare-the-phone), so that reminders appear
5. [Check it once](#5-check-it-once)
6. [Look after it](#6-look-after-it): backups, updates, a new phone

With the recommended choices, every step is free of charge.

## 1. Try it with Expo Go

Expo Go is a free app that opens a project from a PC. It is good for looking around, but not for daily use, because the PC has to stay on.

1. Install **Expo Go** from Google Play on the phone.
2. Connect the phone to the Wi-Fi of the same router as the PC. A guest Wi-Fi usually keeps devices apart.
3. On the PC, open PowerShell in the project folder. Enter `npm install` once, and then `npm start`. If PowerShell says that running scripts is disabled, enter `npm.cmd` in place of `npm`. If Windows asks whether Node.js may use the network, allow it.
4. Open Expo Go, choose the QR code scanner and scan the code in the PowerShell window.

You need no account. If the program asks for a login, choose **Proceed anonymously**.

While you use Expo Go:

- **In early January 2027 Google Play updates Expo Go to a version that cannot open this project.** Turn off automatic updates for Expo Go in Google Play before that. If it has already happened, uninstall Expo Go and install its version for SDK 58 from [expo.dev/go](https://expo.dev/go).
- **Use only the test reminder there.** In Expo Go, planned reminders can come an hour late or not at all. That says nothing about the real app.
- **Enter only test events.** Expo Go keeps them to itself, and the real app starts empty. A [backup file](#backups) can carry events over.
- Yellow warnings about notifications are normal in Expo Go.

## 2. Build the APK

There are two versions of the app. Both can be on one phone at the same time, and a [backup file](#backups) carries events from one to the other. When the final version shows all your events, delete the test version, or both remind you.

|                   | Test version                   | Final version                                   |
| ----------------- | ------------------------------ | ----------------------------------------------- |
| For               | Trying out, also by friends    | Daily use                                       |
| Name on the phone | Event Manager (test)           | Event Manager                                   |
| Application ID    | `com.example.eventmanager.dev` | Your own, such as `com.yourcompany.events`      |
| Before the build  | Nothing to do                  | Copy `.env.example` to `.env` and enter your ID |
| Command           | `npm run apk:test`             | `npm run apk`                                   |

**Choose the ID of the final version with care.** Android recognises the app by it, for good. With another ID, the next version would be a second, empty app.

### On this PC

In the project folder, enter the command from the table. The finished APK is then in the folder `dist`. A build takes about 25 minutes on this PC, and you can go on working meanwhile. If it stops with an error while the PC is very busy, start it again when there is less to do. The script [build-apk.mjs](../scripts/build-apk.mjs) copies the project to a folder with a short path, because Windows limits file paths to 260 characters. There it creates the Android project, builds it and signs it.

It needs two folders. Both have been on this PC since 25 December 2026:

| Folder       | Content                                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `C:\keys`    | The signing key `events.keystore` (its alias is `events`), and in `password.txt` its password, which is also the password of the key                                                                                        |
| `C:\android` | Java 17, Google's Android tools, a virtual phone for tests, and what the build downloads and creates, about 20 GB in all. No setting of Windows was changed, so you can delete this folder when you do not need it any more |

**Copy `C:\keys` and the project folder with its file `.env` to a safe place outside the PC.** Android installs an update only if it has the same application ID and is signed with the same key. Without them you would have to delete the app before you can install a new version, and deleting it deletes all events.

For every later version, raise `VERSION` in `app.config.ts`, for example from 1.0.0 to 1.0.1. The settings page of the app shows it, and Android does not install an older version over a newer one.

### On another PC

1. Unpack [Microsoft's Java 17](https://learn.microsoft.com/java/openjdk/download) for Windows to `C:\android\jdk-17`, and the **Command line tools only** from [Android's download page](https://developer.android.com/studio#command-line-tools-only) to `C:\android\cmdline-tools\latest`. The folder `bin` must be directly below each of them.
2. Download Google's tools, about 1 GB. Whoever uses them accepts [Google's licence](https://developer.android.com/studio/terms), and must be allowed to do so for the company.

   ```
   C:\android\cmdline-tools\latest\bin\android.exe --sdk=C:\android sdk install platform-tools platforms/android-37.0 build-tools/37.0.0 build-tools/36.0.0 cmake/3.22.1 ndk/27.1.12297006
   ```

3. Copy `C:\keys` and the project folder with its file `.env` from the old PC.
4. Install [Node.js](https://nodejs.org) 24.12 or newer, and enter `npm install` in the project folder. If PowerShell says that running scripts is disabled, enter `npm.cmd` in place of `npm`.

### In Expo's cloud

Expo can build the APK instead. Nobody has tried this with this app yet. The steps come from Expo's documentation and source code.

- It needs a free Expo account of the owner.
- [Expo's rules](https://expo.dev/acceptable-use) offer the free plan "only for pre-revenue startups, proof of concepts, and hobby and student projects". A commercial project with more than $1,500 a month in revenue must have a paid plan, from $19 a month. Ask Expo before you use the free plan for a company.
- The free plan includes 15 Android builds a month, with a queue at busy times.

Create the account at [expo.dev](https://expo.dev), fill in `.env` with your ID, and enter in the project folder:

```
npx eas-cli@latest login
npx eas-cli@latest init
```

`init` creates the project, shows an ID and then ends with the error "Cannot automatically write to dynamic config at: app.config.ts". This is expected. Enter the ID in `.env` as `EAS_PROJECT_ID`. Then go on, with your own values in place of the two examples:

```
npx eas-cli@latest env:set --environment production --visibility plaintext --name APP_ENV --value production
npx eas-cli@latest env:set --environment production --visibility plaintext --name ANDROID_PACKAGE --value com.yourcompany.events
npx eas-cli@latest env:set --environment production --visibility plaintext --name EAS_PROJECT_ID --value 00000000-0000-0000-0000-000000000000
npx eas-cli@latest build --platform android --profile production
```

Expo asks whether it should create a signing key. If the final version from this PC is already on a phone, answer no and give it the key from `C:\keys`, or Android refuses the update. If Expo creates a key, download a copy with `npx eas-cli@latest credentials -p android` and keep it outside your Expo account.

Download the finished APK the same day. Expo says that the link works for up to 90 days, but users report 30.

## 3. Install it on the phone

The phone needs Android 7 or newer. The app does not run on an iPhone. The APK contains only the parts for phone processors, so it closes at once in an Android emulator on a PC.

1. Put the APK into Google Drive and open it there on the phone, or copy it to the phone with a USB cable. Gmail does not accept APK files.
2. Open the file on the phone. The first time, Android says that it may not install unknown apps: tap **Settings**, switch on **Allow from this source** and go back. Google Play Protect may offer to check the file, which is fine.
3. On many Samsung phones **Auto Blocker** stops the installation. Turn it off under **Settings > Security and privacy**, and on again afterwards. Every update needs this too.
4. Open the app. If it shows **Turn on reminders**, tap it and allow the notifications. On Android 12 and older the button does not appear, because notifications are allowed from the start.

**To pass the APK on to somebody**, put it into Google Drive, share it with **Anyone with the link** and send the link. Tell the person about it first: criminals send harmful APK files over WhatsApp, often as wedding invitations, and [India's government warns about them](https://www.business-standard.com/finance/personal-finance/wedding-invite-or-financial-trap-govt-warns-of-whatsapp-invitation-scam-126122100299_1.html).

**During 2027 Google starts to refuse apps from developers that it does not know, and updates of them, also when they are installed directly.** It begins in January 2027 with the big app stores and is then extended to all countries and all ways of installing. There is no date for each country yet. Two ways around it cost nothing:

- On the phone, turn on the developer options, and in them **Allow apps from unverified developers**. Android then makes you wait 24 hours once. Choose **indefinitely**. Do this as soon as the phone offers the setting, so that a later update does not have to wait. [Google explains the steps](https://support.google.com/android/answer/17588095).
- Install with a USB cable, which stays allowed. Turn on **USB debugging** in the developer options, connect the cable and allow the PC when the phone asks. Then enter `C:\android\platform-tools\adb.exe install -r dist\event-manager-1.0.1.apk` in the project folder, with the name of your file. On Samsung phones, turn off Auto Blocker for this too.

## 4. Prepare the phone

Many phones hold apps back to save battery, and an app cannot see that. Do this once, right after the installation. The **Reminders** page of the app shows the same list and has a button to the settings.

| Setting                                                | Where it exists                                                                                                                                                                                                                  |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Notifications: allowed                                 | Every phone                                                                                                                                                                                                                      |
| Battery: unrestricted, or background activity allowed  | Every phone. The words differ                                                                                                                                                                                                    |
| Manage app if unused: off                              | Android 12 and newer. On Android 13 and 14 it is called **Pause app activity if unused**, on Android 12 **Remove permissions and free up space**. Otherwise Android stops the app after about 90 days in which nobody opened it  |
| Autostart, or auto launch: on                          | Xiaomi, Oppo, vivo, realme and similar phones                                                                                                                                                                                    |
| The app is on the list of **Never auto sleeping apps** | Samsung, under **Settings > Battery > Background usage limits**. On older phones the list is called **Never sleeping apps**. Otherwise Samsung can hold the app back after about 3 days without use, and stops it after about 16 |

Then tap **Send a test reminder**, swipe the app away and lock the phone. The test must appear after about a minute. If it does not, one of these settings is still wrong.

## 5. Check it once

Phones differ, so go through these points once on your own phone, and again after a larger update.

| Try                                                                            | Expected                                                                                    |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Enter an event for tomorrow. Close the app and wait for the next reminder time | The reminder appears, although the app is closed. A tap on it opens the page **To confirm** |
| Restart the phone and unlock it before the next reminder time                  | The reminder still comes                                                                    |
| Confirm the event                                                              | No more reminders. The WhatsApp message opens                                               |
| Tap **Open WhatsApp**                                                          | WhatsApp offers your group, and the text is complete                                        |
| Save a backup in Google Drive, delete the test event, and restore the backup   | The event is back                                                                           |

## 6. Look after it

### Backups

The events are on the phone only. If the phone is lost or the app is deleted, they are gone, unless there is a backup.

The dashboard asks for one when something has changed and the last backup is more than a week old. The backup is a single file. Keep it outside the phone, for example in Google Drive. It contains the names and phone numbers of your clients, so do not share it.

If backup is switched on in the settings of the phone, Android also keeps its own copy in the Google account. Treat it as an extra only: you cannot see when it was last made. It can come back when the app is installed again on the same phone, or on a phone that was set up from the backup of the old one, and only if the APK is signed with the same key.

### Updates

1. Save a backup.
2. Install the new APK over the old app. All events stay.

**Never delete the old app first.** That deletes all events. If Android refuses the update, the new APK was signed with another key or is an older version. If a second, empty app appears, the new APK was built with another application ID. Delete the second app, and nothing is lost.

### A new or lost phone

Keep the newest APK next to the backup file, because a new phone needs both.

1. If the old phone still works, save a backup there now.
2. [Install the APK](#3-install-it-on-the-phone) on the new phone, open the app and allow the reminders.
3. Open **Settings > Backup**, tap **Choose a file** and choose the backup file. If the app shows events before that, Android has brought back its own copy, which can be older than your file.
4. [Prepare the new phone](#4-prepare-the-phone) and send a test reminder.

When the new phone shows all events, delete the app on the old one, or it goes on reminding you there.

### What can stop reminders

| What happens                                       | Effect                                                                                |
| -------------------------------------------------- | ------------------------------------------------------------------------------------- |
| The phone is off at the reminder time              | This reminder is skipped. If the event is still ahead, the next one comes a day later |
| Someone stops the app in the settings of the phone | No reminders until the app is opened                                                  |
| On some phones: the app is swiped away             | The same, unless the [settings](#4-prepare-the-phone) are right                       |
| The phone changes to another time zone             | Reminders keep the time of the old zone until the app is swiped away and opened again |
| Nobody opens the app for weeks                     | Some phones put it to sleep. See the [settings](#4-prepare-the-phone)                 |

The app plans all reminders again whenever it is opened. If you open it every few days, most of these cases repair themselves. Reminders can come a minute or two late. If they come much later on your phone, a developer can switch them to Android's alarm clock (`delivery: 'alarmClock'` in `src/features/reminders/data/alarms.ts`), which shows an alarm symbol all the time.

### If the app says that its storage is damaged

This is very rare. Clear the storage of the app in the settings of the phone, open the app and restore your last backup. If you have no backup file, delete the app and install it again instead: Android may then bring back its own copy.
