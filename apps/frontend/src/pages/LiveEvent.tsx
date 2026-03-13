/**
 * Live Event Management Page
 *
 * Real-time event management UI with:
 * - Round indicator
 * - Court cards with match info
 * - Bench section
 * - Player sidebar with attendance
 */

import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { eventsApi, roundsApi, matchesApi } from '../services/api';
import { Event, EventPlayer, Round, Match } from '../types';
import {
  Play,
  Users,
  CheckCircle,
  XCircle,
  RefreshCw,
  StopCircle,
} from 'lucide-react';
import clsx from 'clsx';

// Court Card Component
function CourtCard({
  match,
  onScoreSubmit,
}: {
  match: Match;
  onScoreSubmit: (matchId: string, teamAScore: number, teamBScore: number) => void;
}) {
  const [showScoreModal, setShowScoreModal] = useState(false);
  const [teamAScore, setTeamAScore] = useState(match.team_a_score || 0);
  const [teamBScore, setTeamBScore] = useState(match.team_b_score || 0);

  const handleSubmit = () => {
    onScoreSubmit(match.id, teamAScore, teamBScore);
    setShowScoreModal(false);
  };

  const isCompleted = match.status === 'completed';

  return (
    <div className="card overflow-hidden">
      {/* Court header */}
      <div
        className={clsx(
          'px-4 py-2 text-center font-semibold',
          isCompleted ? 'bg-gray-100 text-gray-700' : 'bg-primary-600 text-white'
        )}
      >
        Court {match.court_number}
        {isCompleted && ' - Completed'}
      </div>

      {/* Court content */}
      <div className="p-4 bg-court-green relative">
        {/* Court lines visual */}
        <div className="absolute inset-4 border-2 border-white/30 rounded" />
        <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-white/30 -translate-y-1/2" />

        <div className="relative grid grid-cols-2 gap-4">
          {/* Team A */}
          <div className="space-y-2">
            <div className="text-white text-xs font-semibold uppercase tracking-wide opacity-70">
              Team A
            </div>
            <div className="bg-white/20 backdrop-blur rounded-lg p-3 space-y-2">
              <div className="flex items-center">
                <div className="w-8 h-8 rounded-full bg-white/30 flex items-center justify-center text-white font-medium">
                  {match.team_a_player1?.full_name?.charAt(0)}
                </div>
                <span className="ml-2 text-white text-sm font-medium truncate">
                  {match.team_a_player1?.full_name}
                </span>
              </div>
              {match.team_a_player2 && (
                <div className="flex items-center">
                  <div className="w-8 h-8 rounded-full bg-white/30 flex items-center justify-center text-white font-medium">
                    {match.team_a_player2?.full_name?.charAt(0)}
                  </div>
                  <span className="ml-2 text-white text-sm font-medium truncate">
                    {match.team_a_player2?.full_name}
                  </span>
                </div>
              )}
            </div>
            {isCompleted && (
              <div
                className={clsx(
                  'text-center py-2 rounded-lg text-2xl font-bold',
                  match.winner_team === 'A'
                    ? 'bg-green-500 text-white'
                    : 'bg-white/20 text-white'
                )}
              >
                {match.team_a_score}
              </div>
            )}
          </div>

          {/* Team B */}
          <div className="space-y-2">
            <div className="text-white text-xs font-semibold uppercase tracking-wide opacity-70">
              Team B
            </div>
            <div className="bg-white/20 backdrop-blur rounded-lg p-3 space-y-2">
              <div className="flex items-center">
                <div className="w-8 h-8 rounded-full bg-white/30 flex items-center justify-center text-white font-medium">
                  {match.team_b_player1?.full_name?.charAt(0)}
                </div>
                <span className="ml-2 text-white text-sm font-medium truncate">
                  {match.team_b_player1?.full_name}
                </span>
              </div>
              {match.team_b_player2 && (
                <div className="flex items-center">
                  <div className="w-8 h-8 rounded-full bg-white/30 flex items-center justify-center text-white font-medium">
                    {match.team_b_player2?.full_name?.charAt(0)}
                  </div>
                  <span className="ml-2 text-white text-sm font-medium truncate">
                    {match.team_b_player2?.full_name}
                  </span>
                </div>
              )}
            </div>
            {isCompleted && (
              <div
                className={clsx(
                  'text-center py-2 rounded-lg text-2xl font-bold',
                  match.winner_team === 'B'
                    ? 'bg-green-500 text-white'
                    : 'bg-white/20 text-white'
                )}
              >
                {match.team_b_score}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Score entry */}
      {!isCompleted && (
        <div className="p-4 bg-gray-50 border-t border-gray-200">
          <button
            onClick={() => setShowScoreModal(true)}
            className="btn-primary w-full"
          >
            Enter Score
          </button>
        </div>
      )}

      {/* Score Modal */}
      {showScoreModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Enter Match Score
            </h3>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Team A
                </label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={teamAScore}
                  onChange={(e) => setTeamAScore(parseInt(e.target.value) || 0)}
                  className="input text-center text-2xl font-bold"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Team B
                </label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={teamBScore}
                  onChange={(e) => setTeamBScore(parseInt(e.target.value) || 0)}
                  className="input text-center text-2xl font-bold"
                />
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowScoreModal(false)}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={teamAScore === teamBScore}
                className="btn-primary flex-1"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Main Live Event Component
export default function LiveEvent() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [event, setEvent] = useState<Event | null>(null);
  const [players, setPlayers] = useState<EventPlayer[]>([]);
  const [currentRound, setCurrentRound] = useState<Round | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (id) loadEventData();
  }, [id]);

  const loadEventData = async () => {
    try {
      const eventRes = await eventsApi.get(id!);
      setEvent(eventRes.event as Event);
      setPlayers((eventRes.event as Event & { players: EventPlayer[] }).players || []);

      // Load rounds
      const roundsRes = await roundsApi.list(id!);
      const rounds = roundsRes.rounds as Round[];
      const activeRound = rounds.find((r) => r.status === 'active');
      setCurrentRound(activeRound || null);
    } catch (error) {
      console.error('Failed to load event:', error);
      navigate('/events');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateRound = async () => {
    setGenerating(true);
    try {
      const res = await roundsApi.generate(id!);
      setCurrentRound(res.round as Round);
      await loadEventData();
    } catch (error) {
      console.error('Failed to generate round:', error);
      alert('Failed to generate round. Make sure there are enough present players.');
    } finally {
      setGenerating(false);
    }
  };

  const handleScoreSubmit = async (
    matchId: string,
    teamAScore: number,
    teamBScore: number
  ) => {
    try {
      await matchesApi.submitScore(matchId, teamAScore, teamBScore);
      await loadEventData();
    } catch (error) {
      console.error('Failed to submit score:', error);
    }
  };

  const handleToggleAttendance = async (playerId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'present' ? 'not_present' : 'present';
    try {
      await eventsApi.updateAttendance(id!, playerId, newStatus);
      await loadEventData();
    } catch (error) {
      console.error('Failed to update attendance:', error);
    }
  };

  const handleEndEvent = async () => {
    if (!confirm('Are you sure you want to end this event?')) return;

    try {
      await eventsApi.end(id!);
      navigate(`/events/${id}`);
    } catch (error) {
      console.error('Failed to end event:', error);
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

  const presentPlayers = players.filter(
    (p) => p.status === 'approved' && p.attendance === 'present'
  );
  const matches = currentRound?.matches || [];
  const benchPlayers = currentRound?.bench_players || [];
  const allMatchesComplete = matches.every((m) => m.status === 'completed');

  return (
    <div className="flex h-[calc(100vh-8rem)]">
      {/* Main content */}
      <div className="flex-1 overflow-auto p-4 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{event.title}</h1>
            <div className="flex items-center mt-1 space-x-4">
              <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                Live
              </span>
              {currentRound && (
                <span className="text-gray-600">
                  Round {currentRound.round_number}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {!currentRound || allMatchesComplete ? (
              <button
                onClick={handleGenerateRound}
                disabled={generating || presentPlayers.length < 4}
                className="btn-primary"
              >
                {generating ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    {currentRound ? 'Generate Next Round' : 'Generate First Round'}
                  </>
                )}
              </button>
            ) : (
              <span className="text-sm text-gray-500">
                Complete all matches to generate next round
              </span>
            )}

            <button onClick={handleEndEvent} className="btn-danger">
              <StopCircle className="w-4 h-4 mr-2" />
              End Event
            </button>
          </div>
        </div>

        {/* Court cards */}
        {matches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {matches.map((match) => (
              <CourtCard
                key={match.id}
                match={match}
                onScoreSubmit={handleScoreSubmit}
              />
            ))}
          </div>
        ) : (
          <div className="card p-12 text-center">
            <Play className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900">No active round</h3>
            <p className="text-gray-500 mt-1">
              Click "Generate First Round" to start matches
            </p>
          </div>
        )}

        {/* Bench section */}
        {benchPlayers.length > 0 && (
          <div className="card p-4">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
              <Users className="w-5 h-5 mr-2" />
              Bench ({benchPlayers.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              {benchPlayers.map((bp) => (
                <span
                  key={bp.player.id}
                  className="px-3 py-1.5 bg-yellow-100 text-yellow-800 rounded-full text-sm"
                >
                  {bp.player.full_name}
                </span>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Benched players get priority in the next round
            </p>
          </div>
        )}
      </div>

      {/* Player sidebar */}
      <div className="w-80 bg-white border-l border-gray-200 overflow-auto">
        <div className="p-4 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900">
            Players ({presentPlayers.length} present)
          </h2>
        </div>
        <div className="divide-y divide-gray-100">
          {players
            .filter((p) => p.status === 'approved')
            .map((player) => (
              <div key={player.id} className="p-3 flex items-center">
                <button
                  onClick={() =>
                    handleToggleAttendance(player.player_id, player.attendance)
                  }
                  className={clsx(
                    'w-8 h-8 rounded-full flex items-center justify-center transition-colors',
                    player.attendance === 'present'
                      ? 'bg-green-100 text-green-600 hover:bg-green-200'
                      : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                  )}
                >
                  {player.attendance === 'present' ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    <XCircle className="w-5 h-5" />
                  )}
                </button>
                <div className="ml-3 flex-1 min-w-0">
                  <p
                    className={clsx(
                      'text-sm font-medium truncate',
                      player.attendance === 'present'
                        ? 'text-gray-900'
                        : 'text-gray-400'
                    )}
                  >
                    {player.player?.full_name}
                  </p>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
