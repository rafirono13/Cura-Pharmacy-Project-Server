import admin from "firebase-admin";

import serviceAccount from "../../FirebaseServiceAccountKey.json" assert { type: "json" };

// Initialize the Firebase Admin SDK
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

console.log("🔥 Firebase Admin initialized.");

export default admin;
