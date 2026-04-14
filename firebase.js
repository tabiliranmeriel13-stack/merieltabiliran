// firebase.js
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, initializeAuth, getReactNativePersistence } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getFirestore } from "firebase/firestore";
import { Platform } from "react-native";

// Your Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyDRSooe67pWQAXfUjIBK9HYdzywlsOk8No",
  authDomain: "pathfit-f193b.firebaseapp.com",
  projectId: "pathfit-f193b",
  storageBucket: "pathfit-f193b.appspot.com",
  messagingSenderId: "448369073145",
  appId: "1:448369073145:web:7fab9a69d09a451a9cbb28",
};

// Prevent duplicate initialization
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Initialize Auth
let auth;
if (Platform.OS === "web") {
  auth = getAuth(app); // default web persistence
} else {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
}

// Firestore (works for Web & Mobile)
const db = getFirestore(app);

export { app, auth, db };