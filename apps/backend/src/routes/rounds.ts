/**
 * Round Routes
 *
 * Handles round generation and management.
 * Integrates with matchmaking algorithms.
 */

import { Router, Response } from 'express';
import { z } from 'zod';
import { supabase } from '../config/supabase.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';

// Import matchmaking algorithms
import {
  generateMatches,
  Player,
  MatchHistory,
  MatchmakingInput,
} from '../../../../algorithms/matchmaking/index.js';

const router = Router();

const generateRoundSchema = z.object({
  eventId: z.string().uuid(),
  algorithm: z.string().default('balanced-doubles'),
});

/**
 * GET /api/rounds/:eventId
 * Get all rounds for an event
 */
router.get(
  '/:eventId',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { eventId } = req.params;

    const { data: rounds, error } = await supabase
      .from('rounds')
      .select(`
        *,
        matches(
          *,
          team_a_player1:profiles!matches_team_a_player1_id_fkey(id, full_name),
          team_a_player2:profiles!matches_team_a_player2_id_fkey(id, full_name),
          team_b_player1:profiles!matches_team_b_player1_id_fkey(id, full_name),
          team_b_player2:profiles!matches_team_b_player2_id_fkey(id, full_name)
        ),
        bench_players(
          player:profiles(id, full_name)
        )
      `)
      .eq('event_id', eventId)
      .order('round_number', { ascending: true });

    if (error) {
      throw createError('Failed to fetch rounds', 500);
    }

    res.json({ rounds });
  })
);

/**
 * POST /api/rounds/generate
 * Generate a new round with matches
 */
router.post(
  '/generate',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { eventId, algorithm } = generateRoundSchema.parse(req.body);

    // Verify organiser
    const { data: event } = await supabase
      .from('events')
      .select('organiser_id, num_courts, match_type, status')
      .eq('id', eventId)
      .single();

    if (!event) {
      throw createError('Event not found', 404);
    }

    if (event.organiser_id !== req.user!.id) {
      throw createError('Not authorized', 403);
    }

    if (event.status !== 'active') {
      throw createError('Event must be active to generate rounds', 400);
    }

    // Get present players with stats
    const { data: eventPlayers } = await supabase
      .from('event_players')
      .select(`
        player_id,
        player:profiles(id, full_name),
        stats:player_statistics(rating)
      `)
      .eq('event_id', eventId)
      .eq('attendance', 'present')
      .eq('status', 'approved');

    if (!eventPlayers || eventPlayers.length < 4) {
      throw createError('Not enough present players', 400);
    }

    // Get event-specific bench counts
    const { data: eventStats } = await supabase
      .from('event_player_statistics')
      .select('player_id, bench_count')
      .eq('event_id', eventId);

    const benchCounts = new Map(
      eventStats?.map((s) => [s.player_id, s.bench_count]) || []
    );

    // Get match history for this event
    const { data: historyData } = await supabase
      .from('match_history')
      .select('*')
      .eq('event_id', eventId);

    const matchHistory: MatchHistory[] =
      historyData?.map((h) => ({
        playerId1: h.player1_id,
        playerId2: h.player2_id,
        asTeammates: h.times_together,
        asOpponents: h.times_against,
      })) || [];

    // Get current round number
    const { data: lastRound } = await supabase
      .from('rounds')
      .select('round_number')
      .eq('event_id', eventId)
      .order('round_number', { ascending: false })
      .limit(1)
      .single();

    const newRoundNumber = (lastRound?.round_number || 0) + 1;

    // Prepare players for algorithm
    const players: Player[] = eventPlayers.map((ep) => ({
      id: ep.player_id,
      name: ep.player?.full_name || 'Unknown',
      rating: ep.stats?.rating || 1500,
      matchesPlayed: 0,
      benchCount: benchCounts.get(ep.player_id) || 0,
      isPresent: true,
    }));

    // Run matchmaking algorithm
    const input: MatchmakingInput = {
      players,
      numCourts: event.num_courts,
      matchType: event.match_type as 'singles' | 'doubles',
      matchHistory,
      roundNumber: newRoundNumber,
    };

    const result = generateMatches(algorithm, input);

    // Create round in database
    const { data: round, error: roundError } = await supabase
      .from('rounds')
      .insert({
        event_id: eventId,
        round_number: newRoundNumber,
        status: 'active',
      })
      .select()
      .single();

    if (roundError || !round) {
      throw createError('Failed to create round', 500);
    }

    // Create matches
    const matchInserts = result.courts.map((court) => ({
      round_id: round.id,
      event_id: eventId,
      court_number: court.courtNumber,
      match_type: court.matchType,
      team_a_player1_id: court.teamA.player1.id,
      team_a_player2_id: court.teamA.player2?.id || null,
      team_b_player1_id: court.teamB.player1.id,
      team_b_player2_id: court.teamB.player2?.id || null,
      status: 'pending',
    }));

    const { data: matches, error: matchError } = await supabase
      .from('matches')
      .insert(matchInserts)
      .select();

    if (matchError) {
      // Rollback round
      await supabase.from('rounds').delete().eq('id', round.id);
      throw createError('Failed to create matches', 500);
    }

    // Record bench players
    if (result.benchPlayers.length > 0) {
      const benchInserts = result.benchPlayers.map((player, idx) => ({
        round_id: round.id,
        player_id: player.id,
        priority: result.benchPlayers.length - idx, // Higher priority for first in list
      }));

      await supabase.from('bench_players').insert(benchInserts);

      // Update bench counts for event stats
      for (const player of result.benchPlayers) {
        await supabase.rpc('increment_bench_count', {
          p_event_id: eventId,
          p_player_id: player.id,
        });
      }
    }

    res.status(201).json({
      round,
      matches,
      benchPlayers: result.benchPlayers,
      algorithmMetadata: result.algorithmMetadata,
    });
  })
);

/**
 * POST /api/rounds/:roundId/complete
 * Complete a round
 */
router.post(
  '/:roundId/complete',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { roundId } = req.params;

    // Verify all matches have scores
    const { data: matches } = await supabase
      .from('matches')
      .select('id, status, team_a_score, team_b_score')
      .eq('round_id', roundId);

    const incompleteMatches = matches?.filter(
      (m) => m.team_a_score === null || m.team_b_score === null
    );

    if (incompleteMatches && incompleteMatches.length > 0) {
      throw createError('All matches must have scores before completing round', 400);
    }

    const { data: round, error } = await supabase
      .from('rounds')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
      })
      .eq('id', roundId)
      .select()
      .single();

    if (error) {
      throw createError('Failed to complete round', 500);
    }

    res.json({ round });
  })
);

export default router;
