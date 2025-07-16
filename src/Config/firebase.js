import admin from "firebase-admin";
import { createRequire } from "module";

let serviceAccount;

// This code is smart. It checks for the Vercel secret first.
if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  // If it's on Vercel, it uses the Vercel secret.
  serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
} else {
  // If it's on your computer, it uses your local JSON file.
  const require = createRequire(import.meta.url);
  serviceAccount = require("../../FirebaseServiceAccountKey.json");
}

// This prevents the app from crashing.
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
  console.log("🔥 Firebase Admin initialized.");
}

export default admin;
