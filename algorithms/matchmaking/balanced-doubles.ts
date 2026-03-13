/**
 * Balanced Doubles Matchmaking Algorithm
 *
 * PURPOSE:
 * Generate fair doubles matches by balancing team ratings while
 * considering player history and bench priority.
 *
 * INPUTS:
 * - players: Array of Player objects with ratings
 * - numCourts: Number of available courts
 * - matchHistory: Previous matchups to avoid repetition
 *
 * OUTPUTS:
 * - courts: Array of court assignments with teams
 * - benchPlayers: Players not assigned to a court
 *
 * HOW TO MODIFY:
 * - Adjust WEIGHT_* constants to change algorithm behavior
 * - Modify scorePairing() for different pairing logic
 * - Change selectBenchPlayers() for different bench selection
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
const WEIGHT_RATING_BALANCE = 1.0; // Weight for team rating balance
const WEIGHT_TEAMMATE_REPEAT = 0.3; // Penalty for repeat teammates
const WEIGHT_OPPONENT_REPEAT = 0.2; // Penalty for repeat opponents
const WEIGHT_BENCH_PRIORITY = 0.5; // Bonus for previously benched players
const MAX_ACCEPTABLE_RATING_DIFF = 200; // Max rating diff between teams

/**
 * Calculate the combined rating of a team
 */
function getTeamRating(team: Team): number {
  if (team.player2) {
    return (team.player1.rating + team.player2.rating) / 2;
  }
  return team.player1.rating;
}

/**
 * Check how many times two players have been teammates
 */
function getTeammateCount(
  player1Id: string,
  player2Id: string,
  history: MatchHistory[]
): number {
  const record = history.find(
    (h) =>
      (h.playerId1 === player1Id && h.playerId2 === player2Id) ||
      (h.playerId1 === player2Id && h.playerId2 === player1Id)
  );
  return record?.asTeammates || 0;
}

/**
 * Check how many times two players have been opponents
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
 * Score a potential team pairing (lower is better)
 */
function scoreTeamPairing(
  player1: Player,
  player2: Player,
  history: MatchHistory[]
): number {
  const ratingDiff = Math.abs(player1.rating - player2.rating);
  const teammateRepeat = getTeammateCount(player1.id, player2.id, history);
  const benchBonus = -(player1.benchCount + player2.benchCount);

  return (
    ratingDiff * WEIGHT_RATING_BALANCE +
    teammateRepeat * 100 * WEIGHT_TEAMMATE_REPEAT +
    benchBonus * 50 * WEIGHT_BENCH_PRIORITY
  );
}

/**
 * Score a match between two teams (lower is better)
 */
function scoreMatch(
  teamA: Team,
  teamB: Team,
  history: MatchHistory[]
): number {
  const ratingDiff = Math.abs(getTeamRating(teamA) - getTeamRating(teamB));

  // Penalize if rating difference is too high
  const balancePenalty =
    ratingDiff > MAX_ACCEPTABLE_RATING_DIFF
      ? (ratingDiff - MAX_ACCEPTABLE_RATING_DIFF) * 2
      : 0;

  // Check for repeat opponents
  let opponentRepeat = 0;
  const teamAPlayers = [teamA.player1, teamA.player2].filter(Boolean);
  const teamBPlayers = [teamB.player1, teamB.player2].filter(Boolean);

  for (const playerA of teamAPlayers) {
    for (const playerB of teamBPlayers) {
      opponentRepeat += getOpponentCount(playerA!.id, playerB!.id, history);
    }
  }

  return (
    ratingDiff * WEIGHT_RATING_BALANCE +
    balancePenalty +
    opponentRepeat * 100 * WEIGHT_OPPONENT_REPEAT
  );
}

/**
 * Generate all possible team pairings from available players
 */
function generateAllTeams(
  players: Player[],
  history: MatchHistory[]
): { team: Team; score: number }[] {
  const teams: { team: Team; score: number }[] = [];

  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const team: Team = {
        player1: players[i],
        player2: players[j],
      };
      const score = scoreTeamPairing(players[i], players[j], history);
      teams.push({ team, score });
    }
  }

  // Sort by score (lower is better)
  return teams.sort((a, b) => a.score - b.score);
}

/**
 * Select which players should be benched this round
 * Prioritize benching players who have been benched less
 */
function selectBenchPlayers(
  players: Player[],
  playersNeeded: number
): { playing: Player[]; benched: Player[] } {
  // Sort by bench count (ascending) then by rating (descending)
  // This ensures players benched less get priority, with tiebreaker on rating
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
 * Main algorithm: Generate balanced doubles matches
 */
function generateBalancedDoubles(input: MatchmakingInput): MatchmakingOutput {
  const startTime = performance.now();

  const presentPlayers = input.players.filter((p) => p.isPresent);
  const playersPerCourt = 4; // Doubles: 4 players per court
  const maxPlayersNeeded = input.numCourts * playersPerCourt;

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

  // Select which players will play and which will be benched
  const { playing, benched } = selectBenchPlayers(presentPlayers, playersNeeded);

  // Generate all possible teams and rank them
  const allTeams = generateAllTeams(playing, input.matchHistory);

  // Greedy assignment: assign best teams to courts
  const courts: CourtAssignment[] = [];
  const usedPlayers = new Set<string>();
  const availableTeams = [...allTeams];

  for (let courtNum = 1; courtNum <= courtsToFill; courtNum++) {
    // Find best team A that uses unused players
    let teamAIndex = availableTeams.findIndex(
      (t) =>
        !usedPlayers.has(t.team.player1.id) &&
        !usedPlayers.has(t.team.player2!.id)
    );

    if (teamAIndex === -1) break;

    const teamA = availableTeams[teamAIndex].team;
    usedPlayers.add(teamA.player1.id);
    usedPlayers.add(teamA.player2!.id);

    // Find best team B that uses remaining unused players
    let bestTeamB: Team | null = null;
    let bestMatchScore = Infinity;

    for (const { team } of availableTeams) {
      if (
        !usedPlayers.has(team.player1.id) &&
        !usedPlayers.has(team.player2!.id)
      ) {
        const matchScore = scoreMatch(teamA, team, input.matchHistory);
        if (matchScore < bestMatchScore) {
          bestMatchScore = matchScore;
          bestTeamB = team;
        }
      }
    }

    if (!bestTeamB) break;

    usedPlayers.add(bestTeamB.player1.id);
    usedPlayers.add(bestTeamB.player2!.id);

    courts.push({
      courtNumber: courtNum,
      teamA,
      teamB: bestTeamB,
      matchType: 'doubles',
    });
  }

  // Calculate algorithm quality metrics
  let totalRatingDiff = 0;
  for (const court of courts) {
    totalRatingDiff += Math.abs(
      getTeamRating(court.teamA) - getTeamRating(court.teamB)
    );
  }
  const balanceScore =
    courts.length > 0
      ? Math.max(0, 100 - totalRatingDiff / courts.length)
      : 0;

  const executionTimeMs = performance.now() - startTime;

  return {
    courts,
    benchPlayers: benched,
    algorithmMetadata: {
      balanceScore,
      diversityScore: 100, // TODO: Calculate based on matchup variety
      executionTimeMs,
    },
  };
}

/**
 * Exported algorithm implementation
 */
export const balancedDoublesAlgorithm: MatchmakingAlgorithm = {
  name: 'balanced-doubles',
  description:
    'Generates balanced doubles matches by optimizing team ratings and avoiding repeat matchups',
  generateMatches: generateBalancedDoubles,
};

export default balancedDoublesAlgorithm;
