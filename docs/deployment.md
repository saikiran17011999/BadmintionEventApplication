# Deployment Guide

## Overview

Badminton Matchmaker is designed to be deployed on:
- **Backend**: Railway (Node.js)
- **Frontend**: Railway (Static hosting) or Vercel
- **Database**: Supabase (PostgreSQL)

---

## Prerequisites

1. **Supabase Account**: https://supabase.com
2. **Railway Account**: https://railway.app
3. **GitHub Repository**: For CI/CD

---

## Step 1: Supabase Setup

### 1.1 Create Project

1. Go to https://supabase.com and create a new project
2. Note down:
   - Project URL (`https://xxx.supabase.co`)
   - Anon Key (public)
   - Service Role Key (private)

### 1.2 Apply Database Schema

```bash
# Option 1: Use Supabase CLI
cd badminton-matchmaker
supabase link --project-ref your-project-ref
supabase db push

# Option 2: Manual
# Copy contents of /database/schema.sql
# Paste in Supabase SQL Editor and run
```

### 1.3 Enable Auth

1. Go to Authentication > Providers
2. Enable Email provider
3. Configure email templates (optional)

### 1.4 Create Storage Functions

Run in SQL Editor:

```sql
-- Function to increment bench count
CREATE OR REPLACE FUNCTION increment_bench_count(
  p_event_id UUID,
  p_player_id UUID
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO event_player_statistics (event_id, player_id, bench_count)
  VALUES (p_event_id, p_player_id, 1)
  ON CONFLICT (event_id, player_id)
  DO UPDATE SET bench_count = event_player_statistics.bench_count + 1;
END;
$$ LANGUAGE plpgsql;

-- Function to update event player stats
CREATE OR REPLACE FUNCTION update_event_player_stats(
  p_event_id UUID,
  p_player_id UUID,
  p_won BOOLEAN,
  p_points_scored INTEGER,
  p_points_conceded INTEGER
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO event_player_statistics (
    event_id, player_id, matches_played, matches_won, points_scored, points_conceded
  )
  VALUES (
    p_event_id, p_player_id, 1,
    CASE WHEN p_won THEN 1 ELSE 0 END,
    p_points_scored, p_points_conceded
  )
  ON CONFLICT (event_id, player_id)
  DO UPDATE SET
    matches_played = event_player_statistics.matches_played + 1,
    matches_won = event_player_statistics.matches_won + CASE WHEN p_won THEN 1 ELSE 0 END,
    points_scored = event_player_statistics.points_scored + p_points_scored,
    points_conceded = event_player_statistics.points_conceded + p_points_conceded;
END;
$$ LANGUAGE plpgsql;
```

---

## Step 2: Backend Deployment (Railway)

### 2.1 Environment Variables

Set these in Railway:

```env
NODE_ENV=production
PORT=3000
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
CORS_ORIGINS=https://your-frontend-domain.com
```

### 2.2 Deploy via GitHub

1. Connect GitHub repo to Railway
2. Set root directory to `/apps/backend`
3. Railway will auto-detect Node.js

### 2.3 Build Settings

```yaml
# railway.toml (in /apps/backend)
[build]
builder = "NIXPACKS"
buildCommand = "npm install && npm run build"

[deploy]
startCommand = "npm start"
healthcheckPath = "/health"
```

---

## Step 3: Frontend Deployment

### Option A: Railway (Recommended)

```yaml
# railway.toml (in /apps/frontend)
[build]
builder = "NIXPACKS"
buildCommand = "npm install && npm run build"

[deploy]
startCommand = "npx serve dist -s -p $PORT"
```

### Option B: Vercel

1. Connect repo to Vercel
2. Set root directory to `/apps/frontend`
3. Build command: `npm run build`
4. Output directory: `dist`

### Environment Variables (Frontend)

```env
VITE_API_URL=https://your-backend.railway.app/api
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

---

## Step 4: Domain Setup

### Railway Custom Domain

1. Go to Settings > Domains
2. Add custom domain
3. Configure DNS CNAME record

### SSL

Railway and Vercel provide automatic SSL.

---

## Docker Deployment (Alternative)

### Dockerfile (Backend)

```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY apps/backend/package*.json ./
RUN npm ci --only=production

COPY apps/backend/dist ./dist
COPY algorithms ./algorithms

EXPOSE 3000
CMD ["node", "dist/server.js"]
```

### Dockerfile (Frontend)

```dockerfile
FROM node:20-alpine AS builder

WORKDIR /app
COPY apps/frontend/package*.json ./
RUN npm ci
COPY apps/frontend ./
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY apps/frontend/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

---

## Environment Variables Reference

### Backend

| Variable | Required | Description |
|----------|----------|-------------|
| NODE_ENV | Yes | `production` or `development` |
| PORT | No | Server port (default: 3000) |
| SUPABASE_URL | Yes | Supabase project URL |
| SUPABASE_ANON_KEY | Yes | Supabase public key |
| SUPABASE_SERVICE_ROLE_KEY | Yes | Supabase service key |
| CORS_ORIGINS | Yes | Allowed frontend origins |

### Frontend

| Variable | Required | Description |
|----------|----------|-------------|
| VITE_API_URL | Yes | Backend API URL |
| VITE_SUPABASE_URL | Yes | Supabase project URL |
| VITE_SUPABASE_ANON_KEY | Yes | Supabase public key |

---

## Monitoring & Logs

### Railway Logs

```bash
railway logs -f
```

### Health Check

```bash
curl https://your-backend.railway.app/health
# {"status":"healthy","timestamp":"2024-03-15T10:00:00Z"}
```

---

## Scaling

### Railway Scaling

- Horizontal: Add more instances in settings
- Vertical: Increase memory/CPU allocation

### Database Scaling

- Supabase Pro plan for more connections
- Enable connection pooling (PgBouncer)

### Target Capacity

- 100-1000 concurrent users
- 10,000+ events
- Sub-200ms API response times

---

## Troubleshooting

### Common Issues

1. **CORS errors**: Check `CORS_ORIGINS` includes frontend URL
2. **Auth failures**: Verify Supabase keys are correct
3. **Database errors**: Check RLS policies and migrations

### Debug Mode

```env
NODE_ENV=development
# Enables detailed error messages
```
