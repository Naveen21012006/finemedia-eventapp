# Event Manager

An Android app that reminds the admin of a small event company to confirm upcoming events. It costs nothing to run: it needs no account, no server and no payment card. All events stay on one phone.

**Status:** Version 1.0.0 is written, and its test version is built as an installation file (APK). The app was tried on two virtual phones, with Android 16 and Android 7. It has not run on a real phone yet. [docs/PLAN.md](docs/PLAN.md) shows what has been tested and what is needed from the owner.

## What it does

| Page       | What it is for                                                                                                                |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Dashboard  | Event counts, the next events, and everything that waits for you                                                              |
| Calendar   | Events by month, week and day                                                                                                 |
| To confirm | Every event without an answer, with buttons to call the client and to confirm. One that has passed can also be cancelled here |
| Reminders  | The next and the past reminders, a test, and the phone settings that they need                                                |
| Settings   | Company name, WhatsApp group, reminder time, event categories, and the backup file                                            |

From two days before an event, the phone reminds you every day at 9:00 AM until you confirm or cancel the event. You can change both the time and the number of days. After a confirmation, the app writes the message for your WhatsApp group. You choose the group in WhatsApp and send the message yourself.

## Try it on a phone

With the free app Expo Go you can look at the app on your phone without building anything. [docs/SETUP.md](docs/SETUP.md#1-try-it-with-expo-go) explains the steps.

## Work on it

You need Node 24.12 or newer.

```
npm install
npm start
```

| Command            | What it does                                                                                         |
| ------------------ | ---------------------------------------------------------------------------------------------------- |
| `npm start`        | Starts the app for Expo Go and shows the QR code                                                     |
| `npm run check`    | Types, lint, formatting and all tests. The tests use stand-ins for the parts of a real phone         |
| `npm test`         | Only the tests                                                                                       |
| `npm run apk:test` | Builds the installation file of the test version, see [docs/SETUP.md](docs/SETUP.md#2-build-the-apk) |
| `npm run apk`      | The same for the final version                                                                       |

## Read next

- [docs/PLAN.md](docs/PLAN.md): what became of each part of the brief, status, business choices, limits
- [docs/SETUP.md](docs/SETUP.md): Expo Go, APK, installation, phone settings, backups, a new phone
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the code is organised, and why
- [docs/DATA_MODEL.md](docs/DATA_MODEL.md): what the app stores, and what is in a backup file
