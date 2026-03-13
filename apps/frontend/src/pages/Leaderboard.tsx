/**
 * Leaderboard Page
 */

import { useEffect, useState } from 'react';
import { playersApi } from '../services/api';
import { LeaderboardEntry } from '../types';
import { useAuthStore } from '../stores/authStore';
import { Trophy, TrendingUp, Target } from 'lucide-react';
import clsx from 'clsx';

export default function Leaderboard() {
  const { user } = useAuthStore();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLeaderboard();
  }, []);

  const loadLeaderboard = async () => {
    try {
      const res = await playersApi.leaderboard(100);
      setLeaderboard(res.leaderboard as LeaderboardEntry[]);
    } catch (error) {
      console.error('Failed to load leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRankBadge = (rank: number) => {
    switch (rank) {
      case 1:
        return (
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-yellow-300 to-yellow-500 flex items-center justify-center shadow-lg">
            <Trophy className="w-5 h-5 text-white" />
          </div>
        );
      case 2:
        return (
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-300 to-gray-400 flex items-center justify-center shadow">
            <span className="text-white font-bold">2</span>
          </div>
        );
      case 3:
        return (
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-300 to-orange-500 flex items-center justify-center shadow">
            <span className="text-white font-bold">3</span>
          </div>
        );
      default:
        return (
          <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
            <span className="text-gray-600 font-medium">{rank}</span>
          </div>
        );
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    );
  }

  const userRank = leaderboard.find((e) => e.player.id === user?.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Leaderboard</h1>
        <p className="text-gray-600 mt-1">Top players ranked by rating</p>
      </div>

      {/* User's rank card */}
      {userRank && (
        <div className="card p-6 bg-gradient-to-r from-primary-500 to-primary-600">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center">
                <span className="text-white text-2xl font-bold">
                  #{userRank.rank}
                </span>
              </div>
              <div className="ml-4">
                <p className="text-white/80 text-sm">Your Position</p>
                <p className="text-white text-2xl font-bold">
                  {userRank.rating.toFixed(0)} rating
                </p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-6 text-center">
              <div>
                <p className="text-white/80 text-sm">Wins</p>
                <p className="text-white text-xl font-bold">
                  {userRank.matches_won}
                </p>
              </div>
              <div>
                <p className="text-white/80 text-sm">Losses</p>
                <p className="text-white text-xl font-bold">
                  {userRank.matches_lost}
                </p>
              </div>
              <div>
                <p className="text-white/80 text-sm">Win Rate</p>
                <p className="text-white text-xl font-bold">
                  {userRank.matches_played
                    ? ((userRank.matches_won / userRank.matches_played) * 100).toFixed(0)
                    : 0}
                  %
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Top 3 podium */}
      {leaderboard.length >= 3 && (
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[1, 0, 2].map((idx) => {
            const entry = leaderboard[idx];
            if (!entry) return null;

            return (
              <div
                key={entry.player.id}
                className={clsx(
                  'card p-6 text-center',
                  idx === 0 && 'bg-gradient-to-b from-yellow-50 to-white border-yellow-200'
                )}
              >
                <div className="mx-auto mb-3">{getRankBadge(entry.rank)}</div>
                <h3 className="font-semibold text-gray-900">
                  {entry.player.full_name}
                </h3>
                <p className="text-2xl font-bold text-primary-600 mt-2">
                  {entry.rating.toFixed(0)}
                </p>
                <div className="flex justify-center space-x-4 mt-3 text-sm text-gray-500">
                  <span className="flex items-center">
                    <TrendingUp className="w-4 h-4 mr-1 text-green-500" />
                    {entry.matches_won}W
                  </span>
                  <span className="flex items-center">
                    <Target className="w-4 h-4 mr-1 text-gray-400" />
                    {entry.matches_played}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full leaderboard */}
      <div className="card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Rank
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Player
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Rating
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                W-L
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Win Rate
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Streak
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {leaderboard.map((entry) => (
              <tr
                key={entry.player.id}
                className={clsx(
                  'hover:bg-gray-50 transition-colors',
                  entry.player.id === user?.id && 'bg-primary-50'
                )}
              >
                <td className="px-6 py-4">{getRankBadge(entry.rank)}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center">
                    {entry.player.avatar_url ? (
                      <img
                        src={entry.player.avatar_url}
                        alt={entry.player.full_name}
                        className="w-10 h-10 rounded-full"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                        <span className="text-primary-700 font-medium">
                          {entry.player.full_name?.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div className="ml-3">
                      <p className="font-medium text-gray-900">
                        {entry.player.full_name}
                        {entry.player.id === user?.id && (
                          <span className="ml-2 text-xs text-primary-600">(You)</span>
                        )}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-center">
                  <span className="text-lg font-bold text-gray-900">
                    {entry.rating.toFixed(0)}
                  </span>
                </td>
                <td className="px-6 py-4 text-center text-gray-600">
                  <span className="text-green-600">{entry.matches_won}</span>
                  {' - '}
                  <span className="text-red-600">{entry.matches_lost}</span>
                </td>
                <td className="px-6 py-4 text-center text-gray-600">
                  {entry.matches_played
                    ? ((entry.matches_won / entry.matches_played) * 100).toFixed(0)
                    : 0}
                  %
                </td>
                <td className="px-6 py-4 text-center">
                  {entry.win_streak > 0 && (
                    <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded-full text-sm">
                      {entry.win_streak} 🔥
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {leaderboard.length === 0 && (
          <div className="p-12 text-center">
            <Trophy className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900">No rankings yet</h3>
            <p className="text-gray-500 mt-1">
              Play some matches to appear on the leaderboard!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
