/**
 * Player Routes
 *
 * Handles player profiles and statistics.
 */

import { Router, Response } from 'express';
import { z } from 'zod';
import { supabase } from '../config/supabase.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';

const router = Router();

const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(100).optional(),
  phone: z.string().max(50).optional(),
  avatarUrl: z.string().url().optional(),
});

/**
 * GET /api/players
 * Get all players (for leaderboard)
 */
router.get(
  '/',
  asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    const { data: players, error } = await supabase
      .from('profiles')
      .select(`
        id,
        full_name,
        avatar_url,
        statistics:player_statistics(
          rating,
          matches_played,
          matches_won,
          matches_lost,
          win_streak,
          best_win_streak
        )
      `)
      .order('full_name');

    if (error) {
      throw createError('Failed to fetch players', 500);
    }

    res.json({ players });
  })
);

/**
 * GET /api/players/leaderboard
 * Get player leaderboard sorted by rating
 */
router.get(
  '/leaderboard',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { limit = '50' } = req.query;

    const { data: leaderboard, error } = await supabase
      .from('player_statistics')
      .select(`
        rating,
        matches_played,
        matches_won,
        matches_lost,
        win_streak,
        player:profiles(id, full_name, avatar_url)
      `)
      .gte('matches_played', 1)
      .order('rating', { ascending: false })
      .limit(parseInt(limit as string, 10));

    if (error) {
      throw createError('Failed to fetch leaderboard', 500);
    }

    // Add rank
    const rankedLeaderboard = leaderboard?.map((entry, index) => ({
      rank: index + 1,
      ...entry,
    }));

    res.json({ leaderboard: rankedLeaderboard });
  })
);

/**
 * GET /api/players/:id
 * Get player profile and stats
 */
router.get(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const { data: player, error } = await supabase
      .from('profiles')
      .select(`
        *,
        statistics:player_statistics(*)
      `)
      .eq('id', id)
      .single();

    if (error || !player) {
      throw createError('Player not found', 404);
    }

    // Get recent matches
    const { data: recentMatches } = await supabase
      .from('matches')
      .select(`
        *,
        round:rounds(round_number, event:events(title))
      `)
      .or(
        `team_a_player1_id.eq.${id},team_a_player2_id.eq.${id},team_b_player1_id.eq.${id},team_b_player2_id.eq.${id}`
      )
      .eq('status', 'completed')
      .order('completed_at', { ascending: false })
      .limit(10);

    // Get events participated
    const { data: events } = await supabase
      .from('event_players')
      .select(`
        event:events(id, title, event_date, status)
      `)
      .eq('player_id', id)
      .order('joined_at', { ascending: false })
      .limit(10);

    res.json({
      player,
      recentMatches,
      events: events?.map((e) => e.event),
    });
  })
);

/**
 * PUT /api/players/profile
 * Update current user's profile
 */
router.put(
  '/profile',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = updateProfileSchema.parse(req.body);

    const updateData: Record<string, unknown> = {};
    if (data.fullName) updateData.full_name = data.fullName;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.avatarUrl !== undefined) updateData.avatar_url = data.avatarUrl;

    const { data: profile, error } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('id', req.user!.id)
      .select()
      .single();

    if (error) {
      throw createError('Failed to update profile', 500);
    }

    res.json({ profile });
  })
);

/**
 * GET /api/players/:id/match-history
 * Get detailed match history for a player
 */
router.get(
  '/:id/match-history',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { limit = '20', offset = '0' } = req.query;

    const { data: matches, error, count } = await supabase
      .from('matches')
      .select(
        `
        *,
        round:rounds(round_number),
        event:events(id, title),
        team_a_player1:profiles!matches_team_a_player1_id_fkey(id, full_name),
        team_a_player2:profiles!matches_team_a_player2_id_fkey(id, full_name),
        team_b_player1:profiles!matches_team_b_player1_id_fkey(id, full_name),
        team_b_player2:profiles!matches_team_b_player2_id_fkey(id, full_name)
      `,
        { count: 'exact' }
      )
      .or(
        `team_a_player1_id.eq.${id},team_a_player2_id.eq.${id},team_b_player1_id.eq.${id},team_b_player2_id.eq.${id}`
      )
      .eq('status', 'completed')
      .order('completed_at', { ascending: false })
      .range(
        parseInt(offset as string, 10),
        parseInt(offset as string, 10) + parseInt(limit as string, 10) - 1
      );

    if (error) {
      throw createError('Failed to fetch match history', 500);
    }

    // Calculate if player won each match
    const matchesWithResult = matches?.map((match) => {
      const isTeamA =
        match.team_a_player1_id === id || match.team_a_player2_id === id;
      const won =
        (isTeamA && match.winner_team === 'A') ||
        (!isTeamA && match.winner_team === 'B');

      return {
        ...match,
        playerTeam: isTeamA ? 'A' : 'B',
        won,
      };
    });

    res.json({
      matches: matchesWithResult,
      total: count,
    });
  })
);

export default router;
