# Badminton Matchmaker

A production-quality SaaS application for organizing badminton events and automatically generating fair matches.

## Features

- **Event Management**: Create and manage badminton events (Meetup-style)
- **Smart Matchmaking**: Balanced match generation based on player ratings
- **Live Event Control**: Real-time court management with score entry
- **Player Rankings**: ELO-based rating system with leaderboards
- **Role-Based Access**: Admin, Organiser, and Player roles

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, TailwindCSS, Vite |
| Backend | Node.js, Express.js |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth |
| Deployment | Railway |

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      UI LAYER (React)                        │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                    API LAYER (Express)                       │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│              BUSINESS LOGIC LAYER (Modules)                  │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│              ALGORITHM LAYER (Swappable)                     │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│              DATABASE LAYER (Supabase)                       │
└─────────────────────────────────────────────────────────────┘
```

## Quick Start

### Prerequisites

- Node.js 20+
- npm or yarn
- Supabase account

### Installation

```bash
# Clone the repository
git clone https://github.com/your-org/badminton-matchmaker.git
cd badminton-matchmaker

# Install backend dependencies
cd apps/backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### Configuration

1. Create a Supabase project
2. Run `/database/schema.sql` in Supabase SQL Editor
3. Create `.env` files:

**Backend (.env)**
```env
NODE_ENV=development
PORT=3000
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-key
CORS_ORIGINS=http://localhost:5173
```

**Frontend (.env)**
```env
VITE_API_URL=http://localhost:3000/api
```

### Running Locally

```bash
# Terminal 1: Backend
cd apps/backend
npm run dev

# Terminal 2: Frontend
cd apps/frontend
npm run dev
```

Visit http://localhost:5173

## Project Structure

```
/badminton-matchmaker
├── /apps
│   ├── /frontend          # React application
│   └── /backend           # Express API server
│
├── /modules               # Business logic modules
│   ├── /auth-system
│   ├── /event-system
│   ├── /player-system
│   ├── /matchmaking-system
│   ├── /ranking-system
│   ├── /round-system
│   └── /score-system
│
├── /algorithms            # Swappable algorithms
│   ├── /matchmaking
│   │   ├── balanced-doubles.ts
│   │   ├── balanced-singles.ts
│   │   └── random-matchmaking.ts
│   └── /ranking
│       ├── elo-ranking.ts
│       └── simple-rating.ts
│
├── /database
│   ├── schema.sql
│   └── /migrations
│
└── /docs
    ├── architecture.md
    ├── database.md
    ├── algorithms.md
    ├── api.md
    └── deployment.md
```

## Key Concepts

### Swappable Algorithms

Algorithms are completely isolated and can be changed without modifying other code:

```typescript
// Use different matchmaking algorithms
const result = generateMatches('balanced-doubles', input);
const result = generateMatches('random', input);
```

### Module Independence

Each module is self-contained with its own:
- Types/interfaces
- Service functions
- Documentation (README.md)

### User Roles

| Role | Capabilities |
|------|-------------|
| Admin | Full system access, manage users |
| Organiser | Create events, manage matches |
| Player | Join events, view matches |

## Documentation

- [Architecture](/docs/architecture.md)
- [Database Schema](/docs/database.md)
- [API Reference](/docs/api.md)
- [Algorithms](/docs/algorithms.md)
- [Deployment](/docs/deployment.md)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - see LICENSE file for details.
