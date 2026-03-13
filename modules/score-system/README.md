# Score System Module

## Purpose

Handles match score submission and triggers rating updates.

## Responsibilities

- Validate and record match scores
- Determine match winner
- Trigger ranking system updates
- Update match history for algorithm optimization
- Update player statistics

## Flow

```
1. Organiser enters score
2. Validate score (different scores, valid range)
3. Update match record
4. Calculate new ratings via ranking system
5. Update player_statistics table
6. Update event_player_statistics
7. Record match history for future matchmaking
```

## Inputs

- Match ID
- Team A score
- Team B score

## Outputs

- Updated match with winner
- Rating changes for all players

## API

```typescript
// Submit score
POST /matches/:matchId/score
{
  "teamAScore": 21,
  "teamBScore": 18
}

// Response
{
  "match": { "winner_team": "A", "status": "completed" },
  "ratingUpdates": [
    { "playerId": "...", "oldRating": 1500, "newRating": 1515 }
  ]
}
```

## Validation Rules

- Scores must be non-negative
- Scores must be different (no ties)
- Maximum score: 30 (badminton rules)

## How to Modify

### Change score limits
Edit validation in `/routes/matches.ts`:
```typescript
const submitScoreSchema = z.object({
  teamAScore: z.number().min(0).max(30),
  teamBScore: z.number().min(0).max(30),
});
```

### Add score verification
Add multi-person verification by tracking confirmations before finalizing.

## Dependencies

- Ranking system (for rating calculations)
- Match history (for algorithm optimization)
