/** An error whose message is written for the person using the app. */
export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AppError';
  }
}

export function messageOf(error: unknown): string {
  return error instanceof AppError ? error.message : 'Something went wrong. Please try again.';
}

/** Whether the file itself is broken, so that trying again cannot help. These are the words of SQLite. */
export const isDamaged = (error: unknown) => error instanceof Error && /not a database|malformed/.test(error.message);
