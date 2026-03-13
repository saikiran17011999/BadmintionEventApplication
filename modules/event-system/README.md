# Event System Module

## Purpose

Manages the complete lifecycle of badminton events from creation to completion.

## Responsibilities

- Event CRUD operations
- Player registration/attendance
- Event state management (draft → published → active → completed)
- Player capacity enforcement

## Event States

```
draft → published → active → completed
          ↓
       cancelled
```

| State | Description |
|-------|-------------|
| draft | Event created, not visible to players |
| published | Visible, players can join |
| active | Event in progress, matches being played |
| completed | Event finished |
| cancelled | Event cancelled |

## Inputs

- Event details (title, date, location, courts)
- Organiser ID
- Player registration requests

## Outputs

- Event objects with player lists
- Event status updates
- Player attendance tracking

## How to Modify

### Add new event type
1. Update `match_type` enum in database
2. Add validation in event creation route
3. Update matchmaking algorithm selection

### Change player capacity rules
Edit validation in `/routes/events.ts`:
```typescript
if (approvedPlayers.length >= event.max_players) {
  throw createError('Event is full', 400);
}
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /events | List events |
| POST | /events | Create event |
| GET | /events/:id | Get event details |
| POST | /events/:id/join | Join event |
| POST | /events/:id/start | Start event |
| POST | /events/:id/end | End event |
