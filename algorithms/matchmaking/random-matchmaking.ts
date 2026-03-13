/**
 * Random Matchmaking Algorithm
 *
 * PURPOSE:
 * Generate random matches without considering ratings or history.
 * Useful for casual events or when fairness is not a priority.
 *
 * INPUTS:
 * - players: Array of Player objects
 * - numCourts: Number of available courts
 * - matchType: 'singles' or 'doubles'
 *
 * OUTPUTS:
 * - courts: Randomly assigned court assignments
 * - benchPlayers: Randomly selected bench players
 *
 * HOW TO MODIFY:
 * - Change shuffle algorithm for different randomization
 * - Add weighted randomization based on preferences
 */

import {
  Player,
  CourtAssignment,
  Team,
  MatchmakingInput,
  MatchmakingOutput,
  MatchmakingAlgorithm,
} from './types';

/**
 * Fisher-Yates shuffle algorithm
 */
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Generate random matches
 */
function generateRandomMatches(input: MatchmakingInput): MatchmakingOutput {
  const startTime = performance.now();

  const presentPlayers = input.players.filter((p) => p.isPresent);
  const playersPerCourt = input.matchType === 'doubles' ? 4 : 2;

  // If not enough players
  if (presentPlayers.length < playersPerCourt) {
    return {
      courts: [],
      benchPlayers: presentPlayers,
      algorithmMetadata: {
        balanceScore: 0,
        diversityScore: 100,
        executionTimeMs: performance.now() - startTime,
      },
    };
  }

  // Shuffle players randomly
  const shuffled = shuffleArray(presentPlayers);

  // Determine courts to fill
  const courtsToFill = Math.min(
    input.numCourts,
    Math.floor(shuffled.length / playersPerCourt)
  );
  const playersNeeded = courtsToFill * playersPerCourt;

  const playing = shuffled.slice(0, playersNeeded);
  const benched = shuffled.slice(playersNeeded);

  const courts: CourtAssignment[] = [];

  for (let courtNum = 1; courtNum <= courtsToFill; courtNum++) {
    const startIdx = (courtNum - 1) * playersPerCourt;

    if (input.matchType === 'doubles') {
      const teamA: Team = {
        player1: playing[startIdx],
        player2: playing[startIdx + 1],
      };
      const teamB: Team = {
        player1: playing[startIdx + 2],
        player2: playing[startIdx + 3],
      };

      courts.push({
        courtNumber: courtNum,
        teamA,
        teamB,
        matchType: 'doubles',
      });
    } else {
      const teamA: Team = { player1: playing[startIdx] };
      const teamB: Team = { player1: playing[startIdx + 1] };

      courts.push({
        courtNumber: courtNum,
        teamA,
        teamB,
        matchType: 'singles',
      });
    }
  }

  return {
    courts,
    benchPlayers: benched,
    algorithmMetadata: {
      balanceScore: 50, // Random has average balance
      diversityScore: 100, // Maximum diversity due to randomness
      executionTimeMs: performance.now() - startTime,
    },
  };
}

export const randomMatchmakingAlgorithm: MatchmakingAlgorithm = {
  name: 'random',
  description: 'Generates random matches without considering ratings',
  generateMatches: generateRandomMatches,
};

export default randomMatchmakingAlgorithm;
