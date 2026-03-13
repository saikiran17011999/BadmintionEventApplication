-- Badminton Matchmaker Database Schema
-- Supabase (PostgreSQL)

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- ENUM TYPES
-- ============================================

CREATE TYPE user_role AS ENUM ('admin', 'organiser', 'player');
CREATE TYPE event_status AS ENUM ('draft', 'published', 'active', 'completed', 'cancelled');
CREATE TYPE match_type AS ENUM ('singles', 'doubles');
CREATE TYPE player_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE attendance_status AS ENUM ('present', 'not_present', 'unknown');

-- ============================================
-- USERS TABLE (extends Supabase auth.users)
-- ============================================

CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    avatar_url TEXT,
    role user_role DEFAULT 'player',
    phone VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for role-based queries
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_email ON profiles(email);

-- ============================================
-- EVENTS TABLE
-- ============================================

CREATE TABLE events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organiser_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    location VARCHAR(500),
    event_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME,
    max_players INTEGER NOT NULL DEFAULT 20,
    num_courts INTEGER NOT NULL DEFAULT 2,
    match_type match_type NOT NULL DEFAULT 'doubles',
    status event_status DEFAULT 'draft',
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for event queries
CREATE INDEX idx_events_organiser ON events(organiser_id);
CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_events_date ON events(event_date);
CREATE INDEX idx_events_status_date ON events(status, event_date);

-- ============================================
-- EVENT PLAYERS (Join Table)
-- ============================================

CREATE TABLE event_players (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    player_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    status player_status DEFAULT 'pending',
    attendance attendance_status DEFAULT 'unknown',
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(event_id, player_id)
);

-- Indexes for event_players
CREATE INDEX idx_event_players_event ON event_players(event_id);
CREATE INDEX idx_event_players_player ON event_players(player_id);
CREATE INDEX idx_event_players_attendance ON event_players(event_id, attendance);

-- ============================================
-- PLAYER STATISTICS
-- ============================================

CREATE TABLE player_statistics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    rating DECIMAL(10, 2) DEFAULT 1500.00,
    matches_played INTEGER DEFAULT 0,
    matches_won INTEGER DEFAULT 0,
    matches_lost INTEGER DEFAULT 0,
    points_scored INTEGER DEFAULT 0,
    points_conceded INTEGER DEFAULT 0,
    win_streak INTEGER DEFAULT 0,
    best_win_streak INTEGER DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(player_id)
);

-- Index for leaderboard queries
CREATE INDEX idx_player_statistics_rating ON player_statistics(rating DESC);

-- ============================================
-- EVENT PLAYER STATISTICS (per-event stats)
-- ============================================

CREATE TABLE event_player_statistics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    player_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    matches_played INTEGER DEFAULT 0,
    matches_won INTEGER DEFAULT 0,
    points_scored INTEGER DEFAULT 0,
    points_conceded INTEGER DEFAULT 0,
    bench_count INTEGER DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(event_id, player_id)
);

CREATE INDEX idx_event_player_stats ON event_player_statistics(event_id, player_id);

-- ============================================
-- ROUNDS TABLE
-- ============================================

CREATE TABLE rounds (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    round_number INTEGER NOT NULL,
    status VARCHAR(50) DEFAULT 'active',
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(event_id, round_number)
);

CREATE INDEX idx_rounds_event ON rounds(event_id);

-- ============================================
-- MATCHES TABLE
-- ============================================

CREATE TABLE matches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    round_id UUID NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    court_number INTEGER NOT NULL,
    match_type match_type NOT NULL,
    team_a_player1_id UUID NOT NULL REFERENCES profiles(id),
    team_a_player2_id UUID REFERENCES profiles(id), -- NULL for singles
    team_b_player1_id UUID NOT NULL REFERENCES profiles(id),
    team_b_player2_id UUID REFERENCES profiles(id), -- NULL for singles
    team_a_score INTEGER,
    team_b_score INTEGER,
    winner_team CHAR(1), -- 'A' or 'B'
    status VARCHAR(50) DEFAULT 'pending',
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_matches_round ON matches(round_id);
CREATE INDEX idx_matches_event ON matches(event_id);
CREATE INDEX idx_matches_court ON matches(round_id, court_number);

-- ============================================
-- BENCH PLAYERS (per round)
-- ============================================

CREATE TABLE bench_players (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    round_id UUID NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
    player_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    priority INTEGER DEFAULT 0, -- Higher = gets picked first next round
    UNIQUE(round_id, player_id)
);

CREATE INDEX idx_bench_round ON bench_players(round_id);

-- ============================================
-- MATCH HISTORY (for algorithm optimization)
-- ============================================

CREATE TABLE match_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    player1_id UUID NOT NULL REFERENCES profiles(id),
    player2_id UUID NOT NULL REFERENCES profiles(id),
    played_as_teammates BOOLEAN DEFAULT FALSE,
    played_as_opponents BOOLEAN DEFAULT FALSE,
    times_together INTEGER DEFAULT 0,
    times_against INTEGER DEFAULT 0,
    last_played_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_match_history_event ON match_history(event_id);
CREATE INDEX idx_match_history_players ON match_history(player1_id, player2_id);

-- ============================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_statistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_player_statistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE bench_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_history ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view all profiles" ON profiles
    FOR SELECT USING (true);

CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);

-- Events policies
CREATE POLICY "Anyone can view published events" ON events
    FOR SELECT USING (status IN ('published', 'active', 'completed'));

CREATE POLICY "Organisers can manage own events" ON events
    FOR ALL USING (organiser_id = auth.uid());

CREATE POLICY "Admins can manage all events" ON events
    FOR ALL USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
    );

-- Event players policies
CREATE POLICY "Players can view event participants" ON event_players
    FOR SELECT USING (true);

CREATE POLICY "Players can join events" ON event_players
    FOR INSERT WITH CHECK (player_id = auth.uid());

CREATE POLICY "Organisers can manage event players" ON event_players
    FOR ALL USING (
        EXISTS (SELECT 1 FROM events WHERE id = event_id AND organiser_id = auth.uid())
    );

-- Statistics policies
CREATE POLICY "Anyone can view statistics" ON player_statistics
    FOR SELECT USING (true);

CREATE POLICY "Anyone can view event statistics" ON event_player_statistics
    FOR SELECT USING (true);

-- Matches policies
CREATE POLICY "Anyone can view matches" ON matches
    FOR SELECT USING (true);

CREATE POLICY "Organisers can manage matches" ON matches
    FOR ALL USING (
        EXISTS (SELECT 1 FROM events WHERE id = event_id AND organiser_id = auth.uid())
    );

-- ============================================
-- FUNCTIONS
-- ============================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_events_updated_at
    BEFORE UPDATE ON events
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_player_statistics_updated_at
    BEFORE UPDATE ON player_statistics
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Function to create player statistics on profile creation
CREATE OR REPLACE FUNCTION create_player_statistics()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO player_statistics (player_id)
    VALUES (NEW.id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER create_stats_on_profile
    AFTER INSERT ON profiles
    FOR EACH ROW EXECUTE FUNCTION create_player_statistics();

-- Function to handle profile creation from auth
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO profiles (id, email, full_name, avatar_url)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.raw_user_meta_data->>'avatar_url'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();
