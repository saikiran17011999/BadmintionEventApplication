/**
 * Simple Rating Algorithm
 *
 * PURPOSE:
 * A straightforward win/loss based rating system.
 * Good for casual play where complex ELO isn't needed.
 *
 * INPUTS:
 * - matchResult: Winner, loser, and scores
 * - playerRatings: Current ratings
 *
 * OUTPUTS:
 * - updates: New ratings
 *
 * HOW TO MODIFY:
 * - Adjust WIN_POINTS and LOSS_POINTS for different progressions
 * - Add bonus point rules in calculateBonus()
 */

import {
  PlayerRating,
  RankingInput,
  RankingOutput,
  RatingUpdate,
  RankingAlgorithm,
} from './types';

// Rating constants
const DEFAULT_RATING = 1000;
const WIN_POINTS = 25;
const LOSS_POINTS = 10;
const BONUS_THRESHOLD = 5; // Point difference for bonus
const BONUS_POINTS = 5;
const MIN_RATING = 100;

/**
 * Calculate bonus points for dominant wins
 */
function calculateBonus(winnerScore: number, loserScore: number): number {
  const pointDiff = winnerScore - loserScore;
  if (pointDiff >= BONUS_THRESHOLD) {
    return BONUS_POINTS;
  }
  return 0;
}

/**
 * Calculate upset bonus (beating higher-rated player)
 */
function calculateUpsetBonus(
  winnerRating: number,
  loserRating: number
): number {
  const ratingDiff = loserRating - winnerRating;
  if (ratingDiff > 100) {
    return Math.floor(ratingDiff / 50) * 5; // +5 for every 50 rating points underdog
  }
  return 0;
}

/**
 * Main algorithm: Calculate new ratings
 */
function calculateNewRatings(input: RankingInput): RankingOutput {
  const { matchResult, playerRatings } = input;

  const getPlayerData = (id: string): PlayerRating =>
    playerRatings.get(id) || {
      playerId: id,
      rating: DEFAULT_RATING,
      gamesPlayed: 0,
    };

  const updates: RatingUpdate[] = [];

  // Handle based on match type
  const winnerIds = [matchResult.winnerId];
  const loserIds = [matchResult.loserId];

  if (matchResult.matchType === 'doubles') {
    if (matchResult.teamIds?.winnerTeammate) {
      winnerIds.push(matchResult.teamIds.winnerTeammate);
    }
    if (matchResult.teamIds?.loserTeammate) {
      loserIds.push(matchResult.teamIds.loserTeammate);
    }
  }

  // Calculate average ratings for teams
  const winnerRatings = winnerIds.map((id) => getPlayerData(id).rating);
  const loserRatings = loserIds.map((id) => getPlayerData(id).rating);
  const avgWinnerRating =
    winnerRatings.reduce((a, b) => a + b, 0) / winnerRatings.length;
  const avgLoserRating =
    loserRatings.reduce((a, b) => a + b, 0) / loserRatings.length;

  const bonus = calculateBonus(matchResult.winnerScore, matchResult.loserScore);
  const upsetBonus = calculateUpsetBonus(avgWinnerRating, avgLoserRating);

  // Update winner ratings
  for (const winnerId of winnerIds) {
    const winner = getPlayerData(winnerId);
    const change = WIN_POINTS + bonus + upsetBonus;
    updates.push({
      playerId: winnerId,
      oldRating: winner.rating,
      newRating: winner.rating + change,
      ratingChange: change,
    });
  }

  // Update loser ratings
  for (const loserId of loserIds) {
    const loser = getPlayerData(loserId);
    const change = -LOSS_POINTS;
    const newRating = Math.max(MIN_RATING, loser.rating + change);
    updates.push({
      playerId: loserId,
      oldRating: loser.rating,
      newRating,
      ratingChange: newRating - loser.rating,
    });
  }

  return {
    updates,
    metadata: {
      expectedOutcome: avgWinnerRating > avgLoserRating ? 0.6 : 0.4,
    },
  };
}

export const simpleRatingAlgorithm: RankingAlgorithm = {
  name: 'simple',
  description: 'Simple win/loss based rating with bonus points for dominant wins',
  defaultRating: DEFAULT_RATING,
  calculateNewRatings,
};

export default simpleRatingAlgorithm;
