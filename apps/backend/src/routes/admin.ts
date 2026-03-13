/**
 * Admin Routes
 *
 * Handles admin-only operations.
 */

import { Router, Response } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase.js';
import { AuthenticatedRequest, requireRole } from '../middleware/auth.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';

const router = Router();

// All routes require admin role
router.use(requireRole('admin'));

const updateUserRoleSchema = z.object({
  role: z.enum(['admin', 'organiser', 'player']),
});

/**
 * GET /api/admin/dashboard
 * Get admin dashboard statistics
 */
router.get(
  '/dashboard',
  asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    // Get total users
    const { count: totalUsers } = await supabaseAdmin
      .from('profiles')
      .select('*', { count: 'exact', head: true });

    // Get users by role
    const { data: roleStats } = await supabaseAdmin
      .from('profiles')
      .select('role');

    const roleCounts = {
      admin: 0,
      organiser: 0,
      player: 0,
    };
    roleStats?.forEach((u) => {
      roleCounts[u.role as keyof typeof roleCounts]++;
    });

    // Get total events
    const { count: totalEvents } = await supabaseAdmin
      .from('events')
      .select('*', { count: 'exact', head: true });

    // Get active events
    const { count: activeEvents } = await supabaseAdmin
      .from('events')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'active');

    // Get total matches played
    const { count: totalMatches } = await supabaseAdmin
      .from('matches')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'completed');

    // Get recent events
    const { data: recentEvents } = await supabaseAdmin
      .from('events')
      .select(`
        id,
        title,
        status,
        event_date,
        organiser:profiles(full_name)
      `)
      .order('created_at', { ascending: false })
      .limit(5);

    res.json({
      statistics: {
        totalUsers,
        roleCounts,
        totalEvents,
        activeEvents,
        totalMatches,
      },
      recentEvents,
    });
  })
);

/**
 * GET /api/admin/users
 * Get all users
 */
router.get(
  '/users',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { role, search, limit = '50', offset = '0' } = req.query;

    let query = supabaseAdmin
      .from('profiles')
      .select(
        `
        *,
        statistics:player_statistics(rating, matches_played)
      `,
        { count: 'exact' }
      )
      .order('created_at', { ascending: false });

    if (role) {
      query = query.eq('role', role);
    }

    if (search) {
      query = query.or(
        `full_name.ilike.%${search}%,email.ilike.%${search}%`
      );
    }

    query = query.range(
      parseInt(offset as string, 10),
      parseInt(offset as string, 10) + parseInt(limit as string, 10) - 1
    );

    const { data: users, error, count } = await query;

    if (error) {
      throw createError('Failed to fetch users', 500);
    }

    res.json({ users, total: count });
  })
);

/**
 * PUT /api/admin/users/:id/role
 * Update user role
 */
router.put(
  '/users/:id/role',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { role } = updateUserRoleSchema.parse(req.body);

    // Prevent admin from demoting themselves
    if (id === req.user!.id && role !== 'admin') {
      throw createError('Cannot change your own role', 400);
    }

    const { data: user, error } = await supabaseAdmin
      .from('profiles')
      .update({ role })
      .eq('id', id)
      .select()
      .single();

    if (error || !user) {
      throw createError('Failed to update user role', 500);
    }

    res.json({ user });
  })
);

/**
 * DELETE /api/admin/users/:id
 * Delete a user
 */
router.delete(
  '/users/:id',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    // Prevent self-deletion
    if (id === req.user!.id) {
      throw createError('Cannot delete your own account', 400);
    }

    // Delete from Supabase Auth (cascades to profile)
    const { error } = await supabaseAdmin.auth.admin.deleteUser(id);

    if (error) {
      throw createError('Failed to delete user', 500);
    }

    res.json({ message: 'User deleted successfully' });
  })
);

/**
 * GET /api/admin/events
 * Get all events (including drafts)
 */
router.get(
  '/events',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { status, limit = '50', offset = '0' } = req.query;

    let query = supabaseAdmin
      .from('events')
      .select(
        `
        *,
        organiser:profiles(id, full_name, email),
        player_count:event_players(count)
      `,
        { count: 'exact' }
      )
      .order('event_date', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    query = query.range(
      parseInt(offset as string, 10),
      parseInt(offset as string, 10) + parseInt(limit as string, 10) - 1
    );

    const { data: events, error, count } = await query;

    if (error) {
      throw createError('Failed to fetch events', 500);
    }

    res.json({ events, total: count });
  })
);

/**
 * PUT /api/admin/events/:id/status
 * Update event status (e.g., disable an event)
 */
router.put(
  '/events/:id/status',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['draft', 'published', 'active', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      throw createError('Invalid status', 400);
    }

    const { data: event, error } = await supabaseAdmin
      .from('events')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (error || !event) {
      throw createError('Failed to update event status', 500);
    }

    res.json({ event });
  })
);

/**
 * DELETE /api/admin/events/:id
 * Delete an event
 */
router.delete(
  '/events/:id',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const { error } = await supabaseAdmin.from('events').delete().eq('id', id);

    if (error) {
      throw createError('Failed to delete event', 500);
    }

    res.json({ message: 'Event deleted successfully' });
  })
);

export default router;
