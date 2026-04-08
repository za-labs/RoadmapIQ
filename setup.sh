#!/bin/bash
set -e

echo "── Pipeline setup ──────────────────────────────"

echo ""
echo "1. Installing root dependencies..."
npm install

echo ""
echo "2. Installing backend dependencies..."
(cd backend && npm install)

echo ""
echo "3. Installing frontend dependencies..."
(cd frontend && npm install)

echo ""
echo "4. Checking for .env file..."
if [ ! -f backend/.env ]; then
  cp backend/.env.example backend/.env
  echo "   Created backend/.env from example."
  echo "   → Open backend/.env and paste your ANTHROPIC_API_KEY"
  echo "   → The app runs without it, but AI chat will be disabled"
else
  echo "   backend/.env already exists — skipping"
fi

echo ""
echo "── Done! ────────────────────────────────────────"
echo ""
echo "To start the app:"
echo "  npm run dev"
echo ""
echo "Then open: http://localhost:5173"
echo ""
