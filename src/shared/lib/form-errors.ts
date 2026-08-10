export function firstFormError(errors: unknown[]): string | undefined {
  for (const error of errors) {
    if (typeof error === 'string') {
      return error;
    }

    if (isRecord(error) && typeof error.message === 'string') {
      return error.message;
    }
  }

  return undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
