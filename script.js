import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  arrayUnion,
  deleteDoc,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Initialize Firebase (from the script tag in index.html)
const auth = window.firebaseAuth;
const db = window.firebaseDb;
const {
  collection: firestoreCollection,
  addDoc: firestoreAddDoc,
  serverTimestamp: firestoreServerTimestamp,
  query: firestoreQuery,
  orderBy: firestoreOrderBy,
  onSnapshot: firestoreOnSnapshot,
  doc: firestoreDoc,
  updateDoc: firestoreUpdateDoc,
  arrayUnion: firestoreArrayUnion,
  deleteDoc: firestoreDeleteDoc,
} = window.firebaseFirestore;

// --- UI Elements ---
const loginBtn = document.getElementById("loginBtn");
const signupBtn = document.getElementById("signupBtn");
const logoutBtn = document.getElementById("logoutBtn");
const loggedInUserEmailSpan = document.getElementById("loggedInUserEmail");

const authFormsSection = document.getElementById("authForms");
const loginFormDiv = document.getElementById("loginForm");
const signupFormDiv = document.getElementById("signupForm");

const loginEmailInput = document.getElementById("loginEmail");
const loginPasswordInput = document.getElementById("loginPassword");
const loginSubmitBtn = document.getElementById("loginSubmit");
const loginError = document.getElementById("loginError");

const signupEmailInput = document.getElementById("signupEmail");
const signupPasswordInput = document.getElementById("signupPassword");
const signupSubmitBtn = document.getElementById("signupSubmit");
const signupError = document.getElementById("signupError");

const mainAppSection = document.getElementById("mainApp");
const showCreateSessionFormBtn = document.getElementById(
  "showCreateSessionFormBtn"
);
const createSessionSection = document.getElementById("createSessionSection");
const cancelCreateSessionBtn = document.getElementById(
  "cancelCreateSessionBtn"
);
const createSessionForm = document.getElementById("createSessionForm");
const createSessionError = document.getElementById("createSessionError");

const sessionTitleInput = document.getElementById("sessionTitle");
const sessionDescriptionInput = document.getElementById("sessionDescription");
const sessionLocationInput = document.getElementById("sessionLocation");
const sessionTimeInput = document.getElementById("sessionTime");
const sessionMaxParticipantsInput = document.getElementById(
  "sessionMaxParticipants"
);

const sessionsListDiv = document.getElementById("sessionsList");
const noSessionsMessage = document.getElementById("noSessionsMessage");

let currentUser = null; // To store the currently logged-in user object

// --- Authentication Listeners and Handlers ---

// Listen for auth state changes
onAuthStateChanged(auth, (user) => {
  if (user) {
    // User is logged in
    currentUser = user;
    loggedInUserEmailSpan.textContent = user.email;

    // Show/Hide UI elements
    loginBtn.style.display = "none";
    signupBtn.style.display = "none";
    logoutBtn.style.display = "inline-block";
    loggedInUserEmailSpan.style.display = "inline-block";

    authFormsSection.style.display = "none";
    mainAppSection.style.display = "block";

    // Start listening for sessions
    listenForSessions();
  } else {
    // User is logged out
    currentUser = null;
    loggedInUserEmailSpan.textContent = "";

    // Show/Hide UI elements
    loginBtn.style.display = "inline-block";
    signupBtn.style.display = "inline-block";
    logoutBtn.style.display = "none";
    loggedInUserEmailSpan.style.display = "none";

    authFormsSection.style.display = "block";
    mainAppSection.style.display = "none";
    sessionsListDiv.innerHTML = ""; // Clear sessions list
    noSessionsMessage.style.display = "block"; // Show no sessions message
  }
});

// Switch between login and signup forms
loginBtn.addEventListener("click", () => {
  loginFormDiv.style.display = "block";
  signupFormDiv.style.display = "none";
  loginError.textContent = "";
});

signupBtn.addEventListener("click", () => {
  signupFormDiv.style.display = "block";
  loginFormDiv.style.display = "none";
  signupError.textContent = "";
});

// Handle Login
loginSubmitBtn.addEventListener("click", async () => {
  const email = loginEmailInput.value;
  const password = loginPasswordInput.value;
  loginError.textContent = "";

  if (!email || !password) {
    loginError.textContent = "Please enter both email and password.";
    return;
  }

  try {
    await signInWithEmailAndPassword(auth, email, password);
    // UI updated by onAuthStateChanged listener
    loginEmailInput.value = "";
    loginPasswordInput.value = "";
  } catch (error) {
    console.error("Login failed:", error.message);
    loginError.textContent = "Login failed: " + formatFirebaseError(error.code);
  }
});

