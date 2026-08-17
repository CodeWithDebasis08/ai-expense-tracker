# AI Expense Tracker

AI-powered expense tracking web app with automatic CSV import, LLM-based transaction categorization, and a real-time financial dashboard.

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4 with custom design tokens
- **Database:** PostgreSQL (Supabase) via Prisma 7 with PrismaPg driver adapter
- **Auth:** Auth.js v5 (NextAuth) with JWT strategy, bcrypt password hashing
- **AI/LLM:** Vercel AI SDK v7 + OpenAI GPT-4o-mini
- **Charts:** Recharts
- **Components:** shadcn/ui (base-nova style) + Lucide icons

## Setup

### Prerequisites

- Node.js 18+
- A Supabase project (or any PostgreSQL database)
- An OpenAI API key

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in the three required values:

| Variable | Description | How to get it |
|----------|-------------|---------------|
| `DATABASE_URL` | PostgreSQL connection string | Supabase Dashboard → Settings → Database → Connection string |
| `AUTH_SECRET` | JWT signing secret | Run `npx auth secret` |
| `OPENAI_API_KEY` | OpenAI API key | https://platform.openai.com/api-keys |

### 3. Set up the database

```bash
# Push the schema to your database
npx prisma db push

# Seed the default expense categories
npx prisma db seed
```

### 4. Create a user account

Start the dev server, navigate to `/signup`, and create an account:

```bash
npm run dev
```

### 5. Deploy to Vercel

```bash
npx vercel
```

Set the same environment variables in your Vercel project settings (Settings → Environment Variables).

**Important for Supabase on Vercel:** Use the **pooled** connection string (port `6543` with `?pgbouncer=true`), not the direct connection. Serverless functions create many short-lived connections that will exhaust Supabase's connection limit without pooling.

## Categorization Pipeline

```
CSV Upload → Client Parse → Server Import → LLM Categorization → Dashboard
```

### How it works

1. **Client-side parsing (PapaParse):** CSV is parsed in the browser. Column auto-detection handles 30+ bank CSV formats by matching header patterns. Amounts are normalized from various formats (`$1,234.56`, `1.234,56`, `(1,234.56)`) into integer cents. Dates are parsed with automatic MM/DD vs DD/MM detection.

2. **Server import:** Parsed rows are sent to a server action that creates an `UploadBatch` record and bulk-inserts `Transaction` records via `createMany`. Each transaction stores the amount as integer cents and links to the user and batch.

3. **LLM categorization (batched):** Transactions are sent to GPT-4o-mini in batches of 20. Each batch receives the transaction descriptions and the list of available categories. The model returns structured JSON (validated with Zod) mapping each transaction to a category ID. On failure, a retry is attempted before falling back to "Other".

4. **Dashboard aggregation:** The dashboard server component queries `groupBy` aggregations on the transaction table, grouped by category, for the selected month. A separate server action generates natural-language insights by sending the month-over-month category totals to the LLM.

### Key design decisions

- **Integer cents:** All amounts stored as `Int` in the database to avoid floating-point issues
- **Batched LLM calls:** 20 transactions per batch keeps token usage reasonable and allows incremental progress updates to the UI
- **Client-driven progress:** The categorization loop runs in the browser, calling the server action for each batch. This avoids background task complexity while providing real-time progress feedback.
- **Per-month insight caching:** LLM-generated insights are cached in client state per month string, so switching back to a previously viewed month doesn't re-call the API

## Database Schema

```
users ─────< upload_batches ─────< transactions >───── categories
  │                                    │
  └────────────────────────────────────┘
```

- **User:** id, email, name, hashedPassword
- **UploadBatch:** id, userId, filename, uploadedAt, transactionCount
- **Transaction:** id, userId, uploadBatchId, date, description, amount (cents), categoryId, isManualOverride
- **Category:** id, name, isDefault

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Generate Prisma client + production build |
| `npm start` | Start production server |
| `npx prisma db push` | Push schema changes to database |
| `npx prisma db seed` | Seed default categories |
| `npx prisma studio` | Open Prisma Studio (database browser) |
