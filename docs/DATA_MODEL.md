# Data model

This page is for developers. It describes what the app stores on the phone, and what a backup file contains.

## The database

The file `event-manager.db` holds one table:

| Column       | Meaning                                         |
| ------------ | ----------------------------------------------- |
| `collection` | `events`, `messages`, `settings` or `reminders` |
| `id`         | Unique within its collection                    |
| `data`       | The document, as JSON                           |

A new field needs no change to the table. The app never trusts a stored document: `readEvent`, `readLog`, `readSettings`, `readReminder` and `readCheck` check it and fill in what an older version did not have yet.

Two kinds of time are kept apart:

- **What the admin enters** is text and means the clock of the phone: `eventDate`, `startTime`, `endTime`, `reminderTime`. A trip to another time zone does not move an event.
- **When something happened** is a point in time in UTC, such as `2027-01-14T08:00:00.000Z`: every field that ends in `At`.

## `events/{id}`

| Field                        | Type                                               | Notes                                                                              |
| ---------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `id`                         | text                                               | Made by the app                                                                    |
| `name`, `clientName`         | text                                               | Required                                                                           |
| `category`                   | text                                               | From the list in the settings, which can change later, or empty                    |
| `contactNumber`              | text                                               | Digits, spaces and `( ) . -`, with a `+` only at the start                         |
| `eventDate`                  | `YYYY-MM-DD`                                       | Required. The day on which the event starts                                        |
| `startTime`, `endTime`       | `HH:mm`                                            | Required. An end time before the start time means that the event ends the next day |
| `venue`, `location`          | text                                               | `location` is an address or a map link                                             |
| `description`                | text                                               | Part of the WhatsApp message                                                       |
| `internalNotes`              | text                                               | Never part of the WhatsApp message                                                 |
| `status`                     | `pending_confirmation`, `confirmed` or `cancelled` |                                                                                    |
| `createdAt`, `updatedAt`     | time                                               |                                                                                    |
| `confirmedAt`, `cancelledAt` | time or `null`                                     |                                                                                    |

Status changes:

| From                                  | To                     | When                                                       |
| ------------------------------------- | ---------------------- | ---------------------------------------------------------- |
|                                       | `pending_confirmation` | The event is created                                       |
| `pending_confirmation`                | `confirmed`            | The admin confirms it                                      |
| `pending_confirmation` or `confirmed` | `cancelled`            | The admin cancels it                                       |
| `confirmed`                           | `pending_confirmation` | The admin takes the confirmation back, or changes the date |
| `cancelled`                           | `pending_confirmation` | The admin reopens it                                       |

"Passed without confirmation" is not a status. The app works it out: the event is pending, and its end is behind the current time.

## `messages/{event id}`

A list with one entry for each WhatsApp message that was prepared for the event. It is deleted together with the event.

| Field          | Type                                | Meaning                                                        |
| -------------- | ----------------------------------- | -------------------------------------------------------------- |
| `id`           | text                                |                                                                |
| `text`         | text                                | The message, word for word                                     |
| `preparedAt`   | time                                | The app wrote the message                                      |
| `channel`      | `whatsapp`, `share_sheet` or `null` | What it was handed to                                          |
| `handedOverAt` | time or `null`                      | When that happened. It does not prove that anything was posted |
| `markedSentAt` | time or `null`                      | The admin said that it was posted                              |

There is no field for "delivered", because WhatsApp does not report that to the app.

## `settings/app`

| Field                | Type           | At the first start                                                                    |
| -------------------- | -------------- | ------------------------------------------------------------------------------------- |
| `companyName`        | text           | empty                                                                                 |
| `whatsappGroupName`  | text           | empty. It only tells the admin which group to choose                                  |
| `reminderTime`       | `HH:mm`        | `09:00`                                                                               |
| `reminderLeadDays`   | 1 to 14        | 2                                                                                     |
| `remindersChangedAt` | time or `null` | `null`. When `reminderTime` was last changed                                          |
| `eventCategories`    | list of texts  | Wedding, Reception, Birthday, Corporate event, Conference, Exhibition, Concert, Other |

## `settings/backup`

`savedAt` is the time of the last backup that the admin confirmed as saved, or of the backup that was restored.

## `reminders/all` and `reminders/check`

`all` is a list of the planned reminders and of those that were due in the last 7 days: `date`, `time`, `title` and `body`. The latest past one always stays, because the app may still ask about it.

`check` holds what is known about this phone:

| Field       | Meaning                                                   |
| ----------- | --------------------------------------------------------- |
| `seenOn`    | The day of the last reminder that the admin saw, or empty |
| `missed`    | The ID of a reminder that did not appear, or empty        |
| `hasTested` | Whether a test reminder was sent                          |

## The backup file

```json
{
  "app": "event-manager",
  "version": 1,
  "savedAt": "2027-01-14T08:00:00.000Z",
  "documents": [{ "collection": "events", "id": "…", "data": {} }]
}
```

`documents` holds all of `events` and `messages`, and `settings/app`. Reminders stay out, because they belong to the phone and follow from the events. A stored document that the app itself cannot read stays out too, so that it never spoils the file. The file is not encrypted.

When the format changes:

- Give a new field a default in the function that reads it. Then old backups still work, and `version` stays the same.
- Raise `version` in `src/features/backup/domain/backup.ts` only when an older app could not read the file any more. The older app then says that it needs an update, instead of restoring half of it.
- **Never change `tests/backup-version-1.json`.** It stands for the backups that are already in somebody's Google Drive, and a test makes sure that the app can still read them. For a new version, add a second file.
