const DEFAULT_K_FACTOR = 32;

export interface EloPlayerResult {
  before: number;
  after: number;
  delta: number;
}

export interface EloCalculationResult {
  playerA: EloPlayerResult;
  playerB: EloPlayerResult;
}

/**
 * Computes expected score for player A against player B.
 */
export function expectedScore(ratingA: number, ratingB: number): number {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}

/**
 * Calculates updated Elo ratings and integer deltas for two players.
 * outcomeA: 1 (A wins), 0 (A loses), 0.5 (draw)
 */
export function calculateEloRatings(
  ratingA: number,
  ratingB: number,
  outcomeA: number,
  kFactor = DEFAULT_K_FACTOR
): EloCalculationResult {
  const expA = expectedScore(ratingA, ratingB);
  const expB = 1 - expA;
  const outcomeB = 1 - outcomeA;

  const deltaA = Math.round(kFactor * (outcomeA - expA));
  const deltaB = Math.round(kFactor * (outcomeB - expB));

  return {
    playerA: {
      before: ratingA,
      after: Math.max(100, ratingA + deltaA),
      delta: deltaA,
    },
    playerB: {
      before: ratingB,
      after: Math.max(100, ratingB + deltaB),
      delta: deltaB,
    },
  };
}
