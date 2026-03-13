/**
 * Type Definitions
 *
 * Shared types for the frontend application.
 */

export type UserRole = 'admin' | 'organiser' | 'player';
export type EventStatus = 'draft' | 'published' | 'active' | 'completed' | 'cancelled';
export type MatchType = 'singles' | 'doubles';
export type AttendanceStatus = 'present' | 'not_present' | 'unknown';

export interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  role: UserRole;
  phone?: string;
  created_at: string;
}

export interface PlayerStatistics {
  player_id: string;
  rating: number;
  matches_played: number;
  matches_won: number;
  matches_lost: number;
  points_scored: number;
  points_conceded: number;
  win_streak: number;
  best_win_streak: number;
}

export interface Event {
  id: string;
  organiser_id: string;
  title: string;
  description?: string;
  location?: string;
  event_date: string;
  start_time: string;
  end_time?: string;
  max_players: number;
  num_courts: number;
  match_type: MatchType;
  status: EventStatus;
  created_at: string;
  organiser?: User;
  player_count?: { count: number }[];
}

export interface EventPlayer {
  id: string;
  event_id: string;
  player_id: string;
  status: 'pending' | 'approved' | 'rejected';
  attendance: AttendanceStatus;
  joined_at: string;
  player?: User;
}

export interface Round {
  id: string;
  event_id: string;
  round_number: number;
  status: 'active' | 'completed';
  started_at: string;
  completed_at?: string;
  matches?: Match[];
  bench_players?: { player: User }[];
}

export interface Match {
  id: string;
  round_id: string;
  event_id: string;
  court_number: number;
  match_type: MatchType;
  team_a_player1_id: string;
  team_a_player2_id?: string;
  team_b_player1_id: string;
  team_b_player2_id?: string;
  team_a_score?: number;
  team_b_score?: number;
  winner_team?: 'A' | 'B';
  status: 'pending' | 'in_progress' | 'completed';
  team_a_player1?: User;
  team_a_player2?: User;
  team_b_player1?: User;
  team_b_player2?: User;
}

export interface LeaderboardEntry {
  rank: number;
  rating: number;
  matches_played: number;
  matches_won: number;
  matches_lost: number;
  win_streak: number;
  player: User;
}

export interface CourtAssignment {
  courtNumber: number;
  teamA: {
    player1: { id: string; name: string };
    player2?: { id: string; name: string };
  };
  teamB: {
    player1: { id: string; name: string };
    player2?: { id: string; name: string };
  };
}
