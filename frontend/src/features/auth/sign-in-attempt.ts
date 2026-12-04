let latestAttempt = 0

export function startSignInAttempt(): number {
  latestAttempt += 1
  return latestAttempt
}

export function invalidateSignInAttempts(): void {
  latestAttempt += 1
}

export function isLatestSignInAttempt(attempt: number): boolean {
  return attempt === latestAttempt
}
