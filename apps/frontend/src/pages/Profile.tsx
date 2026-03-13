/**
 * Profile Page
 */

import { useEffect, useState } from 'react';
import { useAuthStore } from '../stores/authStore';
import { playersApi } from '../services/api';
import { Match } from '../types';
import { User, Trophy, TrendingUp, Calendar, Edit2 } from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';

export default function Profile() {
  const { user, statistics, loadUser } = useAuthStore();
  const [recentMatches, setRecentMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      loadProfileData();
      setFullName(user.full_name);
    }
  }, [user]);

  const loadProfileData = async () => {
    try {
      const res = await playersApi.matchHistory(user!.id, 10);
      setRecentMatches(res.matches as Match[]);
    } catch (error) {
      console.error('Failed to load profile data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await playersApi.updateProfile({ fullName });
      await loadUser();
      setEditing(false);
    } catch (error) {
      console.error('Failed to update profile:', error);
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  const winRate = statistics?.matches_played
    ? ((statistics.matches_won / statistics.matches_played) * 100).toFixed(0)
    : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Profile header */}
      <div className="card p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center">
            {user.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={user.full_name}
                className="w-20 h-20 rounded-full"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-primary-100 flex items-center justify-center">
                <User className="w-10 h-10 text-primary-600" />
              </div>
            )}
            <div className="ml-6">
              {editing ? (
                <div className="flex items-center space-x-3">
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="input"
                  />
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="btn-primary btn-sm"
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    onClick={() => {
                      setEditing(false);
                      setFullName(user.full_name);
                    }}
                    className="btn-secondary btn-sm"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center">
                  <h1 className="text-2xl font-bold text-gray-900">
                    {user.full_name}
                  </h1>
                  <button
                    onClick={() => setEditing(true)}
                    className="ml-2 p-1 text-gray-400 hover:text-gray-600"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
              )}
              <p className="text-gray-500">{user.email}</p>
              <span className="inline-block mt-2 px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm capitalize">
                {user.role}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-6 text-center">
          <Trophy className="w-8 h-8 text-primary-600 mx-auto mb-2" />
          <p className="text-3xl font-bold text-gray-900">
            {statistics?.rating?.toFixed(0) || 1500}
          </p>
          <p className="text-sm text-gray-500">Rating</p>
        </div>
        <div className="card p-6 text-center">
          <TrendingUp className="w-8 h-8 text-green-600 mx-auto mb-2" />
          <p className="text-3xl font-bold text-gray-900">
            {statistics?.matches_won || 0}
          </p>
          <p className="text-sm text-gray-500">Wins</p>
        </div>
        <div className="card p-6 text-center">
          <Calendar className="w-8 h-8 text-blue-600 mx-auto mb-2" />
          <p className="text-3xl font-bold text-gray-900">
            {statistics?.matches_played || 0}
          </p>
          <p className="text-sm text-gray-500">Matches</p>
        </div>
        <div className="card p-6 text-center">
          <div className="w-8 h-8 flex items-center justify-center mx-auto mb-2 text-2xl">
            📊
          </div>
          <p className="text-3xl font-bold text-gray-900">{winRate}%</p>
          <p className="text-sm text-gray-500">Win Rate</p>
        </div>
      </div>

      {/* Detailed stats */}
      <div className="card">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Statistics</h2>
        </div>
        <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <p className="text-sm text-gray-500">Points Scored</p>
            <p className="text-xl font-bold text-gray-900">
              {statistics?.points_scored || 0}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Points Conceded</p>
            <p className="text-xl font-bold text-gray-900">
              {statistics?.points_conceded || 0}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Current Streak</p>
            <p className="text-xl font-bold text-gray-900">
              {statistics?.win_streak || 0}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Best Streak</p>
            <p className="text-xl font-bold text-gray-900">
              {statistics?.best_win_streak || 0}
            </p>
          </div>
        </div>
      </div>

      {/* Recent matches */}
      <div className="card">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Recent Matches</h2>
        </div>
        {loading ? (
          <div className="p-6 flex justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
          </div>
        ) : recentMatches.length === 0 ? (
          <div className="p-6 text-center text-gray-500">No matches yet</div>
        ) : (
          <div className="divide-y divide-gray-200">
            {recentMatches.map((match) => {
              const matchWithResult = match as Match & {
                won: boolean;
                playerTeam: 'A' | 'B';
              };
              return (
                <div key={match.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <span
                        className={clsx(
                          'px-3 py-1 rounded-full text-sm font-medium',
                          matchWithResult.won
                            ? 'bg-green-100 text-green-700'
                            : 'bg-red-100 text-red-700'
                        )}
                      >
                        {matchWithResult.won ? 'WIN' : 'LOSS'}
                      </span>
                      <span className="ml-4 text-gray-900">
                        {match.team_a_score} - {match.team_b_score}
                      </span>
                    </div>
                    <span className="text-sm text-gray-500">
                      Court {match.court_number}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Account info */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Account</h2>
        <div className="space-y-4 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">Email</span>
            <span className="text-gray-900">{user.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Member since</span>
            <span className="text-gray-900">
              {format(new Date(user.created_at), 'MMMM yyyy')}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Role</span>
            <span className="text-gray-900 capitalize">{user.role}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
