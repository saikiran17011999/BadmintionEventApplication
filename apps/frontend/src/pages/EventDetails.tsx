/**
 * Event Details Page
 *
 * Shows event information and allows joining/managing events.
 */

import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { eventsApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import { Event, EventPlayer } from '../types';
import {
  Calendar,
  MapPin,
  Users,
  Clock,
  Play,
  UserPlus,
  UserMinus,
  Edit,
  Trash2,
} from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';

export default function EventDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [event, setEvent] = useState<Event | null>(null);
  const [players, setPlayers] = useState<EventPlayer[]>([]);
  const [isOrganiser, setIsOrganiser] = useState(false);
  const [userJoinStatus, setUserJoinStatus] = useState<{ status: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (id) loadEventDetails();
  }, [id]);

  const loadEventDetails = async () => {
    try {
      const res = await eventsApi.get(id!);
      setEvent(res.event as Event);
      setPlayers((res.event as Event & { players: EventPlayer[] }).players || []);
      setIsOrganiser(res.isOrganiser);
      setUserJoinStatus(res.userJoinStatus as { status: string } | null);
    } catch (error) {
      console.error('Failed to load event:', error);
      navigate('/events');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    setActionLoading(true);
    try {
      await eventsApi.join(id!);
      await loadEventDetails();
    } catch (error) {
      console.error('Failed to join event:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleLeave = async () => {
    setActionLoading(true);
    try {
      await eventsApi.leave(id!);
      await loadEventDetails();
    } catch (error) {
      console.error('Failed to leave event:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handlePublish = async () => {
    setActionLoading(true);
    try {
      await eventsApi.publish(id!);
      await loadEventDetails();
    } catch (error) {
      console.error('Failed to publish event:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleStart = async () => {
    setActionLoading(true);
    try {
      await eventsApi.start(id!);
      navigate(`/events/${id}/live`);
    } catch (error) {
      console.error('Failed to start event:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this event?')) return;

    setActionLoading(true);
    try {
      await eventsApi.delete(id!);
      navigate('/events');
    } catch (error) {
      console.error('Failed to delete event:', error);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (!event) return null;

  const approvedPlayers = players.filter((p) => p.status === 'approved');
  const hasJoined = !!userJoinStatus;
  const canJoin = !hasJoined && ['draft', 'published'].includes(event.status);
  const canLeave = hasJoined && ['draft', 'published'].includes(event.status);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="card p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <span
                className={clsx(
                  'px-2 py-1 text-xs rounded-full',
                  event.status === 'active'
                    ? 'bg-green-100 text-green-700'
                    : event.status === 'published'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-gray-100 text-gray-700'
                )}
              >
                {event.status}
              </span>
              <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-700">
                {event.match_type}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">{event.title}</h1>
          </div>

          {/* Organiser actions */}
          {isOrganiser && (
            <div className="flex items-center space-x-2">
              {event.status === 'draft' && (
                <button
                  onClick={handlePublish}
                  disabled={actionLoading}
                  className="btn-primary btn-sm"
                >
                  Publish
                </button>
              )}
              {event.status === 'published' && (
                <button
                  onClick={handleStart}
                  disabled={actionLoading || approvedPlayers.length < 4}
                  className="btn-primary btn-sm"
                >
                  <Play className="w-4 h-4 mr-1" />
                  Start Event
                </button>
              )}
              {event.status === 'active' && (
                <Link
                  to={`/events/${id}/live`}
                  className="btn-primary btn-sm"
                >
                  <Play className="w-4 h-4 mr-1" />
                  Manage Live
                </Link>
              )}
              {['draft', 'published'].includes(event.status) && (
                <>
                  <button className="btn-secondary btn-sm">
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={actionLoading}
                    className="btn-danger btn-sm"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {event.description && (
          <p className="text-gray-600 mb-6">{event.description}</p>
        )}

        {/* Event info */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="flex items-center text-gray-600">
            <Calendar className="w-5 h-5 mr-2 text-gray-400" />
            <span>{format(new Date(event.event_date), 'MMM d, yyyy')}</span>
          </div>
          <div className="flex items-center text-gray-600">
            <Clock className="w-5 h-5 mr-2 text-gray-400" />
            <span>{event.start_time}</span>
          </div>
          {event.location && (
            <div className="flex items-center text-gray-600">
              <MapPin className="w-5 h-5 mr-2 text-gray-400" />
              <span className="truncate">{event.location}</span>
            </div>
          )}
          <div className="flex items-center text-gray-600">
            <Users className="w-5 h-5 mr-2 text-gray-400" />
            <span>
              {approvedPlayers.length} / {event.max_players} players
            </span>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-500">
              {event.num_courts} court{event.num_courts > 1 ? 's' : ''} •
              Organized by{' '}
              <span className="font-medium">{event.organiser?.full_name}</span>
            </div>

            {/* Player actions */}
            {!isOrganiser && (
              <div>
                {canJoin && (
                  <button
                    onClick={handleJoin}
                    disabled={actionLoading || approvedPlayers.length >= event.max_players}
                    className="btn-primary"
                  >
                    <UserPlus className="w-4 h-4 mr-2" />
                    {actionLoading ? 'Joining...' : 'Join Event'}
                  </button>
                )}
                {canLeave && (
                  <button
                    onClick={handleLeave}
                    disabled={actionLoading}
                    className="btn-secondary"
                  >
                    <UserMinus className="w-4 h-4 mr-2" />
                    {actionLoading ? 'Leaving...' : 'Leave Event'}
                  </button>
                )}
                {hasJoined && event.status === 'active' && (
                  <span className="px-4 py-2 bg-green-100 text-green-700 rounded-lg text-sm font-medium">
                    You're in this event
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Players list */}
      <div className="card">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            Players ({approvedPlayers.length})
          </h2>
        </div>
        <div className="divide-y divide-gray-200">
          {approvedPlayers.length === 0 ? (
            <p className="p-6 text-gray-500 text-center">No players yet</p>
          ) : (
            approvedPlayers.map((ep) => (
              <div key={ep.id} className="p-4 flex items-center">
                <div className="flex-shrink-0">
                  {ep.player?.avatar_url ? (
                    <img
                      src={ep.player.avatar_url}
                      alt={ep.player.full_name}
                      className="w-10 h-10 rounded-full"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                      <span className="text-primary-700 font-medium">
                        {ep.player?.full_name?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>
                <div className="ml-4 flex-1">
                  <p className="font-medium text-gray-900">{ep.player?.full_name}</p>
                  <p className="text-sm text-gray-500">
                    Joined {format(new Date(ep.joined_at), 'MMM d')}
                  </p>
                </div>
                {ep.player_id === user?.id && (
                  <span className="px-2 py-1 text-xs rounded-full bg-primary-100 text-primary-700">
                    You
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
