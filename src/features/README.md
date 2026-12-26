# Features

| Folder          | Owns                                                                                    |
| --------------- | --------------------------------------------------------------------------------------- |
| `start`         | Reads everything from the database when the app starts, and after a backup was restored |
| `dashboard`     | Event counts, the next events, what waits for the admin, the first page of an empty app |
| `calendar`      | Month, week and day                                                                     |
| `events`        | List, search, form, details, status changes                                             |
| `confirmations` | The events that need an answer                                                          |
| `reminders`     | The plan, the alarms of the phone, past reminders, the check whether they appear        |
| `whatsapp`      | The message, the hand-over to WhatsApp, the records of both                             |
| `backup`        | Saving and restoring the backup file                                                    |
| `settings`      | Company name, WhatsApp group, reminder time, categories                                 |

Each feature uses the same folders, as far as it needs them:

| Folder                    | Layer                                               | May import                                                                    |
| ------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------- |
| `screens/`, `components/` | Presentation                                        | `state`, `domain`, `components` of other features, `@/ui`, the clock          |
| `state/`                  | State                                               | `domain`, `data`, `state` of other features, `@/services` except the database |
| `domain/`                 | Business logic, without React and without the phone | `@/domain`, `domain` of other features                                        |
| `data/`                   | Storage and functions of the phone                  | `domain`, `@/services`                                                        |

ESLint rejects the imports that would break these layers. [ARCHITECTURE.md](../../docs/ARCHITECTURE.md) explains the reasons.
