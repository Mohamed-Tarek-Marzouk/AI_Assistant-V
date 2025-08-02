
// Import the functions you need from the SDKs you need
import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, type Auth } from "firebase/auth";
import { 
  getFirestore, 
  initializeFirestore, 
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore, 
  disableNetwork, 
  enableNetwork 
} from "firebase/firestore";
import { getMessaging } from "firebase/messaging";

// Your web app's Firebase configuration
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
let googleProvider: GoogleAuthProvider;

const configIsValid = firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId;

if (!configIsValid) {
    console.error(`
      ********************************************************************************
      *
      *  FIREBASE INITIALIZATION FAILED
      *
      *  Your Firebase configuration is missing. To fix this, you need to:
      *
      *  1. Go to your Firebase project settings in the Firebase Console.
      *  2. Find your Web App's configuration details.
      *  3. Copy the values into the .env file at the root of this project.
      *
      *  The .env file should look like this, with your actual values:
      *
      *  NEXT_PUBLIC_FIREBASE_API_KEY=YourApiKey
      *  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=YourAuthDomain
      *  NEXT_PUBLIC_FIREBASE_PROJECT_ID=YourProjectId
      *  ... and so on for all the required keys.
      *
      *  The application will not function correctly until this is resolved.
      *
      ********************************************************************************
    `);
    // Assign dummy objects to prevent crashes on import, though functionality will be broken.
    // @ts-ignore
    app = {};
    // @ts-ignore
    auth = {};
    // @ts-ignore
    db = {};
    // @ts-ignore
    googleProvider = {};

} else {
    if (getApps().length === 0) {
        app = initializeApp(firebaseConfig);
        console.log("Firebase initialized successfully with Project ID:", firebaseConfig.projectId);
    } else {
        app = getApps()[0]!;
        console.log("Firebase app already initialized.");
    }

    try {
      db = initializeFirestore(app, {
        localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
      });
      console.log("Firebase Firestore: Offline persistence enabled successfully.");
    } catch (error: any) {
      if (error.code === 'failed-precondition') {
        console.warn("Firebase Firestore: Offline persistence failed (failed-precondition).");
      } else if (error.code === 'unimplemented') {
        console.warn("Firebase Firestore: Offline persistence failed (unimplemented).");
      } else {
        console.error("Firebase Firestore: Error initializing with persistence:", error);
      }
      db = getFirestore(app);
      console.warn("Firebase Firestore: Falling back to in-memory cache.");
    }
    
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
    
    if (typeof window !== "undefined") {
        try {
            getMessaging(app);
        } catch (e) {
            console.error("Firebase Messaging not supported in this environment.", e);
        }
    }
}

export { app, auth, db, googleProvider, disableNetwork, enableNetwork };
