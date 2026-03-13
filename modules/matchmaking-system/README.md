# Matchmaking System

## Purpose

The matchmaking system generates fair and balanced matches for badminton events. It coordinates between the event system, algorithm layer, and round system to create court assignments.

## Key Features

- Swappable algorithms (balanced, random, etc.)
- Bench player prioritization
- Match history tracking to avoid repeat matchups
- Support for singles and doubles

## Inputs

```typescript
interface MatchmakingInput {
  players: Player[];        // Available players with ratings
  numCourts: number;        // Courts available for play
  matchType: 'singles' | 'doubles';
  matchHistory: MatchHistory[];  // Previous matchups in this event
  roundNumber: number;
}
```

## Outputs

```typescript
interface MatchmakingOutput {
  courts: CourtAssignment[];  // Who plays on each court
  benchPlayers: Player[];     // Players sitting out this round
  algorithmMetadata?: {
    balanceScore: number;     // How balanced the matchups are
    diversityScore: number;   // How varied the matchups are
    executionTimeMs: number;
  };
}
```

## How to Use

```typescript
import { generateMatches } from '@algorithms/matchmaking';

const result = generateMatches('balanced-doubles', {
  players: presentPlayers,
  numCourts: event.numCourts,
  matchType: 'doubles',
  matchHistory: [],
  roundNumber: 1,
});
```

## How to Modify

### Add a New Algorithm

1. Create a new file in `/algorithms/matchmaking/` (e.g., `skill-based.ts`)
2. Implement the `MatchmakingAlgorithm` interface
3. Register it in `/algorithms/matchmaking/index.ts`

```typescript
// my-algorithm.ts
export const myAlgorithm: MatchmakingAlgorithm = {
  name: 'my-algorithm',
  description: 'My custom matchmaking logic',
  generateMatches: (input) => {
    // Your algorithm here
    return { courts: [], benchPlayers: [] };
  },
};
```

### Modify Existing Algorithm

- **Change balancing weights**: Edit `WEIGHT_*` constants in the algorithm file
- **Change bench selection**: Modify `selectBenchPlayers()` function
- **Add new criteria**: Update `scoreTeamPairing()` or `scoreMatch()` functions

## Architecture

```
matchmaking-system
├── Receives player list from event-system
├── Loads algorithm from /algorithms/matchmaking/
├── Generates matches using algorithm
├── Returns court assignments to round-system
└── Updates match history for next round
```

## Dependencies

- `/algorithms/matchmaking/*` - Algorithm implementations
- Event system - Provides player list
- Round system - Receives court assignments
