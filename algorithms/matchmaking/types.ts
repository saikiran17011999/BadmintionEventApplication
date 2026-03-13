/**
 * Matchmaking Algorithm Types
 *
 * These interfaces define the contract between the matchmaking system
 * and the algorithm implementations. Any new algorithm must implement
 * the MatchmakingAlgorithm interface.
 */

export interface Player {
  id: string;
  name: string;
  rating: number;
  matchesPlayed: number;
  benchCount: number; // How many times benched this event
  isPresent: boolean;
}

export interface MatchHistory {
  playerId1: string;
  playerId2: string;
  asTeammates: number; // Times played together
  asOpponents: number; // Times played against
}

export interface Team {
  player1: Player;
  player2?: Player; // Optional for singles
}

export interface CourtAssignment {
  courtNumber: number;
  teamA: Team;
  teamB: Team;
  matchType: 'singles' | 'doubles';
}

export interface MatchmakingInput {
  players: Player[];
  numCourts: number;
  matchType: 'singles' | 'doubles';
  matchHistory: MatchHistory[];
  roundNumber: number;
}

export interface MatchmakingOutput {
  courts: CourtAssignment[];
  benchPlayers: Player[];
  algorithmMetadata?: {
    balanceScore: number;
    diversityScore: number;
    executionTimeMs: number;
  };
}

/**
 * Interface that all matchmaking algorithms must implement
 */
export interface MatchmakingAlgorithm {
  name: string;
  description: string;
  generateMatches(input: MatchmakingInput): MatchmakingOutput;
}

/**
 * Configuration options for algorithms
 */
export interface AlgorithmConfig {
  maxRatingDifference?: number; // Max rating diff allowed in a team
  prioritizeBenchPlayers?: boolean;
  avoidRepeatMatchups?: boolean;
  balanceTeamRatings?: boolean;
}