// Handle Signup
signupSubmitBtn.addEventListener("click", async () => {
  const email = signupEmailInput.value;
  const password = signupPasswordInput.value;
  signupError.textContent = "";

  if (!email || !password) {
    signupError.textContent = "Please enter both email and password.";
    return;
  }
  if (password.length < 6) {
    signupError.textContent = "Password should be at least 6 characters.";
    return;
  }

  try {
    await createUserWithEmailAndPassword(auth, email, password);
    // UI updated by onAuthStateChanged listener
    signupEmailInput.value = "";
    signupPasswordInput.value = "";
  } catch (error) {
    console.error("Signup failed:", error.message);
    signupError.textContent =
      "Signup failed: " + formatFirebaseError(error.code);
  }
});

// Handle Logout
logoutBtn.addEventListener("click", async () => {
  try {
    await signOut(auth);
    // UI updated by onAuthStateChanged listener
  } catch (error) {
    console.error("Logout failed:", error.message);
  }
});

// Helper to format Firebase auth errors
function formatFirebaseError(errorCode) {
  switch (errorCode) {
    case "auth/invalid-email":
      return "Invalid email address.";
    case "auth/user-disabled":
      return "This user account has been disabled.";
    case "auth/user-not-found":
      return "No user found with this email.";
    case "auth/wrong-password":
      return "Incorrect password.";
    case "auth/email-already-in-use":
      return "Email is already in use.";
    case "auth/weak-password":
      return "Password is too weak.";
    default:
      return "An unknown error occurred. Please try again.";
  }
}

// --- Create Session Functionality ---

showCreateSessionFormBtn.addEventListener("click", () => {
  createSessionSection.style.display = "block";
  sessionsListDiv.style.display = "none"; // Hide session list while creating
  showCreateSessionFormBtn.style.display = "none"; // Hide create button
  createSessionError.textContent = "";
});

cancelCreateSessionBtn.addEventListener("click", () => {
  createSessionSection.style.display = "none";
  sessionsListDiv.style.display = "grid"; // Show session list
  showCreateSessionFormBtn.style.display = "block"; // Show create button
  createSessionForm.reset(); // Clear form
});

createSessionForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  createSessionError.textContent = "";

  if (!currentUser) {
    createSessionError.textContent =
      "You must be logged in to create a session.";
    return;
  }

  const title = sessionTitleInput.value.trim();
  const description = sessionDescriptionInput.value.trim();
  const location = sessionLocationInput.value.trim();
  const time = sessionTimeInput.value; // This will be a datetime-local string
  const maxParticipants = parseInt(sessionMaxParticipantsInput.value, 10);

  if (
    !title ||
    !description ||
    !location ||
    !time ||
    isNaN(maxParticipants) ||
    maxParticipants < 1
  ) {
    createSessionError.textContent = "Please fill in all fields correctly.";
    return;
  }

  try {
    await firestoreAddDoc(firestoreCollection(db, "sessions"), {
      hostEmail: currentUser.email, // Store host's email
      hostName: currentUser.email.split("@")[0], // Simple host name from email for demo
      title,
      description,
      location,
      time: new Date(time).toISOString(), // Convert to ISO string for Firebase timestamp
      maxParticipants,
      currentParticipants: [currentUser.email], // Host is the first participant
      createdAt: firestoreServerTimestamp(),
    });

    alert("Hangout created successfully!");
    createSessionForm.reset();
    createSessionSection.style.display = "none";
    sessionsListDiv.style.display = "grid";
    showCreateSessionFormBtn.style.display = "block";
  } catch (error) {
    console.error("Error creating session:", error);
    createSessionError.textContent =
      "Failed to create hangout: " + error.message;
  }
});

// --- List Sessions Functionality (Real-time) ---

function listenForSessions() {
  // Query for upcoming sessions, ordered by time
  const sessionsQuery = firestoreQuery(
    firestoreCollection(db, "sessions"),
    firestoreOrderBy("time", "asc") // Order by time ascending
  );

  // Set up real-time listener
  firestoreOnSnapshot(
    sessionsQuery,
    (snapshot) => {
      sessionsListDiv.innerHTML = ""; // Clear existing list
      const sessions = [];

      snapshot.forEach((doc) => {
        const session = { id: doc.id, ...doc.data() };
        // Only show sessions that are in the future
        if (new Date(session.time) > new Date()) {
          sessions.push(session);
        }
      });

      if (sessions.length === 0) {
        noSessionsMessage.style.display = "block";
      } else {
        noSessionsMessage.style.display = "none";
        sessions.forEach(renderSessionCard);
      }
    },
    (error) => {
      console.error("Error listening to sessions:", error);
      sessionsListDiv.innerHTML =
        '<p class="error-message">Error loading sessions.</p>';
    }
  );
}

