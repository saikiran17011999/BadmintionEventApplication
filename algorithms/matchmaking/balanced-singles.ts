/**
 * Balanced Singles Matchmaking Algorithm
 *
 * PURPOSE:
 * Generate fair singles matches by pairing players with similar ratings
 * while avoiding repeat matchups.
 *
 * INPUTS:
 * - players: Array of Player objects with ratings
 * - numCourts: Number of available courts
 * - matchHistory: Previous matchups to avoid repetition
 *
 * OUTPUTS:
 * - courts: Array of court assignments
 * - benchPlayers: Players not assigned to a court
 *
 * HOW TO MODIFY:
 * - Adjust WEIGHT_* constants for different matching priorities
 * - Modify scoreMatchup() for custom pairing logic
 */

import {
  Player,
  MatchHistory,
  CourtAssignment,
  Team,
  MatchmakingInput,
  MatchmakingOutput,
  MatchmakingAlgorithm,
} from './types';

// Algorithm tuning constants
const WEIGHT_RATING_SIMILARITY = 1.0;
const WEIGHT_OPPONENT_REPEAT = 0.4;
const WEIGHT_BENCH_PRIORITY = 0.6;
const MAX_RATING_DIFF_PENALTY = 150;

/**
 * Get opponent count from history
 */
function getOpponentCount(
  player1Id: string,
  player2Id: string,
  history: MatchHistory[]
): number {
  const record = history.find(
    (h) =>
      (h.playerId1 === player1Id && h.playerId2 === player2Id) ||
      (h.playerId1 === player2Id && h.playerId2 === player1Id)
  );
  return record?.asOpponents || 0;
}

/**
 * Score a potential matchup (lower is better)
 */
function scoreMatchup(
  player1: Player,
  player2: Player,
  history: MatchHistory[]
): number {
  const ratingDiff = Math.abs(player1.rating - player2.rating);
  const opponentRepeat = getOpponentCount(player1.id, player2.id, history);
  const benchBonus = -(player1.benchCount + player2.benchCount);

  // Apply extra penalty for very large rating differences
  const ratingPenalty =
    ratingDiff > MAX_RATING_DIFF_PENALTY
      ? (ratingDiff - MAX_RATING_DIFF_PENALTY) * 2
      : 0;

  return (
    ratingDiff * WEIGHT_RATING_SIMILARITY +
    ratingPenalty +
    opponentRepeat * 100 * WEIGHT_OPPONENT_REPEAT +
    benchBonus * 50 * WEIGHT_BENCH_PRIORITY
  );
}

/**
 * Generate all possible matchups between players
 */
function generateAllMatchups(
  players: Player[],
  history: MatchHistory[]
): { player1: Player; player2: Player; score: number }[] {
  const matchups: { player1: Player; player2: Player; score: number }[] = [];

  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const score = scoreMatchup(players[i], players[j], history);
      matchups.push({ player1: players[i], player2: players[j], score });
    }
  }

  return matchups.sort((a, b) => a.score - b.score);
}

/**
 * Select bench players (players with lowest bench count get priority to play)
 */
function selectBenchPlayers(
  players: Player[],
  playersNeeded: number
): { playing: Player[]; benched: Player[] } {
  const sorted = [...players].sort((a, b) => {
    if (a.benchCount !== b.benchCount) {
      return a.benchCount - b.benchCount;
    }
    return b.rating - a.rating;
  });

  return {
    playing: sorted.slice(0, playersNeeded),
    benched: sorted.slice(playersNeeded),
  };
}

/**
 * Main algorithm: Generate balanced singles matches
 */
function generateBalancedSingles(input: MatchmakingInput): MatchmakingOutput {
  const startTime = performance.now();

  const presentPlayers = input.players.filter((p) => p.isPresent);
  const playersPerCourt = 2; // Singles: 2 players per court

  // If not enough players for even one match
  if (presentPlayers.length < playersPerCourt) {
    return {
      courts: [],
      benchPlayers: presentPlayers,
      algorithmMetadata: {
        balanceScore: 0,
        diversityScore: 0,
        executionTimeMs: performance.now() - startTime,
      },
    };
  }

  // Determine how many courts we can fill
  const courtsToFill = Math.min(
    input.numCourts,
    Math.floor(presentPlayers.length / playersPerCourt)
  );
  const playersNeeded = courtsToFill * playersPerCourt;

  // Select which players will play
  const { playing, benched } = selectBenchPlayers(presentPlayers, playersNeeded);

  // Generate all possible matchups
  const allMatchups = generateAllMatchups(playing, input.matchHistory);

  // Greedy assignment
  const courts: CourtAssignment[] = [];
  const usedPlayers = new Set<string>();

  for (let courtNum = 1; courtNum <= courtsToFill; courtNum++) {
    // Find best matchup with unused players
    const matchup = allMatchups.find(
      (m) => !usedPlayers.has(m.player1.id) && !usedPlayers.has(m.player2.id)
    );

    if (!matchup) break;

    usedPlayers.add(matchup.player1.id);
    usedPlayers.add(matchup.player2.id);

    const teamA: Team = { player1: matchup.player1 };
    const teamB: Team = { player1: matchup.player2 };

    courts.push({
      courtNumber: courtNum,
      teamA,
      teamB,
      matchType: 'singles',
    });
  }

  // Calculate quality metrics
  let totalRatingDiff = 0;
  for (const court of courts) {
    totalRatingDiff += Math.abs(
      court.teamA.player1.rating - court.teamB.player1.rating
    );
  }
  const balanceScore =
    courts.length > 0
      ? Math.max(0, 100 - totalRatingDiff / courts.length / 2)
      : 0;

  return {
    courts,
    benchPlayers: benched,
    algorithmMetadata: {
      balanceScore,
      diversityScore: 100,
      executionTimeMs: performance.now() - startTime,
    },
  };
}

export const balancedSinglesAlgorithm: MatchmakingAlgorithm = {
  name: 'balanced-singles',
  description:
    'Generates balanced singles matches by pairing players with similar ratings',
  generateMatches: generateBalancedSingles,
};

export default balancedSinglesAlgorithm;
