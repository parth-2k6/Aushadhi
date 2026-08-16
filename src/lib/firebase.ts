// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyD7-acRd0i06vR1i2bcFYo8q_MHQDePIf8",
  authDomain: "studio-2287410728-e7aca.firebaseapp.com",
  databaseURL: "https://studio-2287410728-e7aca-default-rtdb.firebaseio.com",
  projectId: "studio-2287410728-e7aca",
  storageBucket: "studio-2287410728-e7aca.firebasestorage.app",
  messagingSenderId: "319537976309",
  appId: "1:319537976309:web:cee1aa3e90a30f5549c6bc"
};


let app: FirebaseApp;
let secondaryApp: FirebaseApp;

if (getApps().length === 0) {
    app = initializeApp(firebaseConfig);
    secondaryApp = initializeApp(firebaseConfig, "secondary");
} else {
    app = getApp();
    secondaryApp = getApp("secondary");
}


const auth = getAuth(app);
const secondaryAuth = getAuth(secondaryApp);
const db = getFirestore(app);

export { app, auth, db, secondaryAuth };