function renderSessionCard(session) {
  const sessionCard = document.createElement("div");
  sessionCard.classList.add("session-card");

  const sessionTime = new Date(session.time);
  const options = {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  };
  const formattedTime = sessionTime.toLocaleDateString(undefined, options);

  const currentParticipantsCount = session.currentParticipants
    ? session.currentParticipants.length
    : 0;
  const isFull = currentParticipantsCount >= session.maxParticipants;
  const hasJoined =
    currentUser &&
    session.currentParticipants &&
    session.currentParticipants.includes(currentUser.email);

  sessionCard.innerHTML = `
        <h3>${session.title}</h3>
        <p class="host-info">Host: ${session.hostName}</p>
        <p>${session.description}</p>
        <div class="location-time">
            <span>Location: ${session.location}</span>
            <span>Time: ${formattedTime}</span>
        </div>
        <div class="participants-info">
            <span>${currentParticipantsCount}/${
    session.maxParticipants
  }</span> Participants
        </div>
        <button class="join-button" data-id="${session.id}"
                ${!currentUser || isFull || hasJoined ? "disabled" : ""}>
            ${
              !currentUser
                ? "Login to Join"
                : hasJoined
                ? "Joined"
                : isFull
                ? "Full"
                : "Join"
            }
        </button>
    `;

  const joinButton = sessionCard.querySelector(".join-button");
  if (currentUser && !isFull && !hasJoined) {
    joinButton.addEventListener("click", () => joinSession(session.id));
  }

  sessionsListDiv.appendChild(sessionCard);
}

function renderSessionCard(session) {
  const sessionCard = document.createElement("div");
  sessionCard.classList.add("session-card");

  const sessionTime = new Date(session.time);
  const options = {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  };
  const formattedTime = sessionTime.toLocaleDateString(undefined, options);

  const currentParticipantsCount = session.currentParticipants
    ? session.currentParticipants.length
    : 0;
  const isFull = currentParticipantsCount >= session.maxParticipants;
  const hasJoined =
    currentUser &&
    session.currentParticipants &&
    session.currentParticipants.includes(currentUser.email);

  // Determine if the current user is the host
  const isHost = currentUser && currentUser.email === session.hostEmail;

  sessionCard.innerHTML = `
        <h3>${session.title}</h3>
        <p class="host-info">Host: ${session.hostName}</p>
        <p>${session.description}</p>
        <div class="location-time">
            <span>Location: ${session.location}</span>
            <span>Time: ${formattedTime}</span>
        </div>
        <div class="participants-info">
            <span>${currentParticipantsCount}/${
    session.maxParticipants
  }</span> Participants
        </div>
        <div class="card-actions">
            <button class="join-button" data-id="${session.id}"
                    ${!currentUser || isFull || hasJoined ? "disabled" : ""}>
                ${
                  !currentUser
                    ? "Login to Join"
                    : hasJoined
                    ? "Joined"
                    : isFull
                    ? "Full"
                    : "Join"
                }
            </button>
            ${
              isHost
                ? `<button class="delete-button" data-id="${session.id}">Delete</button>`
                : ""
            }
        </div>
    `;

  const joinButton = sessionCard.querySelector(".join-button");
  if (currentUser && !isFull && !hasJoined) {
    joinButton.addEventListener("click", () => joinSession(session.id));
  }

  // Add event listener for delete button IF it exists
  const deleteButton = sessionCard.querySelector(".delete-button");
  if (deleteButton) {
    deleteButton.addEventListener("click", () => {
      if (confirm("Are you sure you want to delete this hangout?")) {
        deleteSession(session.id);
      }
    });
  }

  sessionsListDiv.appendChild(sessionCard);
}

// --- Join Session Functionality ---

async function joinSession(sessionId) {
  if (!currentUser) {
    alert("Please log in to join a hangout.");
    return;
  }

  const sessionRef = firestoreDoc(db, "sessions", sessionId);

  try {
    await firestoreUpdateDoc(sessionRef, {
      currentParticipants: firestoreArrayUnion(currentUser.email),
    });
    alert("You have joined the hangout!");
    // UI will update automatically via onSnapshot listener
  } catch (error) {
    console.error("Error joining session:", error);
    alert("Failed to join hangout: " + error.message);
  }
}

// --- NEW: Delete Session Functionality ---
async function deleteSession(sessionId) {
  if (!currentUser) {
    alert("You must be logged in to delete a hangout."); // Should be caught by UI, but good to have.
    return;
  }

  try {
    await firestoreDeleteDoc(firestoreDoc(db, "sessions", sessionId));
    alert("Hangout deleted successfully!");
    // UI will update automatically via onSnapshot listener
  } catch (error) {
    console.error("Error deleting session:", error);
    alert("Failed to delete hangout: " + error.message);
  }
}

// Initial call to hide/show forms on page load before auth state is determined
// This will be overridden by onAuthStateChanged if a user is already logged in
authFormsSection.style.display = "block";
mainAppSection.style.display = "none";
loginFormDiv.style.display = "block";
signupFormDiv.style.display = "none";
