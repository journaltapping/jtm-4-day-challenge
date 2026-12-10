# JTM 7-Day Challenge

Live: https://jtm4daychallenge.netlify.app — auto-deploys from `main` on Netlify.

## Netlify environment variables
VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY (set)

## What's in it
- Email/password sign-up, sign-in and password reset (Supabase Auth)
- 7 days listed down the page; finishing a day unlocks the next
- Each day: short learning + interactive Journal Tapping session
  (prompt → write as a list → SUDS → 2 tapping rounds with points shown → re-rate → highlight trigger words → tap highlights → repeat to 0/1), saved per user
- Follow-along video per day
- Calming toolkit: breathing bubble (4-2-8), Nervous System Regulation and Tapping Meditation libraries
- Admin (users in `challenge_admins`): Edit Day (title, subtitle, prompt, learning, video) and add/remove library videos/audio
- Uploads go to the public Supabase Storage bucket `challenge-media`

Default day content lives in `src/content.js`; edits made in the app are stored in `challenge_content`.
