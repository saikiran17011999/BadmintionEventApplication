#!/bin/bash

# Badminton Matchmaker Setup Script
# Run this script to set up the development environment

set -e

echo "🏸 Badminton Matchmaker Setup"
echo "=============================="

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js 18+ is required. Current version: $(node -v)"
    exit 1
fi
echo "✅ Node.js version: $(node -v)"

# Install backend dependencies
echo ""
echo "📦 Installing backend dependencies..."
cd apps/backend
npm install
cd ../..

# Install frontend dependencies
echo ""
echo "📦 Installing frontend dependencies..."
cd apps/frontend
npm install
cd ../..

# Check for .env files
echo ""
echo "📋 Checking environment files..."

if [ ! -f "apps/backend/.env" ]; then
    echo "⚠️  Backend .env not found. Creating from example..."
    cp apps/backend/.env.example apps/backend/.env
    echo "   Please edit apps/backend/.env with your Supabase credentials"
fi

if [ ! -f "apps/frontend/.env" ]; then
    echo "⚠️  Frontend .env not found. Creating..."
    echo "VITE_API_URL=http://localhost:3000/api" > apps/frontend/.env
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Set up Supabase project at https://supabase.com"
echo "  2. Run database/schema.sql in Supabase SQL Editor"
echo "  3. Update apps/backend/.env with your Supabase credentials"
echo "  4. Start development servers:"
echo ""
echo "     # Terminal 1 (Backend)"
echo "     cd apps/backend && npm run dev"
echo ""
echo "     # Terminal 2 (Frontend)"
echo "     cd apps/frontend && npm run dev"
echo ""
echo "  5. Visit http://localhost:5173"
echo ""
echo "🏸 Happy coding!"
