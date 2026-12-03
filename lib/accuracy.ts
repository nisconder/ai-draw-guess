export function calculateAccuracy(correctAnswers: number, missedAnswers: number): number {
  const roundsPlayed = correctAnswers + missedAnswers
  return roundsPlayed > 0 ? correctAnswers / roundsPlayed : 0
}
