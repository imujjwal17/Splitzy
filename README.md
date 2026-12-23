# Splitzy

Split expenses, not friendships.

A full-stack expense management application for friends,
roommates, couples and travel groups.

## Features

- Friend requests and group management
- Equal, exact and percentage expense splitting
- Expense history and activity timeline
- Individual and group balances
- Simplified debts
- Partial and full settlement recording
- Settlement reversals
- Responsive dashboard and interactive landing page

## Tech Stack

- Next.js, React, TypeScript
- Tailwind CSS and CSS Modules
- Node.js and Express.js
- MongoDB Atlas and Mongoose
- JWT, bcrypt and HttpOnly cookies

## Security

- Database-backed session revocation
- CSRF origin validation
- Authentication rate limiting
- Resource authorization and data isolation
- Authenticated server-side API proxy
- HTTP security headers
- Separate development and production databases

## Local Setup

Requires Node.js 24.x, npm and MongoDB Atlas.

### Backend

    cd server
    npm ci

Copy .env.sample to .env and configure your credentials.

    npm run dev

### Frontend

    cd client
    npm ci

Copy .env.example to .env.local.

    npm run dev

Open http://localhost:3000.

## Testing

The backend includes 95 automated tests covering expense
splitting, balances, settlements and JWT validation.

    cd server
    npm test

Frontend:

    cd client
    npm run lint
    npm run typecheck
    npm run build

## Deployment

- Vercel: Frontend and API proxy
- Render: Express backend
- MongoDB Atlas: Database

Splitzy records settlements but does not process or transfer money.
