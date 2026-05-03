# AI Career Coach - Gemini Setup Instructions

## Current AI Provider

This project uses Google Gemini through the backend route in `app/api/coach/route.ts`.

Default model selection in code:
- Primary: `gemini-2.5-flash`
- Fallback: `gemini-2.0-flash`

## Required Environment Variables

Create `.env.local` in the project root with:

```bash
DATABASE_URL="postgresql://user:password@localhost:5432/ai_career_coach"
JWT_SECRET="replace-with-a-long-random-secret"
GEMINI_API_KEY="your_google_ai_api_key"
GEMINI_MODEL="gemini-2.5-flash"
```

## Setup Steps

1. Install dependencies:

```bash
npm install
```

2. Generate Prisma client:

```bash
npm run prisma:generate
```

3. Run the app:

```bash
npm run dev
```

4. Open the app:
- `http://localhost:3000`
- AI coach: `http://localhost:3000/coach`

## Notes

- If `GEMINI_API_KEY` is missing, `/api/coach` returns `503` by design.
- If `DATABASE_URL` is missing, Prisma generation and auth routes will fail.
- Keep `.env.local` out of version control.
