
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyApV8jjHLNqst-V1iBnDyXv84mqQnTC3pY",
  authDomain: "dai-bmc-98139875-d03f2.firebaseapp.com",
  databaseURL: "https://dai-bmc-98139875-d03f2-default-rtdb.firebaseio.com",
  projectId: "dai-bmc-98139875-d03f2",
  storageBucket: "dai-bmc-98139875-d03f2.firebasestorage.app",
  messagingSenderId: "981049239420",
  appId: "1:981049239420:web:61419483dc1195282d26f9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const auth = getAuth(app);

// Configure Google Auth Provider
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
  // Uncomment to restrict to specific domain:
  // hd: 'yourdomain.com'  // Replace with your Google Workspace domain
});
