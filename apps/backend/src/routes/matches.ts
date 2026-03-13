/**
 * Match Routes
 *
 * Handles match score submission and updates.
 * Integrates with ranking algorithms for rating updates.
 */

import { Router, Response } from 'express';
import { z } from 'zod';
import { supabase } from '../config/supabase.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';

// Import ranking algorithms
import {
  calculateRatings,
  PlayerRating,
  MatchResult,
  RankingInput,
} from '../../../../algorithms/ranking/index.js';

const router = Router();

const submitScoreSchema = z.object({
  teamAScore: z.number().min(0).max(30),
  teamBScore: z.number().min(0).max(30),
});

/**
 * GET /api/matches/:matchId
 * Get match details
 */
router.get(
  '/:matchId',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { matchId } = req.params;

    const { data: match, error } = await supabase
      .from('matches')
      .select(`
        *,
        round:rounds(round_number, event_id),
        team_a_player1:profiles!matches_team_a_player1_id_fkey(id, full_name, avatar_url),
        team_a_player2:profiles!matches_team_a_player2_id_fkey(id, full_name, avatar_url),
        team_b_player1:profiles!matches_team_b_player1_id_fkey(id, full_name, avatar_url),
        team_b_player2:profiles!matches_team_b_player2_id_fkey(id, full_name, avatar_url)
      `)
      .eq('id', matchId)
      .single();

    if (error || !match) {
      throw createError('Match not found', 404);
    }

    res.json({ match });
  })
);

/**
 * POST /api/matches/:matchId/score
 * Submit match score
 */
router.post(
  '/:matchId/score',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { matchId } = req.params;
    const { teamAScore, teamBScore } = submitScoreSchema.parse(req.body);

    // Get match details
    const { data: match } = await supabase
      .from('matches')
      .select(`
        *,
        round:rounds(event_id),
        event:events!matches_event_id_fkey(organiser_id)
      `)
      .eq('id', matchId)
      .single();

    if (!match) {
      throw createError('Match not found', 404);
    }

    // Verify organiser
    if (match.event?.organiser_id !== req.user!.id) {
      throw createError('Not authorized', 403);
    }

    // Determine winner
    const winnerTeam = teamAScore > teamBScore ? 'A' : 'B';

    // Update match
    const { data: updatedMatch, error } = await supabase
      .from('matches')
      .update({
        team_a_score: teamAScore,
        team_b_score: teamBScore,
        winner_team: winnerTeam,
        status: 'completed',
        completed_at: new Date().toISOString(),
      })
      .eq('id', matchId)
      .select()
      .single();

    if (error) {
      throw createError('Failed to update match', 500);
    }

    // Get player ratings for update
    const playerIds = [
      match.team_a_player1_id,
      match.team_a_player2_id,
      match.team_b_player1_id,
      match.team_b_player2_id,
    ].filter(Boolean);

    const { data: playerStats } = await supabase
      .from('player_statistics')
      .select('player_id, rating, matches_played')
      .in('player_id', playerIds);

    const playerRatings = new Map<string, PlayerRating>();
    playerStats?.forEach((ps) => {
      playerRatings.set(ps.player_id, {
        playerId: ps.player_id,
        rating: ps.rating,
        gamesPlayed: ps.matches_played,
      });
    });

    // Calculate rating updates
    const isDoubles = match.match_type === 'doubles';
    const matchResult: MatchResult = {
      winnerId: winnerTeam === 'A' ? match.team_a_player1_id : match.team_b_player1_id,
      loserId: winnerTeam === 'A' ? match.team_b_player1_id : match.team_a_player1_id,
      winnerScore: winnerTeam === 'A' ? teamAScore : teamBScore,
      loserScore: winnerTeam === 'A' ? teamBScore : teamAScore,
      matchType: match.match_type,
      teamIds: isDoubles
        ? {
            winnerTeammate:
              winnerTeam === 'A' ? match.team_a_player2_id : match.team_b_player2_id,
            loserTeammate:
              winnerTeam === 'A' ? match.team_b_player2_id : match.team_a_player2_id,
          }
        : undefined,
    };

    const rankingInput: RankingInput = {
      matchResult,
      playerRatings,
    };

    const ratingUpdates = calculateRatings('elo', rankingInput);

    // Apply rating updates
    for (const update of ratingUpdates.updates) {
      await supabase
        .from('player_statistics')
        .update({
          rating: update.newRating,
          matches_played: (playerRatings.get(update.playerId)?.gamesPlayed || 0) + 1,
        })
        .eq('player_id', update.playerId);
    }

    // Update event player statistics
    const eventId = match.event_id;

    // Update winners
    const winnerIds = [
      winnerTeam === 'A' ? match.team_a_player1_id : match.team_b_player1_id,
      winnerTeam === 'A' ? match.team_a_player2_id : match.team_b_player2_id,
    ].filter(Boolean);

    for (const playerId of winnerIds) {
      await supabase.rpc('update_event_player_stats', {
        p_event_id: eventId,
        p_player_id: playerId,
        p_won: true,
        p_points_scored: winnerTeam === 'A' ? teamAScore : teamBScore,
        p_points_conceded: winnerTeam === 'A' ? teamBScore : teamAScore,
      });
    }

    // Update losers
    const loserIds = [
      winnerTeam === 'B' ? match.team_a_player1_id : match.team_b_player1_id,
      winnerTeam === 'B' ? match.team_a_player2_id : match.team_b_player2_id,
    ].filter(Boolean);

    for (const playerId of loserIds) {
      await supabase.rpc('update_event_player_stats', {
        p_event_id: eventId,
        p_player_id: playerId,
        p_won: false,
        p_points_scored: winnerTeam === 'B' ? teamAScore : teamBScore,
        p_points_conceded: winnerTeam === 'B' ? teamBScore : teamAScore,
      });
    }

    // Update match history
    await updateMatchHistory(eventId, match, isDoubles);

    res.json({
      match: updatedMatch,
      ratingUpdates: ratingUpdates.updates,
    });
  })
);

