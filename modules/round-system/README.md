# Round System Module

## Purpose

Manages rounds within an active event. Coordinates between matchmaking system and match creation.

## Responsibilities

- Create rounds with matches
- Track round status
- Manage bench players between rounds
- Complete rounds when all matches done

## Flow

```
1. Organiser clicks "Generate Round"
2. Round system gets present players
3. Calls matchmaking algorithm
4. Creates round record
5. Creates match records for each court
6. Records bench players
7. Returns court assignments
```

## Inputs

- Event ID
- Algorithm preference
- Present player list (from event system)

## Outputs

- Round with matches
- Bench player list
- Algorithm metadata

## Key Functions

```typescript
// Generate a new round
generateRound(eventId: string, algorithm: string): Promise<{
  round: Round;
  matches: Match[];
  benchPlayers: Player[];
}>

// Complete a round
completeRound(roundId: string): Promise<Round>
```

## How to Modify

### Change default algorithm
Edit `/routes/rounds.ts`:
```typescript
const algorithm = req.body.algorithm || 'balanced-doubles';
```

### Add pre-round validation
Add checks before `generateRound`:
```typescript
if (presentPlayers.length < 4) {
  throw createError('Not enough players');
}
```

## Dependencies

- Matchmaking system (for algorithm)
- Event system (for player list)
- Score system (match completion triggers ranking updates)
