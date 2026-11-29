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
