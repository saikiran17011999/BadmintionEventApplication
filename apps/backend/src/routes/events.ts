/**
 * Event Routes
 *
 * Handles event CRUD operations and player management.
 * Delegates to event-system module.
 */

import { Router, Response } from 'express';
import { z } from 'zod';
import { supabase } from '../config/supabase.js';
import { AuthenticatedRequest, requireRole } from '../middleware/auth.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';

const router = Router();

// Validation schemas
const createEventSchema = z.object({
  title: z.string().min(3).max(255),
  description: z.string().optional(),
  location: z.string().max(500).optional(),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  maxPlayers: z.number().min(4).max(100).default(20),
  numCourts: z.number().min(1).max(20).default(2),
  matchType: z.enum(['singles', 'doubles']).default('doubles'),
});

const updateEventSchema = createEventSchema.partial();

/**
 * GET /api/events
 * List all published events (or all for organiser)
 */
router.get(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { status, upcoming, myEvents } = req.query;

    let query = supabase
      .from('events')
      .select(`
        *,
        organiser:profiles!events_organiser_id_fkey(id, full_name, avatar_url),
        player_count:event_players(count)
      `)
      .order('event_date', { ascending: true });

    // Filter by status
    if (status) {
      query = query.eq('status', status);
    } else if (!myEvents) {
      query = query.in('status', ['published', 'active']);
    }

    // Filter for upcoming events
    if (upcoming === 'true') {
      query = query.gte('event_date', new Date().toISOString().split('T')[0]);
    }

    // Filter for user's events (as organiser)
    if (myEvents === 'true' && req.user) {
      query = query.eq('organiser_id', req.user.id);
    }

    const { data, error } = await query;

    if (error) {
      throw createError('Failed to fetch events', 500);
    }

    res.json({ events: data });
  })
);

/**
 * GET /api/events/:id
 * Get event details
 */
router.get(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const { data: event, error } = await supabase
      .from('events')
      .select(`
        *,
        organiser:profiles!events_organiser_id_fkey(id, full_name, avatar_url, email),
        players:event_players(
          id,
          status,
          attendance,
          joined_at,
          player:profiles(id, full_name, avatar_url)
        )
      `)
      .eq('id', id)
      .single();

    if (error || !event) {
      throw createError('Event not found', 404);
    }

    // Get current round if event is active
    let currentRound = null;
    if (event.status === 'active') {
      const { data: round } = await supabase
        .from('rounds')
        .select(`
          *,
          matches(*)
        `)
        .eq('event_id', id)
        .eq('status', 'active')
        .order('round_number', { ascending: false })
        .limit(1)
        .single();

      currentRound = round;
    }

    // Check if current user has joined
    let userJoinStatus = null;
    if (req.user) {
      const { data: joinRecord } = await supabase
        .from('event_players')
        .select('status, attendance')
        .eq('event_id', id)
        .eq('player_id', req.user.id)
        .single();

      userJoinStatus = joinRecord;
    }

    res.json({
      event,
      currentRound,
      userJoinStatus,
      isOrganiser: req.user?.id === event.organiser_id,
    });
  })
);

/**
 * POST /api/events
 * Create a new event (organiser only)
 */
router.post(
  '/',
  requireRole('organiser', 'admin'),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = createEventSchema.parse(req.body);

    const { data: event, error } = await supabase
      .from('events')
      .insert({
        organiser_id: req.user!.id,
        title: data.title,
        description: data.description,
        location: data.location,
        event_date: data.eventDate,
        start_time: data.startTime,
        end_time: data.endTime,
        max_players: data.maxPlayers,
        num_courts: data.numCourts,
        match_type: data.matchType,
        status: 'draft',
      })
      .select()
      .single();

    if (error) {
      throw createError('Failed to create event', 500);
    }

    res.status(201).json({ event });
  })
);

/**
 * PUT /api/events/:id
 * Update an event
 */
router.put(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const data = updateEventSchema.parse(req.body);

    // Verify ownership
    const { data: existing } = await supabase
      .from('events')
      .select('organiser_id, status')
      .eq('id', id)
      .single();

    if (!existing) {
      throw createError('Event not found', 404);
    }

    if (existing.organiser_id !== req.user!.id && req.user!.role !== 'admin') {
      throw createError('Not authorized', 403);
    }

    if (existing.status === 'active') {
      throw createError('Cannot edit active event', 400);
    }

    const updateData: Record<string, unknown> = {};
    if (data.title) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.location !== undefined) updateData.location = data.location;
    if (data.eventDate) updateData.event_date = data.eventDate;
    if (data.startTime) updateData.start_time = data.startTime;
    if (data.endTime !== undefined) updateData.end_time = data.endTime;
    if (data.maxPlayers) updateData.max_players = data.maxPlayers;
    if (data.numCourts) updateData.num_courts = data.numCourts;
    if (data.matchType) updateData.match_type = data.matchType;

    const { data: event, error } = await supabase
      .from('events')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw createError('Failed to update event', 500);
    }

    res.json({ event });
  })
);

