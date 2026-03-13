/**
 * Ranking Algorithm Types
 *
 * Interfaces for player ranking/rating systems.
 * Any ranking algorithm must implement the RankingAlgorithm interface.
 */

export interface PlayerRating {
  playerId: string;
  rating: number;
  gamesPlayed: number;
  uncertainty?: number; // For algorithms that track confidence
}

export interface MatchResult {
  winnerId: string;
  loserId: string;
  winnerScore: number;
  loserScore: number;
  matchType: 'singles' | 'doubles';
  teamIds?: {
    winnerTeammate?: string;
    loserTeammate?: string;
  };
}

export interface RatingUpdate {
  playerId: string;
  oldRating: number;
  newRating: number;
  ratingChange: number;
}

export interface RankingInput {
  matchResult: MatchResult;
  playerRatings: Map<string, PlayerRating>;
}

export interface RankingOutput {
  updates: RatingUpdate[];
  metadata?: {
    expectedOutcome?: number;
    surpriseFactor?: number;
  };
}

export interface RankingAlgorithm {
  name: string;
  description: string;
  defaultRating: number;
  calculateNewRatings(input: RankingInput): RankingOutput;
}

export interface RankingConfig {
  kFactor?: number; // How much ratings change per game
  minRating?: number;
  maxRating?: number;
}
