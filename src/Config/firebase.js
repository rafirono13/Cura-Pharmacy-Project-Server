import admin from "firebase-admin";
// ES Modules allow you to import JSON files directly
import serviceAccount from "../../serviceAccountKey.json" assert { type: "json" };

// Initialize the Firebase Admin SDK
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

console.log("🔥 Firebase Admin initialized.");

// Export the initialized admin object
export default admin;
