# Myanmar Movie Recap Studio

A separate mini-app hosted at `/movie-recap/` inside the existing TikTok Creator Studio Netlify site.

## Features
- Burmese short movie recap draft generation (45, 60, or 90 seconds)
- Hook, title, narration, scene plan, subtitle lines, caption, and hashtags
- Firebase Email/Password authentication
- Firestore per-user saved recap library
- Protected Netlify Function using the existing Firebase Admin token verifier

## Required Netlify environment variables
- `OPENAI_API_KEY` — secret OpenAI API key, Functions scope
- `FIREBASE_SERVICE_ACCOUNT_JSON` — existing Firebase Admin service-account JSON used by `src/auth.js`

Optional:
- `OPENAI_MODEL` — defaults to `gpt-4o-mini`

Never put the OpenAI secret key in browser code or Firebase Web config.

## Firebase
Enable Email/Password Authentication and Firestore. The app stores records under:
`users/{uid}/movieRecaps/{documentId}`

Publish Firestore rules that permit authenticated users to read/write only their own subcollection. Example rule condition:
`request.auth != null && request.auth.uid == uid`

## URL
After deployment: `/movie-recap/`

The root `netlify.toml` build configuration is intentionally unchanged.