/**
 * Update match history for algorithm optimization
 */
async function updateMatchHistory(
  eventId: string,
  match: Record<string, unknown>,
  isDoubles: boolean
): Promise<void> {
  const teamAPlayers = [match.team_a_player1_id as string, match.team_a_player2_id as string].filter(
    Boolean
  );
  const teamBPlayers = [match.team_b_player1_id as string, match.team_b_player2_id as string].filter(
    Boolean
  );

  // Record teammates
  if (isDoubles) {
    for (const team of [teamAPlayers, teamBPlayers]) {
      if (team.length === 2) {
        await upsertMatchHistory(eventId, team[0], team[1], true, false);
      }
    }
  }

  // Record opponents
  for (const playerA of teamAPlayers) {
    for (const playerB of teamBPlayers) {
      await upsertMatchHistory(eventId, playerA, playerB, false, true);
    }
  }
}

async function upsertMatchHistory(
  eventId: string,
  player1Id: string,
  player2Id: string,
  asTeammates: boolean,
  asOpponents: boolean
): Promise<void> {
  // Normalize order
  const [p1, p2] = player1Id < player2Id ? [player1Id, player2Id] : [player2Id, player1Id];

  const { data: existing } = await supabase
    .from('match_history')
    .select('*')
    .eq('event_id', eventId)
    .eq('player1_id', p1)
    .eq('player2_id', p2)
    .single();

  if (existing) {
    await supabase
      .from('match_history')
      .update({
        times_together: existing.times_together + (asTeammates ? 1 : 0),
        times_against: existing.times_against + (asOpponents ? 1 : 0),
        last_played_at: new Date().toISOString(),
      })
      .eq('id', existing.id);
  } else {
    await supabase.from('match_history').insert({
      event_id: eventId,
      player1_id: p1,
      player2_id: p2,
      played_as_teammates: asTeammates,
      played_as_opponents: asOpponents,
      times_together: asTeammates ? 1 : 0,
      times_against: asOpponents ? 1 : 0,
    });
  }
}

export default router;
