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
Publish `firestore.rules` in Firestore > Rules and `storage.rules` in Storage > Rules. These rules restrict each user's records and media to their own Firebase UID. Storage uploads allow JPEG/PNG/WebP photos under 8 MB and MP4/QuickTime/WEBM videos under 50 MB.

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
- AI generator uses the MCP tools through a protected Netlify function
- TikTok final publishing remains a manual handoff; direct publishing requires TikTok's official API approval and OAuth flow
- Firebase Web config is intended for client use; Security Rules are essential

## MCP integration architecture

The website calls the Netlify function at `/.netlify/functions/generate`. The function verifies the Firebase ID token, then connects to the Render MCP endpoint using the server-side bearer token. The MCP server calls the shared `src/content.js` module, which keeps the OpenAI API key on Render only.

Available MCP tools:
- `generate_caption`
- `generate_hook`
- `generate_script`
- `generate_hashtag`

### Render environment variables
- `OPENAI_API_KEY`: OpenAI secret key (secret).
- `MCP_API_TOKEN`: long random bearer token (secret).

### Netlify environment variables
Set these in the Netlify site settings, not in browser code:
- `MCP_SERVER_URL`: `https://tiktok-creator-studio-mcp.onrender.com/mcp`
- `MCP_API_TOKEN`: the exact same secret value configured on Render (secret).
- `FIREBASE_SERVICE_ACCOUNT_JSON`: Firebase Admin service-account JSON for verifying Firebase ID tokens (secret).
- `ALLOWED_ORIGINS`: exact website origin, e.g. `https://tiktok-creator-studio.netlify.app`.

Do not paste secrets into chat or commit them to GitHub. After changing Netlify environment variables, trigger a new site deploy. Set the website's **Backend AI API URL** to `https://tiktok-creator-studio.netlify.app/.netlify/functions/generate`.

### Free-tier notes
Render Free may sleep while idle, so the first MCP request can take longer while it wakes. Netlify Functions and Render Free usage are subject to their current quotas and may change. OpenAI API usage is billed separately; free hosting does not mean unlimited AI generation.

### Security and test notes
The function and MCP endpoint enforce bearer authentication, payload limits, exact-origin CORS on the website endpoint, and per-process request throttling. The included in-memory throttles are best-effort per server instance; use a shared rate-limit store for multi-instance production deployments. Rotate credentials if they were ever exposed. Never place OpenAI or MCP secrets in browser code, Firebase Web config, or Git.

Run `npm test` for the included smoke tests.


## Photo and video uploads
The Creator Studio accepts one photo (JPG/PNG/WebP, up to 8 MB) or one video (MP4/MOV/WEBM, up to 50 MB). For videos, the browser extracts up to three compressed representative frames and sends those frames for visual content generation; video audio is not analyzed. The original selected media can be saved to the signed-in user's Firebase Storage folder when saving a content plan.