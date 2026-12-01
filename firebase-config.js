import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCpOT6ZLgUZBQT3yiVhwZdadJH9HXB4hgc",
  authDomain: "riskshield-engine.firebaseapp.com",
  projectId: "riskshield-engine",
  storageBucket: "riskshield-engine.firebasestorage.app",
  messagingSenderId: "464819446831",
  appId: "1:464819446831:web:d5bc8377dd925c062112da",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };