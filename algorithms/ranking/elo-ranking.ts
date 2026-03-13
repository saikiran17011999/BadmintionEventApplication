/**
 * ELO Rating Algorithm
 *
 * PURPOSE:
 * Calculate player ratings using the ELO system, adapted for badminton.
 * Similar to chess ELO but tuned for racquet sports.
 *
 * INPUTS:
 * - matchResult: Winner, loser, and scores
 * - playerRatings: Current ratings for all players involved
 *
 * OUTPUTS:
 * - updates: New ratings for each player
 *
 * HOW TO MODIFY:
 * - Adjust K_FACTOR for more/less volatile ratings
 * - Modify getKFactor() for dynamic K based on games played
 * - Change calculateExpected() for different probability curves
 */

import {
  PlayerRating,
  RankingInput,
  RankingOutput,
  RatingUpdate,
  RankingAlgorithm,
} from './types';

// ELO constants
const DEFAULT_RATING = 1500;
const BASE_K_FACTOR = 32; // Standard chess K-factor
const PROVISIONAL_K_FACTOR = 48; // Higher for new players
const EXPERIENCED_K_FACTOR = 24; // Lower for established players
const PROVISIONAL_GAMES = 20; // Games before player is "established"
const EXPERIENCED_GAMES = 100;

/**
 * Get K-factor based on player experience
 * New players have higher K (ratings change faster)
 * Experienced players have lower K (ratings more stable)
 */
function getKFactor(gamesPlayed: number): number {
  if (gamesPlayed < PROVISIONAL_GAMES) {
    return PROVISIONAL_K_FACTOR;
  }
  if (gamesPlayed > EXPERIENCED_GAMES) {
    return EXPERIENCED_K_FACTOR;
  }
  return BASE_K_FACTOR;
}

/**
 * Calculate expected score (probability of winning)
 * Based on rating difference
 */
function calculateExpected(playerRating: number, opponentRating: number): number {
  return 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
}

/**
 * Calculate score modifier based on point difference
 * Bigger wins = slightly more rating gain
 */
function getScoreModifier(winnerScore: number, loserScore: number): number {
  const pointDiff = winnerScore - loserScore;
  const maxPoints = Math.max(winnerScore, 21); // Standard badminton game

  // Scale from 1.0 (close game) to 1.3 (dominant win)
  const modifier = 1 + (pointDiff / maxPoints) * 0.3;
  return Math.min(modifier, 1.3);
}

/**
 * Calculate new ELO rating after a match
 */
function calculateEloChange(
  playerRating: number,
  opponentRating: number,
  won: boolean,
  gamesPlayed: number,
  scoreModifier: number
): number {
  const expected = calculateExpected(playerRating, opponentRating);
  const actual = won ? 1 : 0;
  const k = getKFactor(gamesPlayed);

  return k * scoreModifier * (actual - expected);
}

/**
 * Main algorithm: Calculate new ratings after a singles match
 */
function calculateSinglesRatings(input: RankingInput): RankingOutput {
  const { matchResult, playerRatings } = input;

  const winnerData = playerRatings.get(matchResult.winnerId) || {
    playerId: matchResult.winnerId,
    rating: DEFAULT_RATING,
    gamesPlayed: 0,
  };

  const loserData = playerRatings.get(matchResult.loserId) || {
    playerId: matchResult.loserId,
    rating: DEFAULT_RATING,
    gamesPlayed: 0,
  };

  const scoreModifier = getScoreModifier(
    matchResult.winnerScore,
    matchResult.loserScore
  );

  const winnerChange = calculateEloChange(
    winnerData.rating,
    loserData.rating,
    true,
    winnerData.gamesPlayed,
    scoreModifier
  );

  const loserChange = calculateEloChange(
    loserData.rating,
    winnerData.rating,
    false,
    loserData.gamesPlayed,
    scoreModifier
  );

  const expectedOutcome = calculateExpected(winnerData.rating, loserData.rating);

  return {
    updates: [
      {
        playerId: matchResult.winnerId,
        oldRating: winnerData.rating,
        newRating: Math.round(winnerData.rating + winnerChange),
        ratingChange: Math.round(winnerChange),
      },
      {
        playerId: matchResult.loserId,
        oldRating: loserData.rating,
        newRating: Math.round(loserData.rating + loserChange),
        ratingChange: Math.round(loserChange),
      },
    ],
    metadata: {
      expectedOutcome,
      surpriseFactor: expectedOutcome < 0.5 ? 1 - expectedOutcome : expectedOutcome,
    },
  };
}

