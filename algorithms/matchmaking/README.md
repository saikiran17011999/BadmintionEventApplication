# Matchmaking Algorithms

## Overview

This directory contains swappable matchmaking algorithms. Each algorithm implements the `MatchmakingAlgorithm` interface and can be used without modifying any other code.

## Available Algorithms

| Algorithm | File | Best For |
|-----------|------|----------|
| Balanced Doubles | `balanced-doubles.ts` | Competitive doubles events |
| Balanced Singles | `balanced-singles.ts` | Competitive singles events |
| Random | `random-matchmaking.ts` | Casual/social play |

## Interface

```typescript
interface MatchmakingAlgorithm {
  name: string;
  description: string;
  generateMatches(input: MatchmakingInput): MatchmakingOutput;
}
```

## Usage

```typescript
import { generateMatches } from '@algorithms/matchmaking';

// Use default algorithm for match type
const result = generateMatches('balanced-doubles', input);

// Or use random
const result = generateMatches('random', input);
```

## Creating a New Algorithm

1. Create new file: `my-algorithm.ts`
2. Implement interface:
```typescript
export const myAlgorithm: MatchmakingAlgorithm = {
  name: 'my-algorithm',
  description: 'My custom logic',
  generateMatches: (input) => {
    // Your implementation
    return { courts: [], benchPlayers: [] };
  },
};
```
3. Register in `index.ts`:
```typescript
import { myAlgorithm } from './my-algorithm';
algorithms.set('my-algorithm', myAlgorithm);
```

## Algorithm Design Guidelines

1. **Bench Priority**: Players benched in previous rounds should get priority
2. **Avoid Repeats**: Try not to repeat teammate/opponent pairings
3. **Balance Ratings**: Team ratings should be as close as possible
4. **Fair Distribution**: Playing time should be roughly equal

## Testing

Test algorithms in isolation:
```bash
npm test -- algorithms/matchmaking
```
