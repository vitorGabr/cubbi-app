export function passwordStrength(password: string): number {
  if (password.length === 0) {
    return 0;
  }
  let score = 0;
  if (password.length >= 8) {
    score += 1;
  }
  if (/[a-zA-Z]/.test(password) && /\d/.test(password)) {
    score += 1;
  }
  if (/[^a-zA-Z0-9]/.test(password)) {
    score += 1;
  }
  if (password.length >= 12) {
    score += 1;
  }
  return Math.max(1, score);
}
