/**
 * Firebase Authentication & Firestore Service
 * 
 * Supports both live Firebase (v10 modular SDK) and a transparent demo/mock mode
 * when API keys are not yet configured in environment variables.
 */

// Default configuration placeholder - read from window.__FIREBASE_CONFIG__ or process env
const firebaseConfig = window.__FIREBASE_CONFIG__ || {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};

export const isFirebaseConfigured = () => {
  return Boolean(
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    !firebaseConfig.apiKey.includes("YOUR_")
  );
};

// Module state
let auth = null;
let db = null;
let firebaseInitialized = false;
let authSubscribers = [];
let currentUser = null;

// Mock session key in localStorage for zero-config demonstration mode
const MOCK_AUTH_STORAGE_KEY = "aq_assistant_mock_auth_user";
const MOCK_USERS_DB_KEY = "aq_assistant_mock_firestore_users";

// Initialize mock storage if needed
function getMockUsers() {
  try {
    return JSON.parse(localStorage.getItem(MOCK_USERS_DB_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveMockUser(uid, data) {
  try {
    const users = getMockUsers();
    users[uid] = { ...(users[uid] || {}), ...data, updatedAt: new Date().toISOString() };
    localStorage.setItem(MOCK_USERS_DB_KEY, JSON.stringify(users));
  } catch (err) {
    console.warn("Could not save mock user to localStorage", err);
  }
}

// Dynamically load Firebase SDK via ES modules from official CDN if configured
async function initFirebase() {
  if (firebaseInitialized) return;

  if (isFirebaseConfigured()) {
    try {
      const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js");
      const { getAuth, onAuthStateChanged } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js");
      const { getFirestore } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js");

      const app = initializeApp(firebaseConfig);
      auth = getAuth(app);
      db = getFirestore(app);
      firebaseInitialized = true;

      // Real auth listener
      onAuthStateChanged(auth, async (user) => {
        if (user) {
          currentUser = {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName || user.email.split("@")[0],
            photoURL: user.photoURL,
            emailVerified: user.emailVerified
          };
          // Fetch profile from Firestore
          try {
            const profile = await getUserProfile(user.uid);
            if (profile) {
              currentUser.city = profile.city || "Delhi";
              currentUser.displayName = profile.name || currentUser.displayName;
            }
          } catch (e) {
            console.warn("Could not fetch user profile from Firestore:", e);
          }
        } else {
          currentUser = null;
        }
        notifySubscribers(currentUser);
      });

      console.info("[Auth] Firebase Auth & Firestore connected successfully.");
      return;
    } catch (err) {
      console.warn("[Auth] Failed to load remote Firebase SDK, falling back to local session store:", err);
    }
  }

  // Fallback / Demo Mode initialization
  try {
    const stored = localStorage.getItem(MOCK_AUTH_STORAGE_KEY);
    if (stored) {
      currentUser = JSON.parse(stored);
    }
  } catch {
    currentUser = null;
  }
  firebaseInitialized = true;
  notifySubscribers(currentUser);
}

function notifySubscribers(user) {
  authSubscribers.forEach((cb) => {
    try {
      cb(user);
    } catch (err) {
      console.error("Auth subscriber error:", err);
    }
  });
}

/**
 * Subscribe to auth state changes
 * @param {Function} callback (user) => void
 * @returns {Function} unsubscribe function
 */
export function subscribeAuth(callback) {
  authSubscribers.push(callback);
  // Initial call with current state
  if (firebaseInitialized) {
    callback(currentUser);
  } else {
    initFirebase().then(() => callback(currentUser));
  }

  return () => {
    authSubscribers = authSubscribers.filter((cb) => cb !== callback);
  };
}

/**
 * Get the currently authenticated user synchronously
 */
export function getCurrentUser() {
  return currentUser;
}

/**
 * Sign In with Email & Password
 */
export async function loginWithEmail(email, password) {
  await initFirebase();

  if (isFirebaseConfigured() && auth) {
    const { signInWithEmailAndPassword } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js");
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const profile = await getUserProfile(userCredential.user.uid);
    currentUser = {
      uid: userCredential.user.uid,
      email: userCredential.user.email,
      displayName: profile?.name || userCredential.user.displayName || email.split("@")[0],
      city: profile?.city || "Delhi"
    };
    notifySubscribers(currentUser);
    return currentUser;
  }

  // Demo / local mode
  const users = getMockUsers();
  const found = Object.values(users).find((u) => u.email.toLowerCase() === email.toLowerCase());

  if (found && found.passwordHash && found.passwordHash !== btoa(password)) {
    const err = new Error("Wrong password, try again");
    err.code = "auth/wrong-password";
    throw err;
  }

  const uid = found ? found.uid : "mock_" + Math.random().toString(36).substring(2, 9);
  currentUser = {
    uid,
    email,
    displayName: found?.name || email.split("@")[0],
    city: found?.city || "Delhi"
  };

  localStorage.setItem(MOCK_AUTH_STORAGE_KEY, JSON.stringify(currentUser));
  notifySubscribers(currentUser);
  return currentUser;
}

/**
 * Register with Email, Password, Name, and City
 */
export async function registerWithEmail(email, password, name, city) {
  await initFirebase();

  if (isFirebaseConfigured() && auth) {
    const { createUserWithEmailAndPassword, updateProfile } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js");
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Update Auth displayName
    await updateProfile(user, { displayName: name });

    // Store profile in Firestore: users/{uid}
    await saveUserProfile(user.uid, {
      name,
      email,
      city: city || "Delhi",
      createdAt: new Date().toISOString()
    });

    currentUser = {
      uid: user.uid,
      email: user.email,
      displayName: name,
      city: city || "Delhi"
    };
    notifySubscribers(currentUser);
    return currentUser;
  }

  // Demo / local mode
  const users = getMockUsers();
  const existing = Object.values(users).find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    const err = new Error("An account with this email already exists");
    err.code = "auth/email-already-in-use";
    throw err;
  }

  const uid = "mock_" + Math.random().toString(36).substring(2, 9);
  const newProfile = {
    uid,
    name,
    email,
    city: city || "Delhi",
    passwordHash: btoa(password),
    createdAt: new Date().toISOString()
  };

  saveMockUser(uid, newProfile);
  currentUser = {
    uid,
    name,
    email,
    displayName: name,
    city: city || "Delhi"
  };

  localStorage.setItem(MOCK_AUTH_STORAGE_KEY, JSON.stringify(currentUser));
  notifySubscribers(currentUser);
  return currentUser;
}

/**
 * Sign In / Sign Up with Google
 */
export async function loginWithGoogle() {
  await initFirebase();

  if (isFirebaseConfigured() && auth) {
    const { GoogleAuthProvider, signInWithPopup } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js");
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    const user = result.user;

    // Fetch or create profile in Firestore
    let profile = await getUserProfile(user.uid);
    if (!profile) {
      profile = {
        name: user.displayName || "Air Assistant User",
        email: user.email,
        city: "Delhi",
        createdAt: new Date().toISOString()
      };
      await saveUserProfile(user.uid, profile);
    }

    currentUser = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || profile.name,
      photoURL: user.photoURL,
      city: profile.city || "Delhi"
    };
    notifySubscribers(currentUser);
    return currentUser;
  }

  // Demo / local mode Google simulation
  const uid = "google_user_" + Math.random().toString(36).substring(2, 7);
  currentUser = {
    uid,
    email: "alex.environmental@gmail.com",
    displayName: "Alex Rivera",
    city: "Delhi"
  };

  saveMockUser(uid, {
    uid,
    name: "Alex Rivera",
    email: "alex.environmental@gmail.com",
    city: "Delhi",
    provider: "google",
    createdAt: new Date().toISOString()
  });

  localStorage.setItem(MOCK_AUTH_STORAGE_KEY, JSON.stringify(currentUser));
  notifySubscribers(currentUser);
  return currentUser;
}

/**
 * Send Password Reset Email
 */
export async function resetPassword(email) {
  await initFirebase();

  if (isFirebaseConfigured() && auth) {
    const { sendPasswordResetEmail } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js");
    await sendPasswordResetEmail(auth, email);
    return true;
  }

  // Demo mode: simulate delay and success
  await new Promise((r) => setTimeout(r, 600));
  return true;
}

/**
 * Sign Out
 */
export async function logoutUser() {
  await initFirebase();

  if (isFirebaseConfigured() && auth) {
    const { signOut } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js");
    await signOut(auth);
  }

  localStorage.removeItem(MOCK_AUTH_STORAGE_KEY);
  currentUser = null;
  notifySubscribers(null);
}

/**
 * Get User Profile from Firestore
 */
export async function getUserProfile(uid) {
  if (isFirebaseConfigured() && db) {
    try {
      const { doc, getDoc } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js");
      const docRef = doc(db, "users", uid);
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        return snapshot.data();
      }
    } catch (e) {
      console.warn("Firestore fetch error:", e);
    }
  }

  const users = getMockUsers();
  return users[uid] || null;
}

/**
 * Save User Profile in Firestore: users/{uid}
 */
export async function saveUserProfile(uid, data) {
  if (isFirebaseConfigured() && db) {
    try {
      const { doc, setDoc } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js");
      const docRef = doc(db, "users", uid);
      await setDoc(docRef, data, { merge: true });
      return;
    } catch (e) {
      console.warn("Firestore save error:", e);
    }
  }

  saveMockUser(uid, data);
}

/**
 * Human-friendly Firebase Error Code Parser
 */
export function getAuthErrorMessage(error) {
  if (!error) return "An unexpected error occurred. Please try again.";

  const code = error.code || "";
  const msg = error.message || "";

  switch (code) {
    case "auth/invalid-email":
      return "That email address doesn't look right. Please check for typos.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Incorrect email or password. Please verify and try again.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in instead.";
    case "auth/weak-password":
      return "Password is too weak. Please use at least 8 characters with a mix of letters and numbers.";
    case "auth/too-many-requests":
      return "Too many failed attempts. For your security, please wait a few minutes before trying again.";
    case "auth/network-request-failed":
      return "Network connection error. Please check your internet connection.";
    case "auth/popup-closed-by-user":
      return "Sign-in cancelled. The Google popup was closed before completion.";
    case "auth/cancelled-popup-request":
      return "Another authentication request is currently in progress.";
    case "auth/operation-not-allowed":
      return "This sign-in method is not enabled in Firebase Console. Please check Authentication settings.";
    default:
      if (msg && !msg.startsWith("Firebase:")) {
        return msg;
      }
      return "Authentication failed. Please verify your credentials and try again.";
  }
}
