import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { auth, db } from "./firebase-config.js";

const EMAIL_DOMAIN = "@riskshield.demo";

function formatAccountId(accountId) {
  return accountId.trim().toUpperCase();
}

function toInternalEmail(cleanId) {
  return cleanId.toLowerCase() + EMAIL_DOMAIN;
}

async function fetchUserProfile(cleanId) {
  const userRef = doc(db, "users", cleanId);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    return null;
  }

  return {
    accountId: cleanId,
    role: userSnap.data().role,
    displayName: userSnap.data().displayName
  };
}

async function loginUser(accountId, password) {
  if (!accountId || !password) {
    return {
      success: false,
      user: null,
      errorMessage: "Please enter both Account ID and Password."
    };
  }

  const cleanId = formatAccountId(accountId);
  const email = toInternalEmail(cleanId);

  try {
    await signInWithEmailAndPassword(auth, email, password);
    const profile = await fetchUserProfile(cleanId);

    if (!profile) {
      await signOut(auth);
      return {
        success: false,
        user: null,
        errorMessage: "Account role record not found in system."
      };
    }

    return {
      success: true,
      user: profile,
      errorMessage: null
    };
  } catch (error) {
    return {
      success: false,
      user: null,
      errorMessage: "Invalid Account ID or Password."
    };
  }
}

async function logoutUser() {
  try {
    await signOut(auth);
    return { success: true };
  } catch (error) {
    return { success: false };
  }
}

function watchAuthState(callback) {
  onAuthStateChanged(auth, async (firebaseUser) => {
    if (!firebaseUser) {
      callback(null);
      return;
    }

    try {
      const email = firebaseUser.email;
      const cleanId = email.split("@")[0].toUpperCase();
      const profile = await fetchUserProfile(cleanId);
      callback(profile);
    } catch (error) {
      callback(null);
    }
  });
}

export { loginUser, logoutUser, watchAuthState };