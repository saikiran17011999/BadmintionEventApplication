# Algorithms Documentation

## Overview

The algorithm layer is completely isolated from the rest of the application. This allows algorithms to be swapped, modified, or extended without affecting other parts of the system.

## Directory Structure

```
/algorithms
├── /matchmaking
│   ├── types.ts              # Shared interfaces
│   ├── index.ts              # Algorithm registry
│   ├── balanced-doubles.ts   # Default doubles algorithm
│   ├── balanced-singles.ts   # Default singles algorithm
│   └── random-matchmaking.ts # Random assignment
│
└── /ranking
    ├── types.ts              # Shared interfaces
    ├── index.ts              # Algorithm registry
    ├── elo-ranking.ts        # ELO rating system
    └── simple-rating.ts      # Basic win/loss rating
```

---

## Matchmaking Algorithms

### Interface

Every matchmaking algorithm must implement:

```typescript
interface MatchmakingAlgorithm {
  name: string;
  description: string;
  generateMatches(input: MatchmakingInput): MatchmakingOutput;
}
```

### Balanced Doubles Algorithm

**File:** `balanced-doubles.ts`

**Goal:** Create fair doubles matches by:
1. Balancing team ratings (similar skill teams)
2. Avoiding repeat teammates
3. Avoiding repeat opponents
4. Prioritizing previously benched players

**How it works:**
1. Sort players by bench count (least benched first)
2. Generate all possible team pairings
3. Score each pairing based on rating compatibility
4. Greedily assign best teams to courts
5. Match teams with similar combined ratings

**Tuning Parameters:**
```typescript
WEIGHT_RATING_BALANCE = 1.0   // How much to value similar ratings
WEIGHT_TEAMMATE_REPEAT = 0.3  // Penalty for same teammates
WEIGHT_OPPONENT_REPEAT = 0.2  // Penalty for same opponents
WEIGHT_BENCH_PRIORITY = 0.5   // Bonus for benched players
MAX_ACCEPTABLE_RATING_DIFF = 200  // Max team rating difference
```

### Balanced Singles Algorithm

**File:** `balanced-singles.ts`

Similar to doubles but matches individual players.

**Key difference:** No team pairing needed, directly matches players with similar ratings.

### Random Matchmaking

**File:** `random-matchmaking.ts`

Simple random assignment. Good for casual play.

---

## Ranking Algorithms

### Interface

```typescript
interface RankingAlgorithm {
  name: string;
  description: string;
  defaultRating: number;
  calculateNewRatings(input: RankingInput): RankingOutput;
}
```

### ELO Rating Algorithm

**File:** `elo-ranking.ts`

Industry-standard rating system adapted for badminton.

**Formula:**
```
New Rating = Old Rating + K * (Actual - Expected)

Where:
- K = K-factor (how much rating changes)
- Actual = 1 for win, 0 for loss
- Expected = 1 / (1 + 10^((Opponent - Player) / 400))
```

**Experience-Based K-Factor:**
```typescript
PROVISIONAL_K_FACTOR = 48    // First 20 games (fast changes)
BASE_K_FACTOR = 32           // 20-100 games (moderate)
EXPERIENCED_K_FACTOR = 24    // 100+ games (stable)
```

**Score Modifier:**
Bigger wins = slightly more rating gain (up to 1.3x)

### Simple Rating Algorithm

**File:** `simple-rating.ts`

Basic win/loss point system:
- Win: +25 points
- Loss: -10 points
- Bonus for dominant wins: +5
- Upset bonus: +5 per 50 rating difference

---

## Adding a New Algorithm

### 1. Create the Algorithm File

```typescript
// /algorithms/matchmaking/my-algorithm.ts
import { MatchmakingAlgorithm, MatchmakingInput, MatchmakingOutput } from './types';

function myMatchmakingLogic(input: MatchmakingInput): MatchmakingOutput {
  // Your algorithm here
  return {
    courts: [],
    benchPlayers: [],
  };
}

export const myAlgorithm: MatchmakingAlgorithm = {
  name: 'my-algorithm',
  description: 'Description of what this algorithm does',
  generateMatches: myMatchmakingLogic,
};

export default myAlgorithm;
```

### 2. Register in Index

```typescript
// /algorithms/matchmaking/index.ts
import { myAlgorithm } from './my-algorithm';

algorithms.set('my-algorithm', myAlgorithm);
```

### 3. Use the Algorithm

```typescript
// In your code
import { generateMatches } from '@algorithms/matchmaking';

const result = generateMatches('my-algorithm', input);
```

---

## Testing Algorithms

Algorithms should be testable in isolation:

```typescript
import { balancedDoublesAlgorithm } from './balanced-doubles';

describe('Balanced Doubles', () => {
  it('should balance team ratings', () => {
    const input = {
      players: [
        { id: '1', rating: 1600, ... },
        { id: '2', rating: 1400, ... },
        { id: '3', rating: 1550, ... },
        { id: '4', rating: 1450, ... },
      ],
      numCourts: 1,
      matchType: 'doubles',
      matchHistory: [],
      roundNumber: 1,
    };

    const result = balancedDoublesAlgorithm.generateMatches(input);

    // Team ratings should be close
    const teamARating = (result.courts[0].teamA.player1.rating +
                         result.courts[0].teamA.player2.rating) / 2;
    const teamBRating = (result.courts[0].teamB.player1.rating +
                         result.courts[0].teamB.player2.rating) / 2;

    expect(Math.abs(teamARating - teamBRating)).toBeLessThan(100);
  });
});
```

---

## Algorithm Selection Guide

| Scenario | Recommended Algorithm |
|----------|----------------------|
| Competitive event | balanced-doubles/singles |
| Casual/social play | random |
| New players | random (ratings not established) |
| Tournament | balanced with history tracking |

---

## Performance Considerations

- Balanced algorithms are O(n²) for team generation
- For events with 20+ players, algorithm runs in ~10-50ms
- Algorithm metadata includes `executionTimeMs` for monitoring
