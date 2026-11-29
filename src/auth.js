const admin = require("firebase-admin");
let app;
function getAdmin() {
  if (app) return app;
  if (admin.apps.length) { app = admin.app(); return app; }
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  try {
    if (raw) app = admin.initializeApp({ credential: admin.credential.cert(JSON.parse(raw)) });
    else app = admin.initializeApp({ credential: admin.credential.applicationDefault() });
    return app;
  } catch {
    const error = new Error("Firebase Admin is not configured on the server");
    error.statusCode = 503;
    throw error;
  }
}
async function verifyBearer(header) {
  if (!header || !header.startsWith("Bearer ") || !header.slice(7).trim()) {
    const error = new Error("Authentication required"); error.statusCode = 401; throw error;
  }
  let firebaseAuth;
  try { firebaseAuth = getAdmin().auth(); }
  catch (error) { throw error; }
  try { return await firebaseAuth.verifyIdToken(header.slice(7).trim(), true); }
  catch { const error = new Error("Invalid or expired authentication token"); error.statusCode = 401; throw error; }
}
module.exports = { verifyBearer };
