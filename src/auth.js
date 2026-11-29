const admin = require("firebase-admin");
let app;
function getAdmin() {
  if (app) return app;
  if (admin.apps.length) { app = admin.app(); return app; }
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (raw) app = admin.initializeApp({ credential: admin.credential.cert(JSON.parse(raw)) });
  else app = admin.initializeApp({ credential: admin.credential.applicationDefault() });
  return app;
}
async function verifyBearer(header) {
  if (!header || !header.startsWith("Bearer ") || !header.slice(7).trim()) {
    const error = new Error("Authentication required"); error.statusCode = 401; throw error;
  }
  try { return await getAdmin().auth().verifyIdToken(header.slice(7).trim(), true); }
  catch { const error = new Error("Invalid or expired authentication token"); error.statusCode = 401; throw error; }
}
module.exports = { verifyBearer };