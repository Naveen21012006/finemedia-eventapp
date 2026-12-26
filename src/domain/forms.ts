/** A message for each field that needs attention. */
export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export const tooLong = (limit: number) => `Use ${limit} characters or fewer.`;

export function checkText<T>(errors: FieldErrors<T>, values: T, field: keyof T, limit: number, required?: string) {
  const value = String(values[field]).trim();
  if (required && !value) errors[field] = required;
  else if (value.length > limit) errors[field] = tooLong(limit);
}

export function hasErrors<T>(errors: FieldErrors<T>): boolean {
  return Object.keys(errors).length > 0;
}
