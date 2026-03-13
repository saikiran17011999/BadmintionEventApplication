# Badminton Matchmaker - System Architecture

## Overview

Badminton Matchmaker is a production-quality SaaS application designed with a layered, modular architecture that ensures maintainability, scalability, and clear separation of concerns.

## Architecture Layers

```
┌─────────────────────────────────────────────────────────────┐
│                      UI LAYER                                │
│  React 18 + TailwindCSS + Vite                              │
│  Components: EventCard, CourtCard, PlayerList, Leaderboard  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      API LAYER                               │
│  Express.js REST API                                         │
│  Routes: /auth, /events, /rounds, /matches, /players        │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                 BUSINESS LOGIC LAYER                         │
│  Modules: auth-system, event-system, player-system,         │
│           matchmaking-system, ranking-system, round-system  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   ALGORITHM LAYER                            │
│  /algorithms/matchmaking: balanced-doubles, balanced-singles│
│  /algorithms/ranking: elo-ranking, simple-rating            │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   DATABASE LAYER                             │
│  Supabase (PostgreSQL)                                       │
│  Tables: users, profiles, events, matches, scores, etc.     │
└─────────────────────────────────────────────────────────────┘
```

## Module Dependencies

```
auth-system ─────────────────────────────────────────┐
                                                      │
player-system ──────────┬─────────────────────────────┤
                        │                             │
event-system ───────────┼─────────────────────────────┤
                        │                             │
round-system ───────────┤                             ├──▶ Database Layer
                        │                             │
matchmaking-system ─────┼──▶ Algorithm Layer ─────────┤
                        │                             │
ranking-system ─────────┼──▶ Algorithm Layer ─────────┤
                        │                             │
score-system ───────────┴─────────────────────────────┘
```

## Key Design Principles

### 1. Algorithm Isolation
All algorithms are completely isolated in `/algorithms`. The business logic modules load algorithms dynamically, allowing hot-swapping without code changes elsewhere.

### 2. Module Independence
Each module in `/modules` is self-contained with:
- Its own types/interfaces
- Service functions
- README documentation
- No direct dependencies on other modules (communicate via interfaces)

### 3. Interface-Driven Design
Modules communicate through well-defined interfaces. For example:
- `matchmaking-system` receives a `Player[]` and returns `CourtAssignment[]`
- The source of players (event-system) and destination (round-system) are decoupled

### 4. Horizontal Scalability
- Stateless API design
- Connection pooling for database
- Redis-ready for session management (future)
- Event-driven architecture ready for WebSocket integration

## Data Flow Examples

### Match Generation Flow
```
1. Organiser clicks "Generate Round"
2. API Layer: POST /rounds/generate
3. Business Logic: round-system.createRound()
4. Business Logic: matchmaking-system.generateRound()
5. Algorithm Layer: balanced-doubles.generateMatches()
6. Database Layer: Insert round and matches
7. Response: Court assignments returned to UI
```

### Score Submission Flow
```
1. Organiser enters match score
2. API Layer: POST /matches/:id/score
3. Business Logic: score-system.submitScore()
4. Business Logic: ranking-system.updateRatings()
5. Algorithm Layer: elo-ranking.calculateNewRatings()
6. Database Layer: Update match and player_statistics
7. Response: Updated leaderboard data
```

## Security Architecture

- **Authentication**: Supabase Auth with JWT tokens
- **Authorization**: Role-based (Admin, Organiser, Player)
- **Row Level Security**: PostgreSQL RLS policies
- **API Security**: Rate limiting, input validation, CORS

## Scalability Targets

- **Concurrent Users**: 100-1,000
- **Events**: 10,000+
- **Matches per Event**: 1,000+
- **Response Time**: <200ms p95
