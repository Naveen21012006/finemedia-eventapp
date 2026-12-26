# Architecture

This page is for developers. It explains how the app is built, and why. [PLAN.md](PLAN.md) explains what the app does and why there is no server.

## Stack

| Part       | Choice                                                    | Reason                                                                       |
| ---------- | --------------------------------------------------------- | ---------------------------------------------------------------------------- |
| App        | Expo SDK 58, React Native 0.88, TypeScript in strict mode | The owner asked for Expo                                                     |
| Navigation | Expo Router                                               | Routes are files. Once `npm start` has run, TypeScript checks every link too |
| State      | Zustand                                                   | A few small stores that also work outside of React, which the reminders need |
| Storage    | SQLite on the phone, through `expo-sqlite`                | A change is stored completely or not at all                                  |
| Reminders  | Local notifications, through `expo-notifications`         | They need no server, and Android shows them while the app is closed          |
| Backup     | `expo-file-system`, `expo-sharing`                        | Every phone already has a place for a file, such as Google Drive             |

The app is for Android only.

## Layers

```
route  ->  screen  ->  state  ->  data  ->  services/store (SQLite)
                         |
                         +----->  domain (pure business rules)
```

| Layer          | Job                                                                       | Location                               |
| -------------- | ------------------------------------------------------------------------- | -------------------------------------- |
| Route          | Maps an address to a screen, nothing else                                 | `src/app`                              |
| Presentation   | Draws the state and reports what the admin did                            | `src/features/*/screens`, `components` |
| State          | Stores and hooks. Calls the data layer and then updates what is on screen | `src/features/*/state`                 |
| Business logic | Pure functions. The current time is always an argument                    | `src/features/*/domain`, `src/domain`  |
| Data           | Turns stored documents into app types and back. Talks to the phone        | `src/features/*/data`                  |
| Services       | The database, the clock, errors                                           | `src/services`                         |

ESLint enforces this. It rejects an import in the wrong direction, business logic that imports a package, and any use of the storage outside `data`. [eslint.config.js](../eslint.config.js) holds the rules, and [src/features/README.md](../src/features/README.md) lists the features.

## Folders

```
app.config.ts    App settings, read from environment variables
src/
  app/           Routes
  features/      One folder for each feature
  domain/        Dates, texts and types that several features share
  services/      Database, clock, errors
  ui/            Design system: colours, fonts, shared components
scripts/         Builds the APK
tests/           Tests of the whole app, and stand-ins for what only a phone has
docs/
```

## How data flows

**Start.** `readEverything()` reads the whole database into memory in one go. A small company has some hundred events, so this is quick. Therefore no page needs a loading state.

**Change.** A pure function makes the new version of the event. The data layer writes it to the database, and only then the store changes, which redraws the pages. If writing fails, the page shows a message and keeps what was typed. What is on screen is therefore always what is stored.

**Reading old data.** Everything that comes from the database or from a backup goes through a function that checks it, such as `readEvent`. A damaged event is skipped, so that it cannot stop all the others.

**Time.** Dates and times of events are text, just as the admin entered them, and they mean the clock of the phone. `src/services/clock.ts` tells the pages what time it is, and it notices when the phone changes its date. Another time zone may count only after a new start of the app, because the JavaScript engine remembers the old one.

## Reminders

`planReminders` in `src/features/reminders/domain/plan.ts` is one pure function. It takes the events, the settings and the current time, and returns every reminder from now on with its text. It knows nothing about earlier plans. A new date, a confirmation or a restored backup therefore needs no special treatment: the app just plans again.

The app plans again when it starts, when it comes back to the screen, and after every change of an event or a setting. `setAlarms` then makes the phone hold exactly this plan:

1. It cancels the reminders that are not wanted any more. This comes first, because the admin may close the app right after confirming an event.
2. It sets all the others again, also those that the phone should already have. Android can drop alarms without telling the app.

| Question                              | Answer                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Why are there no duplicates?          | The ID of a reminder is its date and time. Setting it again replaces it                                                                                                                                                                                                                                                 |
| Why one reminder for all events?      | Five events that wait should not make the phone ring five times. The text names them all                                                                                                                                                                                                                                |
| What about events at short notice?    | If no daily reminder comes between the last change of an event and its start, one extra reminder comes an hour after that change. If the event starts sooner than that, the extra reminder of an earlier change stays. A change of the reminder time counts too, or it could take away the last reminder without a word |
| How many are planned?                 | At most 100. Android allows 500 for an app, and every start plans again                                                                                                                                                                                                                                                 |
| Do they come on time?                 | The app may set exact alarms (`USE_EXACT_ALARM`, and `SCHEDULE_EXACT_ALARM` for Android 12). Without them, Android could delay a reminder by an hour                                                                                                                                                                    |
| Do they survive a restart?            | Yes, `expo-notifications` sets them again. They do not survive when somebody stops the app in the settings of the phone                                                                                                                                                                                                 |
| Does the app know that one was shown? | No, Android does not tell. The page **Reminders** lists the past ones as due, not as shown. `ReminderQuestion` asks the admin, until one was seen, and again when the last sighting is more than 14 days older than the latest reminder                                                                                 |

