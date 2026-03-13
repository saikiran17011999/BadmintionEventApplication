/**
 * Dashboard Page
 *
 * Shows different views based on user role.
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { eventsApi, playersApi } from '../services/api';
import { Event, LeaderboardEntry } from '../types';
import { Calendar, Users, Trophy, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';

export default function Dashboard() {
  const { user, statistics } = useAuthStore();
  const [upcomingEvents, setUpcomingEvents] = useState<Event[]>([]);
  const [myEvents, setMyEvents] = useState<Event[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [user]);

  const loadDashboardData = async () => {
    try {
      const [eventsRes, leaderboardRes] = await Promise.all([
        eventsApi.list({ upcoming: true }),
        playersApi.leaderboard(5),
      ]);

      setUpcomingEvents((eventsRes.events as Event[]).slice(0, 3));
      setLeaderboard(leaderboardRes.leaderboard as LeaderboardEntry[]);

      // Load organiser's events if applicable
      if (user?.role === 'organiser' || user?.role === 'admin') {
        const myEventsRes = await eventsApi.list({ myEvents: true });
        setMyEvents((myEventsRes.events as Event[]).slice(0, 3));
      }
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome section */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.full_name?.split(' ')[0]}!
        </h1>
        <p className="text-gray-600 mt-1">
          Here's what's happening in your badminton world
        </p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-primary-100">
              <Trophy className="w-6 h-6 text-primary-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Rating</p>
              <p className="text-2xl font-bold text-gray-900">
                {statistics?.rating?.toFixed(0) || 1500}
              </p>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-blue-100">
              <TrendingUp className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Matches Played</p>
              <p className="text-2xl font-bold text-gray-900">
                {statistics?.matches_played || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-green-100">
              <Users className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Win Rate</p>
              <p className="text-2xl font-bold text-gray-900">
                {statistics?.matches_played
                  ? ((statistics.matches_won / statistics.matches_played) * 100).toFixed(0)
                  : 0}
                %
              </p>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-orange-100">
              <Calendar className="w-6 h-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Win Streak</p>
              <p className="text-2xl font-bold text-gray-900">
                {statistics?.win_streak || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Upcoming Events */}
        <div className="card">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Upcoming Events</h2>
              <Link to="/events" className="text-sm text-primary-600 hover:text-primary-700">
                View all
              </Link>
            </div>
          </div>
          <div className="divide-y divide-gray-200">
            {upcomingEvents.length === 0 ? (
              <p className="p-6 text-gray-500 text-center">No upcoming events</p>
            ) : (
              upcomingEvents.map((event) => (
                <Link
                  key={event.id}
                  to={`/events/${event.id}`}
                  className="block p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900">{event.title}</h3>
                      <p className="text-sm text-gray-500">
                        {format(new Date(event.event_date), 'MMM d, yyyy')} at{' '}
                        {event.start_time}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-1 text-xs rounded-full ${
                        event.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {event.status}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Top Players */}
        <div className="card">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Top Players</h2>
              <Link to="/leaderboard" className="text-sm text-primary-600 hover:text-primary-700">
                View all
              </Link>
            </div>
          </div>
          <div className="divide-y divide-gray-200">
            {leaderboard.map((entry) => (
              <div key={entry.player.id} className="p-4 flex items-center">
                <span
                  className={`w-8 h-8 flex items-center justify-center rounded-full font-bold text-sm ${
                    entry.rank === 1
                      ? 'bg-yellow-100 text-yellow-700'
                      : entry.rank === 2
                        ? 'bg-gray-100 text-gray-700'
                        : entry.rank === 3
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-gray-50 text-gray-600'
                  }`}
                >
                  {entry.rank}
                </span>
                <div className="ml-4 flex-1">
                  <p className="font-medium text-gray-900">{entry.player.full_name}</p>
                  <p className="text-sm text-gray-500">
                    {entry.matches_won}W - {entry.matches_lost}L
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-900">{entry.rating.toFixed(0)}</p>
                  <p className="text-xs text-gray-500">rating</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Organiser's Events */}
      {(user?.role === 'organiser' || user?.role === 'admin') && myEvents.length > 0 && (
        <div className="card">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">My Events</h2>
              <Link
                to="/events/create"
                className="btn-primary btn-sm"
              >
                Create Event
              </Link>
            </div>
          </div>
          <div className="divide-y divide-gray-200">
            {myEvents.map((event) => (
              <Link
                key={event.id}
                to={`/events/${event.id}`}
                className="block p-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900">{event.title}</h3>
                    <p className="text-sm text-gray-500">
                      {format(new Date(event.event_date), 'MMM d, yyyy')} •{' '}
                      {event.num_courts} courts • {event.match_type}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 text-xs rounded-full ${
                      event.status === 'active'
                        ? 'bg-green-100 text-green-700'
                        : event.status === 'published'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {event.status}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