/**
 * POST /api/events/:id/publish
 * Publish an event (make it visible)
 */
router.post(
  '/:id/publish',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const { data: event, error } = await supabase
      .from('events')
      .update({ status: 'published' })
      .eq('id', id)
      .eq('organiser_id', req.user!.id)
      .select()
      .single();

    if (error || !event) {
      throw createError('Failed to publish event', 400);
    }

    res.json({ event });
  })
);

/**
 * POST /api/events/:id/start
 * Start an event (begin live management)
 */
router.post(
  '/:id/start',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    // Verify ownership and status
    const { data: existing } = await supabase
      .from('events')
      .select('organiser_id, status')
      .eq('id', id)
      .single();

    if (!existing || existing.organiser_id !== req.user!.id) {
      throw createError('Not authorized', 403);
    }

    if (existing.status !== 'published') {
      throw createError('Event must be published to start', 400);
    }

    // Update status to active
    const { data: event, error } = await supabase
      .from('events')
      .update({ status: 'active' })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw createError('Failed to start event', 500);
    }

    // Set all approved players as present by default
    await supabase
      .from('event_players')
      .update({ attendance: 'present' })
      .eq('event_id', id)
      .eq('status', 'approved');

    res.json({ event, message: 'Event started successfully' });
  })
);

/**
 * POST /api/events/:id/end
 * End an event
 */
router.post(
  '/:id/end',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const { data: event, error } = await supabase
      .from('events')
      .update({ status: 'completed' })
      .eq('id', id)
      .eq('organiser_id', req.user!.id)
      .select()
      .single();

    if (error || !event) {
      throw createError('Failed to end event', 400);
    }

    res.json({ event, message: 'Event ended successfully' });
  })
);

/**
 * POST /api/events/:id/join
 * Join an event as a player
 */
router.post(
  '/:id/join',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    // Check event exists and is joinable
    const { data: event } = await supabase
      .from('events')
      .select('*, player_count:event_players(count)')
      .eq('id', id)
      .single();

    if (!event) {
      throw createError('Event not found', 404);
    }

    if (!['published', 'draft'].includes(event.status)) {
      throw createError('Cannot join this event', 400);
    }

    // Check if already joined
    const { data: existing } = await supabase
      .from('event_players')
      .select('id')
      .eq('event_id', id)
      .eq('player_id', req.user!.id)
      .single();

    if (existing) {
      throw createError('Already joined this event', 400);
    }

    // Join event
    const { data: joinRecord, error } = await supabase
      .from('event_players')
      .insert({
        event_id: id,
        player_id: req.user!.id,
        status: 'approved', // Auto-approve for now
      })
      .select()
      .single();

    if (error) {
      throw createError('Failed to join event', 500);
    }

    res.status(201).json({ joinRecord });
  })
);

/**
 * DELETE /api/events/:id/leave
 * Leave an event
 */
router.delete(
  '/:id/leave',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const { error } = await supabase
      .from('event_players')
      .delete()
      .eq('event_id', id)
      .eq('player_id', req.user!.id);

    if (error) {
      throw createError('Failed to leave event', 500);
    }

    res.json({ message: 'Left event successfully' });
  })
);

/**
 * PUT /api/events/:id/players/:playerId/attendance
 * Update player attendance (organiser only)
 */
router.put(
  '/:id/players/:playerId/attendance',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id, playerId } = req.params;
    const { attendance } = req.body;

    // Verify organiser
    const { data: event } = await supabase
      .from('events')
      .select('organiser_id')
      .eq('id', id)
      .single();

    if (!event || event.organiser_id !== req.user!.id) {
      throw createError('Not authorized', 403);
    }

    const { error } = await supabase
      .from('event_players')
      .update({ attendance })
      .eq('event_id', id)
      .eq('player_id', playerId);

    if (error) {
      throw createError('Failed to update attendance', 500);
    }

    res.json({ message: 'Attendance updated' });
  })
);

/**
 * DELETE /api/events/:id
 * Delete an event
 */
router.delete(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    // Verify ownership
    const { data: existing } = await supabase
      .from('events')
      .select('organiser_id')
      .eq('id', id)
      .single();

    if (!existing) {
      throw createError('Event not found', 404);
    }

    if (existing.organiser_id !== req.user!.id && req.user!.role !== 'admin') {
      throw createError('Not authorized', 403);
    }

    const { error } = await supabase.from('events').delete().eq('id', id);

    if (error) {
      throw createError('Failed to delete event', 500);
    }

    res.json({ message: 'Event deleted successfully' });
  })
);

export default router;
