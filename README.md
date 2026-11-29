# TikTok Creator Studio — Firebase Connected Starter

## Firebase Project
Project ID: `tiktokcreatorstudio-89dbb`

## Firebase Console setup
1. Finish registering the Web App. In Firebase Console > Project settings > General > Your apps, copy the Firebase Web config.
2. In Authentication > Sign-in method, enable **Email/Password** and **Google**. For Google, choose a support email and save.
3. Authentication > Settings > Authorized domains: add your deployed website hostname (e.g. your Netlify `*.netlify.app` domain or your custom domain).
4. Create a Cloud Firestore database.
5. Enable Firebase Storage and finish bucket setup.
6. In the website, open Settings and fill the Web config fields: apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId. Project ID and authDomain are prefilled as a convenience; verify them against your console.
7. Press **Firebase ချိတ်ဆက်မယ်**, then register or sign in.

## Security rules
Publish `firestore.rules` in Firestore > Rules and `storage.rules` in Storage > Rules. These rules restrict each user's records and photos to their own Firebase UID. Storage uploads are limited to image/jpeg, image/png, image/webp and under 8 MB.

## Deploy
This is a static HTML app and can be hosted on Netlify or another static host. Upload the contents of `public/` to the host's publish directory. Firebase Auth/Firestore/Storage run directly from the browser SDK. The rules files must be published separately in Firebase Console or with Firebase CLI.

## AI Vision API
The AI endpoint is configurable in Settings as **Backend AI API URL**. Keep the OpenAI Secret API Key on a server-side function/environment variable only. Never put it in HTML, browser JavaScript, or Firebase Web config.

## Included / limitations
- Email/password registration and login
- Google popup login
- Firestore content-plan save/load under each user's UID
- Firebase Storage photo uploads under each user's UID
- Browser-local UI preferences
- AI generator calls the configured backend endpoint; if blank/unavailable it shows demo content
- TikTok final publishing remains a manual handoff; direct publishing requires TikTok's official API approval and OAuth flow
- Firebase Web config is intended for client use; Security Rules are essential


## Shared AI API and MCP server (feature branch)

The Netlify function and the remote MCP server call the same `src/content.js` generation module. Supported tools are `generate_caption`, `generate_hook`, `generate_script`, and `generate_hashtag`. The website calls the Netlify function with `type: "all"` and receives a stable `{ success, data }` response containing `idea`, `hook`, `script`, `caption`, `hashtags`, and `cover`.

### Server environment variables

Copy `.env.example` into your deployment environment (do not commit real values):

- `OPENAI_API_KEY`: secret OpenAI API key, server-side only.
- `FIREBASE_SERVICE_ACCOUNT_JSON`: Firebase Admin service-account JSON for verifying website Firebase ID tokens.
- `ALLOWED_ORIGINS`: comma-separated exact website origins; do not use `*`.
- `MCP_API_TOKEN`: long random bearer token used by the remote MCP endpoint.
- `OPENAI_MODEL`: optional model override.

### Deploy

1. Install dependencies with `npm install`.
2. Configure the environment variables in Netlify. Set `ALLOWED_ORIGINS` and `SITE_URL` to the exact deployed website origin.
3. Set `OPENAI_API_KEY` and `FIREBASE_SERVICE_ACCOUNT_JSON` in Netlify's server-side environment settings only.
4. Deploy the Netlify site. Set the website's Backend AI API URL to `https://YOUR_SITE/.netlify/functions/generate`.
5. Deploy the same repository to a Node host for the MCP service, set `OPENAI_API_KEY` and `MCP_API_TOKEN`, then run `npm run start:mcp`. The MCP endpoint is `https://YOUR_MCP_HOST/mcp`; configure its client with an Authorization Bearer token.
6. Publish the revised `storage.rules` in Firebase Storage Rules.

### Security and test notes

The function and MCP endpoint enforce bearer authentication, payload limits, exact-origin CORS on the website endpoint, and per-process request throttling. The included in-memory throttles are best-effort per server instance; use a shared Redis/managed rate-limit store for multi-instance production deployments. Rotate credentials if they were ever exposed. Never place OpenAI or MCP secrets in browser code, Firebase Web config, or Git.

Run `npm test` for the included smoke test. A successful GitHub commit does not mean Netlify, Firebase, or the MCP host has been deployed or live-tested.