/**
 * Calculate average team rating for doubles
 */
function getTeamRating(
  player1Rating: number,
  player2Rating: number
): number {
  return (player1Rating + player2Rating) / 2;
}

/**
 * Main algorithm: Calculate new ratings after a doubles match
 */
function calculateDoublesRatings(input: RankingInput): RankingOutput {
  const { matchResult, playerRatings } = input;

  // Get all player data
  const winnerId = matchResult.winnerId;
  const loserId = matchResult.loserId;
  const winnerTeammateId = matchResult.teamIds?.winnerTeammate;
  const loserTeammateId = matchResult.teamIds?.loserTeammate;

  const getPlayerData = (id: string): PlayerRating =>
    playerRatings.get(id) || {
      playerId: id,
      rating: DEFAULT_RATING,
      gamesPlayed: 0,
    };

  const winner1 = getPlayerData(winnerId);
  const winner2 = winnerTeammateId ? getPlayerData(winnerTeammateId) : null;
  const loser1 = getPlayerData(loserId);
  const loser2 = loserTeammateId ? getPlayerData(loserTeammateId) : null;

  // Calculate team ratings
  const winningTeamRating = winner2
    ? getTeamRating(winner1.rating, winner2.rating)
    : winner1.rating;
  const losingTeamRating = loser2
    ? getTeamRating(loser1.rating, loser2.rating)
    : loser1.rating;

  const scoreModifier = getScoreModifier(
    matchResult.winnerScore,
    matchResult.loserScore
  );

  const updates: RatingUpdate[] = [];

  // Calculate rating changes for winners
  const winnerChange = calculateEloChange(
    winningTeamRating,
    losingTeamRating,
    true,
    winner1.gamesPlayed,
    scoreModifier
  );

  updates.push({
    playerId: winnerId,
    oldRating: winner1.rating,
    newRating: Math.round(winner1.rating + winnerChange),
    ratingChange: Math.round(winnerChange),
  });

  if (winner2 && winnerTeammateId) {
    updates.push({
      playerId: winnerTeammateId,
      oldRating: winner2.rating,
      newRating: Math.round(winner2.rating + winnerChange),
      ratingChange: Math.round(winnerChange),
    });
  }

  // Calculate rating changes for losers
  const loserChange = calculateEloChange(
    losingTeamRating,
    winningTeamRating,
    false,
    loser1.gamesPlayed,
    scoreModifier
  );

  updates.push({
    playerId: loserId,
    oldRating: loser1.rating,
    newRating: Math.round(loser1.rating + loserChange),
    ratingChange: Math.round(loserChange),
  });

  if (loser2 && loserTeammateId) {
    updates.push({
      playerId: loserTeammateId,
      oldRating: loser2.rating,
      newRating: Math.round(loser2.rating + loserChange),
      ratingChange: Math.round(loserChange),
    });
  }

  return {
    updates,
    metadata: {
      expectedOutcome: calculateExpected(winningTeamRating, losingTeamRating),
    },
  };
}

/**
 * Main entry point - routes to singles or doubles calculation
 */
function calculateNewRatings(input: RankingInput): RankingOutput {
  if (input.matchResult.matchType === 'doubles') {
    return calculateDoublesRatings(input);
  }
  return calculateSinglesRatings(input);
}

export const eloRankingAlgorithm: RankingAlgorithm = {
  name: 'elo',
  description: 'ELO rating system adapted for badminton with experience-based K-factor',
  defaultRating: DEFAULT_RATING,
  calculateNewRatings,
};

export default eloRankingAlgorithm;
