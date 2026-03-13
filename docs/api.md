# API Documentation

## Base URL

```
Development: http://localhost:3000/api
Production: https://your-domain.railway.app/api
```

## Authentication

All protected endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer <access_token>
```

---

## Auth Endpoints

### POST /auth/register
Register a new user.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepassword",
  "fullName": "John Doe"
}
```

**Response:** `201 Created`
```json
{
  "message": "Registration successful",
  "user": { "id": "uuid", "email": "user@example.com" },
  "session": { "accessToken": "...", "refreshToken": "..." }
}
```

### POST /auth/login
Login with email and password.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepassword"
}
```

**Response:** `200 OK`
```json
{
  "user": { "id": "uuid", "email": "...", "full_name": "...", "role": "player" },
  "session": { "accessToken": "...", "refreshToken": "...", "expiresAt": 1234567890 }
}
```

### POST /auth/logout
Logout current session.

**Response:** `200 OK`
```json
{ "message": "Logged out successfully" }
```

### GET /auth/me
Get current user profile.

**Response:** `200 OK`
```json
{
  "user": { ... },
  "statistics": { "rating": 1500, "matches_played": 10, ... }
}
```

---

## Event Endpoints

### GET /events
List events.

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| status | string | Filter by status |
| upcoming | boolean | Only future events |
| myEvents | boolean | Only organiser's events |

**Response:** `200 OK`
```json
{
  "events": [
    {
      "id": "uuid",
      "title": "Friday Doubles",
      "status": "published",
      "event_date": "2024-03-15",
      "organiser": { "full_name": "John Doe" },
      "player_count": [{ "count": 12 }]
    }
  ]
}
```

### GET /events/:id
Get event details.

**Response:** `200 OK`
```json
{
  "event": { ... },
  "currentRound": { ... },
  "userJoinStatus": { "status": "approved" },
  "isOrganiser": false
}
```

### POST /events
Create a new event. **Requires: organiser/admin role**

**Request Body:**
```json
{
  "title": "Saturday Smash",
  "description": "Weekly badminton session",
  "location": "Sports Center",
  "eventDate": "2024-03-20",
  "startTime": "18:00",
  "maxPlayers": 16,
  "numCourts": 3,
  "matchType": "doubles"
}
```

**Response:** `201 Created`
```json
{
  "event": { "id": "uuid", ... }
}
```

### POST /events/:id/join
Join an event as a player.

**Response:** `201 Created`
```json
{
  "joinRecord": { "id": "uuid", "status": "approved" }
}
```

### POST /events/:id/start
Start an event (begin live management). **Requires: organiser**

**Response:** `200 OK`
```json
{
  "event": { "status": "active" },
  "message": "Event started successfully"
}
```

### PUT /events/:id/players/:playerId/attendance
Update player attendance. **Requires: organiser**

**Request Body:**
```json
{
  "attendance": "present"
}
```

---

## Round Endpoints

### GET /rounds/:eventId
Get all rounds for an event.

**Response:** `200 OK`
```json
{
  "rounds": [
    {
      "id": "uuid",
      "round_number": 1,
      "status": "active",
      "matches": [ ... ],
      "bench_players": [ ... ]
    }
  ]
}
```

### POST /rounds/generate
Generate a new round with matches. **Requires: organiser**

**Request Body:**
```json
{
  "eventId": "uuid",
  "algorithm": "balanced-doubles"
}
```

**Response:** `201 Created`
```json
{
  "round": { "id": "uuid", "round_number": 2 },
  "matches": [ ... ],
  "benchPlayers": [ ... ],
  "algorithmMetadata": {
    "balanceScore": 95,
    "diversityScore": 88,
    "executionTimeMs": 12
  }
}
```

---

## Match Endpoints

### POST /matches/:matchId/score
Submit match score. **Requires: organiser**

**Request Body:**
```json
{
  "teamAScore": 21,
  "teamBScore": 18
}
```

**Response:** `200 OK`
```json
{
  "match": { "winner_team": "A", "status": "completed" },
  "ratingUpdates": [
    { "playerId": "uuid", "oldRating": 1500, "newRating": 1515, "ratingChange": 15 }
  ]
}
```

---

## Player Endpoints

### GET /players/leaderboard
Get player leaderboard.

**Query Parameters:**
| Param | Type | Default |
|-------|------|---------|
| limit | number | 50 |

**Response:** `200 OK`
```json
{
  "leaderboard": [
    {
      "rank": 1,
      "rating": 1750,
      "matches_played": 45,
      "matches_won": 32,
      "player": { "id": "uuid", "full_name": "Pro Player" }
    }
  ]
}
```

### GET /players/:id
Get player profile and stats.

**Response:** `200 OK`
```json
{
  "player": { ... },
  "recentMatches": [ ... ],
  "events": [ ... ]
}
```

---

## Admin Endpoints

All admin endpoints require `admin` role.

### GET /admin/dashboard
Get admin dashboard statistics.

**Response:** `200 OK`
```json
{
  "statistics": {
    "totalUsers": 150,
    "roleCounts": { "admin": 2, "organiser": 10, "player": 138 },
    "totalEvents": 25,
    "activeEvents": 3,
    "totalMatches": 500
  },
  "recentEvents": [ ... ]
}
```

### PUT /admin/users/:id/role
Update user role.

**Request Body:**
```json
{
  "role": "organiser"
}
```

---

## Error Responses

```json
{
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

| Status | Description |
|--------|-------------|
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Missing/invalid token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource doesn't exist |
| 500 | Internal Server Error |
