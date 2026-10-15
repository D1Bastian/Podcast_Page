# Podcast Platform

A decentralized podcast hosting platform with dynamic ad insertion capabilities.

## Tech Stack

- **Frontend**: Next.js 13+ (App Router), TypeScript, Tailwind CSS
- **Backend**: Node.js, Express, TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Storage**: Cloudflare R2 (S3-compatible)
- **RSS Feed**: XML generation compliant with Apple Podcasts specifications

## Features

- Creator dashboard for managing podcasts and episodes
- Direct file upload to Cloudflare R2 (bypassing server)
- Automatic RSS feed generation
- Foundation for dynamic ad insertion (DAI)

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL
- Cloudflare R2 account

### Setup

1. Clone the repository
2. Install dependencies:
   ```bash
   # Frontend
   cd frontend
   npm install
   
   # Backend
   cd ../backend
   npm install
   ```
3. Copy environment examples:
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```
4. Update `.env` files with your actual values
5. Set up the database:
   ```bash
   npx prisma migrate dev
   ```
6. Start the development servers:
   ```bash
   # In one terminal
   cd backend
   npm run dev
   
   # In another terminal
   cd frontend
   npm run dev
   ```
7. Visit http://localhost:3000/dashboard to access the creator dashboard

### Environment Variables

#### Backend (.env)
- `DATABASE_URL`: PostgreSQL connection string
- `R2_ACCESS_KEY_ID`: Cloudflare R2 access key
- `R2_SECRET_ACCESS_KEY`: Cloudflare R2 secret key
- `R2_BUCKET_NAME`: Your R2 bucket name
- `R2_ENDPOINT`: Your R2 endpoint (e.g., https://<account-id>.r2.cloudflarestorage.com)
- `PORT`: Server port (default: 5000)

#### Frontend (.env)
- `NEXT_PUBLIC_API_URL`: Backend API URL (default: http://localhost:5000)

### Project Structure

- `/frontend` - Next.js application
- `/backend` - Express API server
- `/prisma` - Database schema and migrations