A tap on a reminder opens the confirmation centre and counts as "seen".

## WhatsApp

The app writes the text and opens WhatsApp through its documented link, `whatsapp://send?text=`. The admin chooses the group and taps send. If no WhatsApp is installed, Android's share menu opens instead. After any other error, the app only offers the share menu as a button: WhatsApp may already be open, and a second hand-over could post the message twice.

Android does not tell the app whether the message was sent. The app therefore keeps three separate facts, each with its own time: the message was **prepared**, it was **handed over** to WhatsApp or to the share menu, and the admin **marked it as sent**. No text in the app says "delivered".

An event can change after its message was shared. The app compares the message with the one for the event as it is now, and asks the admin to share it again. If a shared event is cancelled or goes back to pending, its page says that the group should know. The page of a confirmed event also says when its message has not been shared, or not marked as sent.

The hand-over is one function type, `HandOff` in `src/features/whatsapp/data/handOff.ts`. If WhatsApp ever offers an official way to post into an existing group, it can take that place.

## Backup

**Saving** writes one JSON file into the cache of the app and hands it to the app that the admin chooses, such as Google Drive. Android does not say what became of the file, so the app asks. Only a "yes" counts as a backup.

**Restoring** checks every part of the file first. A damaged or foreign file changes nothing. Then the content of the file takes the place of everything in the app, in one step. What was there before stays in memory until the app is closed, so a wrong file can be undone, also several times in a row.

**Android's own backup** is switched on (`allowBackup`). It is only an extra, because nobody can see when it last ran.

[DATA_MODEL.md](DATA_MODEL.md#the-backup-file) describes the file.

## When something goes wrong

| What                                    | What the admin sees                                                                                            |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| A change cannot be stored               | A message on the page. Nothing has changed, and the text that was typed is still there                         |
| The database cannot be opened           | A page with a button to try again                                                                              |
| The database file is broken             | A page that explains how to clear the storage and restore a backup, with a button to the settings of the phone |
| Notifications are switched off          | A notice with a button, on the dashboard, on the page **Reminders** and on every pending event                 |
| The phone does not accept the reminders | The same places, with a button to try again                                                                    |
| A page crashes                          | A page with a button to try again                                                                              |

Messages for people are written as an `AppError`. Any other error shows a general sentence, and its details go to the log.

## Configuration

- [app.config.ts](../app.config.ts) reads the application ID from the environment or from `.env`. A production build stops if it is missing. A cloud build also stops if the name of the environment is missing, because `.env` never leaves the PC. [.env.example](../.env.example) lists the variables.
- There are no secrets in the project, because there is no server. The signing key and its password stay outside, see [SETUP.md](SETUP.md#on-this-pc). Git ignores key files, `.env` and backup files.
- The app itself does not use the internet. Maps, WhatsApp and phone calls open in other apps. It asks for no access to files, contacts or the location.

## Testing

| What                                                          | Where                                                                                                            |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Business rules, state, components                             | Next to the code, as `*.test.ts`                                                                                 |
| The whole app with its real pages, from a tap to the database | `tests/`. The database is a real SQLite. Notifications, files and the date picker are stand-ins in `tests/stubs` |
| The settings of the Android project                           | `tests/app-config.test.ts`                                                                                       |
| Real reminders, WhatsApp, Google Drive                        | By hand on a phone, with the list in [SETUP.md](SETUP.md#5-check-it-once)                                        |

`npm run check` runs the types, ESLint, Prettier and all tests. The tests run with the clock of Berlin, wherever the PC is, because that place changes to summer time and back.

`npm audit` reports problems in packages that only build or test the app. Do not run `npm audit fix --force`: it installs versions that do not fit this version of Expo.

## Decisions that are costly to change later

| Decision           | Choice                                             | Why it is costly                                                                                                         |
| ------------------ | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Application ID     | The owner's                                        | With another ID, Android sees another app, and that one starts empty                                                     |
| Signing key        | Created for the first APK                          | Android installs an update only if it is signed with the same key                                                        |
| Format of the data | JSON documents, see [DATA_MODEL.md](DATA_MODEL.md) | Backups can be years old. A new version of the app must still read them                                                  |
| One phone          | No server                                          | A second user needs accounts, a server and access rules. The pages and the business rules could stay, the data layer not |
