# Database Documentation

## Overview

Badminton Matchmaker uses Supabase (PostgreSQL) with Row Level Security (RLS) for data access control.

## Entity Relationship Diagram

```
┌─────────────┐       ┌─────────────┐
│   profiles  │──1:N──│   events    │
│  (users)    │       │             │
└─────────────┘       └─────────────┘
      │                     │
      │                     │
     1:1                   1:N
      │                     │
      ▼                     ▼
┌─────────────┐       ┌─────────────┐
│   player    │       │   event     │
│ statistics  │       │  players    │
└─────────────┘       └─────────────┘
                            │
                           1:N
                            │
                            ▼
                      ┌─────────────┐
                      │   rounds    │
                      └─────────────┘
                            │
                           1:N
                            │
                            ▼
                      ┌─────────────┐
                      │   matches   │
                      └─────────────┘
```

## Tables

### profiles
Extends Supabase auth.users with additional user data.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key (from auth.users) |
| email | VARCHAR(255) | User email |
| full_name | VARCHAR(255) | Display name |
| avatar_url | TEXT | Profile picture URL |
| role | user_role | admin, organiser, player |
| phone | VARCHAR(50) | Contact number |
| created_at | TIMESTAMP | Account creation time |

### events
Badminton events created by organisers.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| organiser_id | UUID | References profiles |
| title | VARCHAR(255) | Event name |
| description | TEXT | Event details |
| location | VARCHAR(500) | Venue |
| event_date | DATE | When the event occurs |
| start_time | TIME | Start time |
| end_time | TIME | End time (optional) |
| max_players | INTEGER | Player limit |
| num_courts | INTEGER | Available courts |
| match_type | match_type | singles or doubles |
| status | event_status | draft, published, active, completed |

### event_players
Join table linking players to events.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| event_id | UUID | References events |
| player_id | UUID | References profiles |
| status | player_status | pending, approved, rejected |
| attendance | attendance_status | present, not_present |
| joined_at | TIMESTAMP | When player joined |

### player_statistics
Global player statistics.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| player_id | UUID | References profiles |
| rating | DECIMAL | Current ELO rating |
| matches_played | INTEGER | Total matches |
| matches_won | INTEGER | Wins |
| matches_lost | INTEGER | Losses |
| points_scored | INTEGER | Total points scored |
| points_conceded | INTEGER | Total points against |
| win_streak | INTEGER | Current streak |
| best_win_streak | INTEGER | Best ever streak |

### rounds
Individual rounds within an event.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| event_id | UUID | References events |
| round_number | INTEGER | 1, 2, 3, etc. |
| status | VARCHAR | active, completed |
| started_at | TIMESTAMP | Round start time |
| completed_at | TIMESTAMP | Round end time |

### matches
Individual matches within a round.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| round_id | UUID | References rounds |
| event_id | UUID | References events |
| court_number | INTEGER | Which court |
| match_type | match_type | singles or doubles |
| team_a_player1_id | UUID | First player team A |
| team_a_player2_id | UUID | Second player team A (doubles) |
| team_b_player1_id | UUID | First player team B |
| team_b_player2_id | UUID | Second player team B (doubles) |
| team_a_score | INTEGER | Team A final score |
| team_b_score | INTEGER | Team B final score |
| winner_team | CHAR(1) | 'A' or 'B' |
| status | VARCHAR | pending, completed |

### match_history
Tracks player pairing history for algorithm optimization.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| event_id | UUID | References events |
| player1_id | UUID | First player |
| player2_id | UUID | Second player |
| times_together | INTEGER | Played as teammates |
| times_against | INTEGER | Played as opponents |

## Row Level Security

### profiles
- Anyone can view profiles
- Users can only update their own profile

### events
- Anyone can view published/active events
- Organisers can manage their own events
- Admins can manage all events

### event_players
- Anyone can view participants
- Players can join events themselves
- Organisers can manage their event's players

### matches
- Anyone can view matches
- Only event organisers can create/update matches

## Indexes

Performance-optimized indexes for common queries:

```sql
-- Profile lookups
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_email ON profiles(email);

-- Event queries
CREATE INDEX idx_events_organiser ON events(organiser_id);
CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_events_date ON events(event_date);
CREATE INDEX idx_events_status_date ON events(status, event_date);

-- Leaderboard
CREATE INDEX idx_player_statistics_rating ON player_statistics(rating DESC);
```

## Migrations

Migrations are stored in `/database/migrations/` and should be run in order.

```bash
# Apply migrations
supabase db push

# Generate new migration
supabase db diff -f migration_name
```
