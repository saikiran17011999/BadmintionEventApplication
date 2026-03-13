# Ranking System

## Purpose

The ranking system calculates and updates player ratings after each match. It uses pluggable algorithms (ELO, Simple) to determine rating changes based on match outcomes.

## Key Features

- Multiple rating algorithms (ELO, Simple)
- Support for singles and doubles
- Experience-based K-factor (new players' ratings change faster)
- Score margin consideration

## Inputs

```typescript
interface RankingInput {
  matchResult: {
    winnerId: string;
    loserId: string;
    winnerScore: number;
    loserScore: number;
    matchType: 'singles' | 'doubles';
    teamIds?: {
      winnerTeammate?: string;
      loserTeammate?: string;
    };
  };
  playerRatings: Map<string, PlayerRating>;
}
```

## Outputs

```typescript
interface RankingOutput {
  updates: RatingUpdate[];  // New ratings for each player
  metadata?: {
    expectedOutcome: number;
    surpriseFactor: number;
  };
}
```

## How to Use

```typescript
import { calculateRatings } from '@algorithms/ranking';

const result = calculateRatings('elo', {
  matchResult: {
    winnerId: 'player1',
    loserId: 'player2',
    winnerScore: 21,
    loserScore: 15,
    matchType: 'singles',
  },
  playerRatings,
});

// Apply updates to database
for (const update of result.updates) {
  await updatePlayerRating(update.playerId, update.newRating);
}
```

## How to Modify

### Add a New Algorithm

1. Create a new file in `/algorithms/ranking/`
2. Implement the `RankingAlgorithm` interface
3. Register it in `/algorithms/ranking/index.ts`

### Modify ELO Algorithm

- **Change K-factor**: Edit `BASE_K_FACTOR`, `PROVISIONAL_K_FACTOR`, `EXPERIENCED_K_FACTOR`
- **Change rating volatility**: Modify `getKFactor()` function
- **Add score modifier**: Edit `getScoreModifier()` function

## Algorithm Comparison

| Algorithm | Pros | Cons |
|-----------|------|------|
| ELO | Well-tested, accurate over time | Complex, slow to converge |
| Simple | Easy to understand, fast changes | Less accurate, can be exploited |

## Architecture

```
ranking-system
├── Receives match result from score-system
├── Loads algorithm from /algorithms/ranking/
├── Calculates rating changes
├── Returns updates to be persisted
└── Works with player_statistics table
```
