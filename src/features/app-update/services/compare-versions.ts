const VERSION_PATTERN = /^\d+(\.\d+)*$/;

function parseVersion(version: string): number[] | null {
  const trimmed = version.trim();

  if (!VERSION_PATTERN.test(trimmed)) {
    return null;
  }

  return trimmed.split('.').map(Number);
}

export function isNewerVersion(candidate: string, current: string): boolean {
  const candidateParts = parseVersion(candidate);
  const currentParts = parseVersion(current);

  if (!candidateParts || !currentParts) {
    return false;
  }

  const length = Math.max(candidateParts.length, currentParts.length);

  for (let index = 0; index < length; index += 1) {
    const left = candidateParts[index] ?? 0;
    const right = currentParts[index] ?? 0;

    if (left !== right) {
      return left > right;
    }
  }

  return false;
}
