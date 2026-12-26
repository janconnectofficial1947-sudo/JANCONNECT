
// ==========================================
// JANCONNECT - GLOBAL SOCIAL PLATFORM
// NEW APPLICATION VERSION
// ==========================================

// FIREBASE IMPORTS
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  addDoc,
  collection,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
  where,
  getDocs,
  updateDoc,
  deleteDoc,
  runTransaction,
  limit
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// SUPABASE IMPORT
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ======================================
// JANCONNECT - FIREBASE CONFIGURATION
// ======================================

const firebaseConfig = {
  apiKey: "AIzaSyDPFNQyCJkJOazFgy27SukqXXQCMZl8GXE",
  authDomain: "janconnect-b4c8a.firebaseapp.com",
  projectId: "janconnect-b4c8a",
  storageBucket: "janconnect-b4c8a.firebasestorage.app",
  messagingSenderId: "648824492206",
  appId: "1:648824492206:web:7b275d042ebf9fde4a9d3f",
  measurementId: "G-83NYBZWFZ8"
};

// INITIALIZE FIREBASE
const app = initializeApp(firebaseConfig);

// FIREBASE AUTH
const auth = getAuth(app);

// FIRESTORE DATABASE
const db = getFirestore(app);

// ==========================================
// SUPABASE CONFIGURATION
// ==========================================

const SUPABASE_URL =
  "https://ghtwavuotzivqyoskmcd.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_tmXVOovUM6gHGLyLvZFsvw_8P9IB98F";

const SUPABASE_BUCKET = "janconnect-media";

// ==========================================
// INITIALIZE APPLICATION
// ==========================================

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const db = getFirestore(app);

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// ==========================================
// JANCONNECT - GLOBAL APPLICATION STATE
// ==========================================

// CURRENT USER
let currentUser = null;
let currentUserData = null;
let currentProfile = null;

// USER CONNECTIONS
let followingIds = new Set();
let followerIds = new Set();
let friendIds = new Set();

// LIVE DATABASE LISTENERS
let stopFeed = null;
let stopUser = null;
let postsUnsubscribe = null;
let notificationsUnsubscribe = null;
let messagesUnsubscribe = null;

// FEED SETTINGS
let currentFeed = "following";
let currentFeedType = "recommended";

// APP NAVIGATION
let currentPage = "home";
let isAppReady = false;
let isLoading = false;

// MEDIA SELECTION
let selectedImage = null;
let selectedVideo = null;

// APP DATA
let currentPosts = [];
let currentNotifications = [];
let currentMessages = [];

// ==========================================
// COMMON SELECTORS
// ==========================================

const $ = (selector, root = document) =>
  root.querySelector(selector);

const $$ = (selector, root = document) =>
  [...root.querySelectorAll(selector)];

// ==========================================
// SECURITY HELPER
// ==========================================

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]
  );
}

// ==========================================
// USER INITIALS
// ==========================================

function initials(name) {
  return String(name || "J")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0] || "")
    .join("")
    .toUpperCase();
}

// ==========================================
// NOTIFICATION MESSAGE
// ==========================================

function toast(message) {
  const element = $("#toast");

  if (!element) {
    console.log(message);
    return;
  }

  element.textContent = message;

  element.classList.add("show");

  clearTimeout(toast.timer);

  toast.timer = setTimeout(() => {
    element.classList.remove("show");
  }, 3000);
}

// ==========================================
// APPLICATION STATUS
// ==========================================

console.log("JANCONNECT NEW APP STARTED");
// ==========================================
// PART 2 - AUTHENTICATION SYSTEM
// ==========================================

// SHOW LOGIN / SIGNUP WINDOW

function showAuth(show = true, mode = "login") {
  const modal = $("#modal");

  if (!modal) return;

  modal.classList.toggle("hidden", !show);
  modal.style.display = show ? "flex" : "none";

  const signup = mode === "signup";

  if ($("#authTitle")) {
    $("#authTitle").textContent = signup
      ? "JANCONNECT से जुड़ें"
      : "वापसी पर स्वागत है";
  }

  if ($("#authSubtitle")) {
    $("#authSubtitle").textContent = signup
      ? "अपनी पहचान बनाएं और दुनिया से जुड़ें"
      : "अपने अकाउंट में लॉगिन करें";
  }

  if ($("#nameField")) {
    $("#nameField").hidden = !signup;
  }

  if ($("#usernameField")) {
    $("#usernameField").hidden = !signup;
  }

  if ($("#authSubmit")) {
    $("#authSubmit").textContent = signup
      ? "अकाउंट बनाएं"
      : "लॉगिन करें";
  }

  if ($("#authSwitch")) {
    $("#authSwitch").textContent = signup
      ? "पहले से अकाउंट है? लॉगिन करें"
      : "नया अकाउंट बनाएं";
  }

  modal.dataset.mode = mode;
}

// ==========================================
// CREATE UNIQUE JANCONNECT ID
// ==========================================

function createJanconnectId(uid) {
  return "JC-" +
    uid.replace(/-/g, "").slice(0, 12).toUpperCase();
}

// ==========================================
// USER REGISTRATION
// ==========================================

async function registerUser(event) {
  event.preventDefault();

  const name = $("#authName")?.value.trim();
  const username = $("#authUsername")?.value.trim().toLowerCase();
  const email = $("#authEmail")?.value.trim();
  const password = $("#authPassword")?.value;

  if (!name || !username || !email || !password) {
    return toast("कृपया सभी जानकारी भरें।");
  }

  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    return toast("Username 3 से 20 अक्षर का होना चाहिए।");
  }

  if (password.length < 6) {
    return toast("Password कम से कम 6 अक्षर का रखें।");
  }

  try {
    const credential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    const user = credential.user;

    await updateProfile(user, {
      displayName: name
    });

    const usernameRef = doc(db, "usernames", username);
    const userRef = doc(db, "users", user.uid);

    await runTransaction(db, async transaction => {
      const existing = await transaction.get(usernameRef);

      if (existing.exists()) {
        throw new Error("यह Username पहले से लिया जा चुका है।");
      }

      transaction.set(usernameRef, {
        uid: user.uid,
        createdAt: serverTimestamp()
      });

      transaction.set(userRef, {
        uid: user.uid,
        displayName: name,
        username: username,
        janconnectId: createJanconnectId(user.uid),
        photoURL: "",
        coverURL: "",
        bio: "",
        followersCount: 0,
        followingCount: 0,
        postCount: 0,
        createdAt: serverTimestamp()
      });
    });

    toast("आपका JANCONNECT अकाउंट बन गया!");

  } catch (error) {
    console.error(error);

    const messages = {
      "auth/email-already-in-use": "यह Email पहले से रजिस्टर है।",
      "auth/invalid-email": "Email सही नहीं है।",
      "auth/weak-password": "Password कमजोर है।"
    };

    toast(messages[error.code] || error.message);
  }
}

// ==========================================
// USER LOGIN
// ==========================================

async function loginUser(event) {
  event.preventDefault();

  const email = $("#authEmail")?.value.trim();
  const password = $("#authPassword")?.value;

  if (!email || !password) {
    return toast("Email और Password भरें।");
  }

  try {
    await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    toast("लॉगिन सफल रहा!");

  } catch (error) {
    console.error(error);

    toast(
      error.code === "auth/invalid-credential"
        ? "Email या Password गलत है।"
        : error.message
    );
  }
}

// ==========================================
// USER LOGOUT
// ==========================================

async function logoutUser() {
  try {
    await signOut(auth);

    toast("आप सफलतापूर्वक Logout हो गए।");

  } catch (error) {
    toast(error.message);
  }
}

// ==========================================
// AUTH FORM EVENTS
// ==========================================

$("#authForm")?.addEventListener("submit", event => {
  if ($("#modal")?.dataset.mode === "signup") {
    registerUser(event);
  } else {
    loginUser(event);
  }
});

// SWITCH LOGIN / SIGNUP

$("#authSwitch")?.addEventListener("click", () => {
  const mode = $("#modal")?.dataset.mode;

  showAuth(
    true,
    mode === "signup" ? "login" : "signup"
  );
});

// LOGOUT BUTTON

$("#logoutBtn")?.addEventListener("click", logoutUser);

$("#logoutButton")?.addEventListener("click", logoutUser);
// ======================================
// PART 3 - USER PROFILE SYSTEM
// ======================================

async function loadUserProfile(user) {
  if (!user) return;

  try {
    const userRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      currentProfile = userSnap.data();
    } else {
      currentProfile = {
        uid: user.uid,
        name: user.displayName || "JANCONNECT User",
        email: user.email || "",
        username: "",
        janconnectId: createJanconnectId(user.uid),
        bio: "",
        photoURL: "",
        coverURL: "",
        followersCount: 0,
        followingCount: 0,
        postsCount: 0,
        createdAt: serverTimestamp()
      };

      await setDoc(userRef, currentProfile);
    }

    updateProfileUI();

  } catch (error) {
    console.error("Profile loading error:", error);
    toast("प्रोफाइल लोड नहीं हो पाई।");
  }
}


// UPDATE PROFILE INFORMATION
function updateProfileUI() {
  if (!currentProfile) return;

  const name = currentProfile.name || "JANCONNECT User";
  const username = currentProfile.username || "";
  const janId = currentProfile.janconnectId || "";

  const nameElements = [
    "#profileName",
    "#headerUserName"
  ];

  nameElements.forEach(selector => {
    const element = $(selector);
    if (element) element.textContent = name;
  });

  const usernameElement = $("#profileUsername");
  if (usernameElement) {
    usernameElement.textContent = username
      ? "@" + username
      : "";
  }

  const idElement = $("#profileJanconnectId");
  if (idElement) {
    idElement.textContent = janId;
  }

  const bioElement = $("#profileBio");
  if (bioElement) {
    bioElement.textContent = currentProfile.bio || "";
  }

  const followers = $("#followersCount");
  if (followers) {
    followers.textContent =
      currentProfile.followersCount || 0;
  }

  const following = $("#followingCount");
  if (following) {
    following.textContent =
      currentProfile.followingCount || 0;
  }

  const posts = $("#profilePostsCount");
  if (posts) {
    posts.textContent =
      currentProfile.postsCount || 0;
  }
}

console.log("JANCONNECT PROFILE SYSTEM READY");
// ======================================
// PART 4 - AUTH STATE & APP NAVIGATION
// ======================================

onAuthStateChanged(auth, async (user) => {
  currentUser = user;

  if (user) {
    await loadUserProfile(user);

    document.body.classList.add("logged-in");

    const authButtons = $$(".auth-only");
    authButtons.forEach(el => el.style.display = "none");

    const userButtons = $$(".user-only");
    userButtons.forEach(el => el.style.display = "");

    if ($("#headerUser")) {
      $("#headerUser").style.display = "";
    }

  } else {
    currentProfile = null;
    followingIds = [];

    document.body.classList.remove("logged-in");

    const authButtons = $$(".auth-only");
    authButtons.forEach(el => el.style.display = "");

    const userButtons = $$(".user-only");
    userButtons.forEach(el => el.style.display = "none");

    if ($("#headerUser")) {
      $("#headerUser").style.display = "none";
    }

    showAuth(false);
  }

  isAppReady = true;
  console.log("JANCONNECT AUTH STATE UPDATED");
});


// PAGE NAVIGATION
function navigateTo(page) {
  const protectedPages = [
    "friends",
    "messages",
    "communities",
    "notifications",
    "profile",
    "professional",
    "settings"
  ];

  if (protectedPages.includes(page) && !currentUser) {
    showAuth(true, "login");
    toast("आगे बढ़ने के लिए पहले Login करें।");
    return;
  }

  $$(".page").forEach(section => {
    section.classList.remove("active");
  });

  const target = $("#" + page + "Page");

  if (target) {
    target.classList.add("active");
  }

  $$(".nav-link").forEach(link => {
    link.classList.toggle(
      "active",
      link.dataset.page === page
    );
  });

  currentPage = page;

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}


// NAVIGATION BUTTONS
$$("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    navigateTo(button.dataset.page);
  });
});

console.log("JANCONNECT NAVIGATION READY");
// ======================================
// PART 5 - CREATE POST SYSTEM
// ======================================

async function createPost(event) {
  if (event) event.preventDefault();

  if (!currentUser) {
    showAuth(true, "login");
    toast("पोस्ट करने के लिए Login करें।");
    return;
  }

  const input = $("#postText");
  if (!input) {
    toast("पोस्ट लिखने का बॉक्स नहीं मिला।");
    return;
  }

  const content = input.value.trim();

  if (!content) {
    toast("कृपया पोस्ट लिखें।");
    return;
  }

  try {
    const postData = {
      uid: currentUser.uid,
      authorName: currentProfile?.name || "JANCONNECT User",
      username: currentProfile?.username || "",
      janconnectId: currentProfile?.janconnectId || "",
      authorPhoto: currentProfile?.photoURL || "",
      content: content,
      mediaURL: "",
      mediaType: "",
      likesCount: 0,
      commentsCount: 0,
      createdAt: serverTimestamp()
    };

    await addDoc(collection(db, "posts"), postData);

    input.value = "";

    const modal = $("#createPostModal");
    if (modal) modal.classList.remove("active");

    toast("आपकी पोस्ट प्रकाशित हो गई! 🎉");

    if (typeof loadFeed === "function") {
      await loadFeed();
    }

  } catch (error) {
    console.error("Create post error:", error);
    toast("पोस्ट प्रकाशित नहीं हुई। कृपया दोबारा प्रयास करें।");
  }
}


// CREATE POST FORM
const createPostForm = $("#createPostForm");

if (createPostForm) {
  createPostForm.addEventListener("submit", createPost);
}

console.log("JANCONNECT CREATE POST SYSTEM READY");
// ======================================
// PART 6 - HOME FEED SYSTEM
// ======================================

async function loadFeed() {
  const feedContainer = $("#feedPosts");

  if (!feedContainer) return;

  feedContainer.innerHTML =
    "<p class='loading-text'>JANCONNECT Feed लोड हो रही है...</p>";

  try {
    const postsQuery = query(
      collection(db, "posts"),
      orderBy("createdAt", "desc"),
      limit(30)
    );

    const snapshot = await getDocs(postsQuery);

    if (snapshot.empty) {
      feedContainer.innerHTML = `
        <div class="empty-feed">
          <h3>अभी कोई पोस्ट नहीं है।</h3>
          <p>JANCONNECT पर अपनी पहली पोस्ट शेयर करें!</p>
        </div>
      `;
      return;
    }

    feedContainer.innerHTML = snapshot.docs.map(postDoc => {
      const post = postDoc.data();

      const name = escapeHTML(
        post.authorName || "JANCONNECT User"
      );

      const username = escapeHTML(
        post.username || ""
      );

      const content = escapeHTML(
        post.content || ""
      );

      const photo = post.authorPhoto
        ? `<img src="${escapeHTML(post.authorPhoto)}" alt="Profile">`
        : `<span>${escapeHTML(initials(name))}</span>`;

      const date = post.createdAt?.toDate
        ? post.createdAt.toDate().toLocaleString("hi-IN")
        : "अभी-अभी";

      return `
        <article class="post-card" data-post-id="${postDoc.id}">

          <div class="post-header">
            <div class="post-avatar">
              ${photo}
            </div>

            <div class="post-author">
              <strong>${name}</strong>
              <small>
                ${username ? "@" + username + " · " : ""}
                ${date}
              </small>
            </div>
          </div>

          <div class="post-content">
            <p>${content}</p>
          </div>

          <div class="post-stats">
            <span>❤️ ${post.likesCount || 0} Likes</span>
            <span>💬 ${post.commentsCount || 0} Comments</span>
          </div>

          <div class="post-actions">
  <button type="button" data-action="like">
    ❤️ Like
  </button>

  <button type="button" data-action="comment">
    💬 Comment
  </button>

  <button type="button" data-action="share">
    ↗ Share
  </button>

  <button type="button" data-action="save">
    🔖 Save
  </button>
</div>

        </article>
      `;
    }).join("");

  } catch (error) {
    console.error("Feed loading error:", error);

    feedContainer.innerHTML =
      "<p>Feed लोड नहीं हो पाई। कृपया दोबारा प्रयास करें।</p>";
  }
}

console.log("JANCONNECT HOME FEED READY");
// ======================================
// PART 7 - FOLLOWING & RECOMMENDED FEED
// ======================================

async function loadFollowingFeed() {
  if (!currentUser) {
    showAuth(true, "login");
    return;
  }

  const feedContainer = $("#feedPosts");
  if (!feedContainer) return;

  feedContainer.innerHTML =
    "<p>Following Feed लोड हो रही है...</p>";

  try {
    const followingQuery = query(
      collection(db, "posts"),
      where("uid", "in", followingIds.length
        ? followingIds.slice(0, 10)
        : ["__no_following__"]),
      orderBy("createdAt", "desc"),
      limit(30)
    );

    const snapshot = await getDocs(followingQuery);

    if (snapshot.empty) {
      feedContainer.innerHTML = `
        <div class="empty-feed">
          <h3>आपकी Following Feed खाली है।</h3>
          <p>लोगों को Follow करें और उनकी पोस्ट यहाँ देखें।</p>
        </div>
      `;
      return;
    }

    feedContainer.innerHTML = snapshot.docs.map(postDoc => {
      const post = postDoc.data();

      return `
        <article class="post-card">
          <div class="post-author">
            <strong>${escapeHTML(post.authorName || "JANCONNECT User")}</strong>
            <small>@${escapeHTML(post.username || "")}</small>
          </div>
          <div class="post-content">
            <p>${escapeHTML(post.content || "")}</p>
          </div>
        </article>
      `;
    }).join("");

  } catch (error) {
    console.error("Following feed error:", error);
    toast("Following Feed लोड नहीं हो पाई।");
  }
}


// FEED TAB SWITCHING
function switchFeed(feedType) {
  currentFeed = feedType;

  const followingTab = $("#followingTab");
  const recommendedTab = $("#recommendedTab");

  if (followingTab) {
    followingTab.classList.toggle(
      "active",
      feedType === "following"
    );
  }

  if (recommendedTab) {
    recommendedTab.classList.toggle(
      "active",
      feedType === "recommended"
    );
  }

  if (feedType === "following") {
    loadFollowingFeed();
  } else {
    loadFeed();
  }
}


// TAB BUTTON EVENTS
const followingTab = $("#followingTab");
const recommendedTab = $("#recommendedTab");

if (followingTab) {
  followingTab.addEventListener("click", () => {
    switchFeed("following");
  });
}

if (recommendedTab) {
  recommendedTab.addEventListener("click", () => {
    switchFeed("recommended");
  });
}

console.log("JANCONNECT FEED TABS READY");
// ======================================
// PART 8 - LIKE / UNLIKE SYSTEM
// ======================================

async function togglePostLike(postId, button) {
  if (!currentUser) {
    showAuth(true, "login");
    toast("Like करने के लिए Login करें।");
    return;
  }

  if (!postId || !button) return;

  button.disabled = true;

  try {
    const postRef = doc(db, "posts", postId);

    const likeRef = doc(
      db,
      "posts",
      postId,
      "likes",
      currentUser.uid
    );

    const result = await runTransaction(db, async (transaction) => {
      const postSnap = await transaction.get(postRef);
      const likeSnap = await transaction.get(likeRef);

      if (!postSnap.exists()) {
        throw new Error("Post not found");
      }

      const post = postSnap.data();
      const oldCount = Number(post.likesCount || 0);

      if (likeSnap.exists()) {
        transaction.delete(likeRef);

        transaction.update(postRef, {
          likesCount: Math.max(0, oldCount - 1)
        });

        return false;
      } else {
        transaction.set(likeRef, {
          uid: currentUser.uid
        });

        transaction.update(postRef, {
          likesCount: oldCount + 1
        });

        return true;
      }
    });

    button.textContent = result ? "❤️ Liked" : "🤍 Like";
    button.classList.toggle("liked", result);

    const stats = button.closest(".post-card")
      ?.querySelector(".post-stats span");

    if (stats) {
      const match = stats.textContent.match(/\d+/);
      const count = match ? Number(match[0]) : 0;

      stats.textContent =
        `❤️ ${Math.max(0, count + (result ? 1 : -1))} Likes`;
    }

  } catch (error) {
    console.error("Like error:", error);
    toast("Like नहीं हो पाया।");
  } finally {
    button.disabled = false;
  }
}


// LIKE BUTTON EVENTS
const feedLikeContainer = $("#feedPosts");

if (feedLikeContainer) {
  feedLikeContainer.addEventListener("click", (event) => {
    const button = event.target.closest(
      '[data-action="like"]'
    );

    if (!button) return;

    const postCard = button.closest(".post-card");
    const postId = postCard?.dataset.postId;

    if (postId) {
      togglePostLike(postId, button);
    }
  });
}

console.log("JANCONNECT LIKE SYSTEM READY");
// ======================================
// PART 9 - COMMENT SYSTEM
// ======================================

async function addPostComment(postId, input, button) {
  if (!currentUser) {
    showAuth(true, "login");
    toast("Comment करने के लिए Login करें।");
    return;
  }

  const content = input.value.trim();

  if (!content) {
    toast("पहले अपना Comment लिखें।");
    return;
  }

  button.disabled = true;

  try {
    const postRef = doc(db, "posts", postId);
    const commentsRef = collection(
      db, "posts", postId, "comments"
    );

    await addDoc(commentsRef, {
      uid: currentUser.uid,
      authorName: currentProfile?.name || "JANCONNECT User",
      username: currentProfile?.username || "",
      content: content,
      createdAt: serverTimestamp()
    });

    await updateDoc(postRef, {
      commentsCount: increment(1)
    });

    input.value = "";
    toast("आपका Comment प्रकाशित हो गया! 💬");

    if (typeof loadFeed === "function") {
      await loadFeed();
    }

  } catch (error) {
    console.error("Comment error:", error);
    toast("Comment प्रकाशित नहीं हुआ।");
  } finally {
    button.disabled = false;
  }
}


// COMMENT BUTTON EVENTS
const commentContainer = $("#feedPosts");

if (commentContainer) {
  commentContainer.addEventListener("click", async (event) => {
    const button = event.target.closest(
      '[data-action="comment"]'
    );

    if (!button) return;

    const postCard = button.closest(".post-card");
    const postId = postCard?.dataset.postId;

    if (!postId) return;

    let commentBox = postCard.querySelector(".comment-box");

    if (commentBox) {
      commentBox.remove();
      return;
    }

    commentBox = document.createElement("div");
    commentBox.className = "comment-box";

    commentBox.innerHTML = `
      <input
        type="text"
        class="comment-input"
        placeholder="अपना Comment लिखें..."
        maxlength="1000"
      >
      <button type="button" class="comment-submit">
        भेजें
      </button>
    `;

    postCard.appendChild(commentBox);

    const input = commentBox.querySelector(".comment-input");
    const submit = commentBox.querySelector(".comment-submit");

    submit.addEventListener("click", () => {
      addPostComment(postId, input, submit);
    });
  });
}

console.log("JANCONNECT COMMENT SYSTEM READY");
// ======================================
// PART 10 - SHARE POST SYSTEM
// ======================================

async function sharePost(postId, button) {
  const postURL =
    window.location.origin +
    window.location.pathname +
    "?post=" +
    encodeURIComponent(postId);

  const shareData = {
    title: "JANCONNECT",
    text: "देखें यह पोस्ट JANCONNECT पर!",
    url: postURL
  };

  try {
    if (navigator.share) {
      await navigator.share(shareData);
    } else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(postURL);
      toast("पोस्ट का लिंक कॉपी हो गया!");
    } else {
      toast("इस डिवाइस पर Share सुविधा उपलब्ध नहीं है।");
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      console.error("Share error:", error);
      toast("पोस्ट शेयर नहीं हो पाई।");
    }
  }
}


// SHARE BUTTON EVENTS
const shareContainer = $("#feedPosts");

if (shareContainer) {
  shareContainer.addEventListener("click", (event) => {
    const button = event.target.closest(
      '[data-action="share"]'
    );

    if (!button) return;

    const postCard = button.closest(".post-card");
    const postId = postCard?.dataset.postId;

    if (postId) {
      sharePost(postId, button);
    }
  });
}

console.log("JANCONNECT SHARE SYSTEM READY");
// ======================================
// PART 11 - SAVE / BOOKMARK SYSTEM
// ======================================

async function toggleSavePost(postId, button) {
  if (!currentUser) {
    showAuth(true, "login");
    toast("पोस्ट सेव करने के लिए Login करें।");
    return;
  }

  const saveRef = doc(
    db,
    "users",
    currentUser.uid,
    "savedPosts",
    postId
  );

  button.disabled = true;

  try {
    const result = await runTransaction(db, async (transaction) => {
      const savedSnap = await transaction.get(saveRef);

      if (savedSnap.exists()) {
        transaction.delete(saveRef);
        return false;
      }

      transaction.set(saveRef, {
        postId: postId,
        savedAt: serverTimestamp()
      });

      return true;
    });

    button.textContent = result ? "🔖 Saved" : "🔖 Save";
    button.classList.toggle("saved", result);

    toast(result ? "पोस्ट सेव हो गई!" : "सेव पोस्ट हटा दी गई।");

  } catch (error) {
    console.error("Save post error:", error);
    toast("पोस्ट सेव नहीं हो पाई।");
  } finally {
    button.disabled = false;
  }
}


// SAVE BUTTON EVENTS
const saveContainer = $("#feedPosts");

if (saveContainer) {
  saveContainer.addEventListener("click", (event) => {
    const button = event.target.closest(
      '[data-action="save"]'
    );

    if (!button) return;

    const postCard = button.closest(".post-card");
    const postId = postCard?.dataset.postId;

    if (postId) {
      toggleSavePost(postId, button);
    }
  });
}

console.log("JANCONNECT SAVE SYSTEM READY");
// ======================================
// PART 12 - FOLLOW / UNFOLLOW SYSTEM
// ======================================

async function toggleFollowUser(targetUid, button) {
  if (!currentUser) {
    showAuth(true, "login");
    toast("Follow करने के लिए Login करें।");
    return;
  }

  if (!targetUid || targetUid === currentUser.uid) {
    toast("आप खुद को Follow नहीं कर सकते।");
    return;
  }

  button.disabled = true;

  const myFollowRef = doc(
    db, "users", currentUser.uid, "following", targetUid
  );

  const theirFollowerRef = doc(
    db, "users", targetUid, "followers", currentUser.uid
  );

  try {
    const isFollowing = await runTransaction(
      db,
      async (transaction) => {
        const followSnap = await transaction.get(myFollowRef);

        if (followSnap.exists()) {
          transaction.delete(myFollowRef);
          transaction.delete(theirFollowerRef);
          return false;
        }

        transaction.set(myFollowRef, {
          uid: targetUid,
          createdAt: serverTimestamp()
        });

        transaction.set(theirFollowerRef, {
          uid: currentUser.uid,
          createdAt: serverTimestamp()
        });

        return true;
      }
    );

    if (isFollowing) {
      followingIds = [...new Set([...followingIds, targetUid])];
    } else {
      followingIds = followingIds.filter(id => id !== targetUid);
    }

    button.textContent = isFollowing ? "Following" : "Follow";
    button.classList.toggle("following", isFollowing);

    toast(isFollowing ? "अब आप Follow कर रहे हैं!" : "Unfollow कर दिया गया।");

  } catch (error) {
    console.error("Follow error:", error);
    toast("Follow नहीं हो पाया।");
  } finally {
    button.disabled = false;
  }
}


// LOAD FOLLOWING USERS
async function loadFollowingIds() {
  if (!currentUser) return;

  try {
    const followingQuery = query(
      collection(db, "users", currentUser.uid, "following"),
      limit(500)
    );

    const snapshot = await getDocs(followingQuery);

    followingIds = snapshot.docs.map(item => item.id);

  } catch (error) {
    console.error("Following list error:", error);
    followingIds = [];
  }
}


// FOLLOW BUTTON EVENTS
document.addEventListener("click", event => {
  const button = event.target.closest(
    '[data-action="follow"]'
  );

  if (!button) return;

  const targetUid = button.dataset.uid;

  if (targetUid) {
    toggleFollowUser(targetUid, button);
  }
});

console.log("JANCONNECT FOLLOW SYSTEM READY");
// ======================================
// PART 13 - USER SEARCH SYSTEM
// ======================================

async function searchUsers(searchText) {
  const results = $("#searchResults");

  if (!results) return;

  const search = searchText.trim().toLowerCase();

  if (search.length < 2) {
    results.innerHTML = "";
    return;
  }

  results.innerHTML = "<p>यूज़र खोजे जा रहे हैं...</p>";

  try {
    const usersQuery = query(
      collection(db, "users"),
      orderBy("username"),
      startAt(search),
      endAt(search + "\uf8ff"),
      limit(20)
    );

    const snapshot = await getDocs(usersQuery);

    if (snapshot.empty) {
      results.innerHTML = "<p>कोई यूज़र नहीं मिला।</p>";
      return;
    }

    results.innerHTML = snapshot.docs.map(userDoc => {
      const user = userDoc.data();

      const name = escapeHTML(user.name || "JANCONNECT User");
      const username = escapeHTML(user.username || "");
      const janId = escapeHTML(user.janconnectId || "");

      return `
        <div class="search-user-card">
          <div>
            <strong>${name}</strong>
            <p>@${username}</p>
            <small>${janId}</small>
          </div>

          ${
            currentUser && userDoc.id !== currentUser.uid
            ? `<button
                 type="button"
                 data-action="follow"
                 data-uid="${escapeHTML(userDoc.id)}">
                 Follow
               </button>`
            : ""
          }
        </div>
      `;
    }).join("");

  } catch (error) {
    console.error("User search error:", error);
    results.innerHTML = "<p>यूज़र खोजने में समस्या हुई।</p>";
  }
}


// SEARCH INPUT EVENT
const userSearchInput = $("#userSearch");

if (userSearchInput) {
  userSearchInput.addEventListener("input", event => {
    searchUsers(event.target.value);
  });
}

console.log("JANCONNECT USER SEARCH READY");
// ======================================
// PART 14 - NOTIFICATIONS SYSTEM
// ======================================

async function createNotification(
  receiverUid,
  type,
  message,
  postId = ""
) {
  if (!currentUser || receiverUid === currentUser.uid) return;

  try {
    await addDoc(
      collection(db, "users", receiverUid, "notifications"),
      {
        senderUid: currentUser.uid,
        senderName: currentProfile?.name || "JANCONNECT User",
        senderUsername: currentProfile?.username || "",
        type: type,
        message: message,
        postId: postId,
        read: false,
        createdAt: serverTimestamp()
      }
    );
  } catch (error) {
    console.error("Notification error:", error);
  }
}


// LOAD NOTIFICATIONS
async function loadNotifications() {
  if (!currentUser) {
    showAuth(true, "login");
    return;
  }

  const container = $("#notificationsList");
  if (!container) return;

  container.innerHTML = "<p>Notifications लोड हो रही हैं...</p>";

  try {
    const notificationQuery = query(
      collection(db, "users", currentUser.uid, "notifications"),
      orderBy("createdAt", "desc"),
      limit(50)
    );

    const snapshot = await getDocs(notificationQuery);

    if (snapshot.empty) {
      container.innerHTML =
        "<p>अभी कोई Notification नहीं है।</p>";
      return;
    }

    container.innerHTML = snapshot.docs.map(item => {
      const notification = item.data();

      return `
        <div class="notification-card">
          <strong>${escapeHTML(notification.senderName || "JANCONNECT User")}</strong>
          <p>${escapeHTML(notification.message || "")}</p>
          <small>${escapeHTML(notification.type || "")}</small>
        </div>
      `;
    }).join("");

  } catch (error) {
    console.error("Notifications loading error:", error);
    container.innerHTML =
      "<p>Notifications लोड नहीं हो सकीं।</p>";
  }
}


// NOTIFICATION PAGE
const notificationPage = $("#notificationsPage");

if (notificationPage) {
  notificationPage.addEventListener("click", () => {
    loadNotifications();
  });
}

console.log("JANCONNECT NOTIFICATIONS READY");
// ======================================
// PART 15 - EDIT PROFILE SYSTEM
// ======================================

async function updateUserProfile(event) {
  if (event) event.preventDefault();

  if (!currentUser) {
    showAuth(true, "login");
    return;
  }

  const name = $("#editProfileName")?.value.trim();
  const bio = $("#editProfileBio")?.value.trim();

  if (!name) {
    toast("अपना नाम लिखें।");
    return;
  }

  try {
    const userRef = doc(db, "users", currentUser.uid);

    await updateDoc(userRef, {
      name: name,
      bio: bio || "",
      updatedAt: serverTimestamp()
    });

    currentProfile = {
      ...currentProfile,
      name: name,
      bio: bio || ""
    };

    await updateProfile(currentUser, {
      displayName: name
    });

    updateProfileUI();

    const modal = $("#editProfileModal");
    if (modal) modal.classList.remove("active");

    toast("आपकी प्रोफाइल अपडेट हो गई! 🎉");

  } catch (error) {
    console.error("Profile update error:", error);
    toast("प्रोफाइल अपडेट नहीं हो पाई।");
  }
}


// EDIT PROFILE FORM
const editProfileForm = $("#editProfileForm");

if (editProfileForm) {
  editProfileForm.addEventListener(
    "submit",
    updateUserProfile
  );
}

console.log("JANCONNECT EDIT PROFILE READY");
// ==========================================
// PART 16 - LOAD USER PROFILE
// ==========================================

async function loadUserProfile(uid) {
  try {
    const userRef = doc(db, "users", uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      console.log("User profile not found");
      return null;
    }

    const userData = userSnap.data();

    console.log("JANCONNECT Profile Loaded:", userData);

    return userData;

  } catch (error) {
    console.error("Profile Loading Error:", error);
    return null;
  }
}
// ==========================================
// PART 16 - DISPLAY USER PROFILE
// ==========================================

async function displayUserProfile(uid) {
  const userData = await loadUserProfile(uid);

  if (!userData) return;

  const nameElement = document.getElementById("profileName");
  const usernameElement = document.getElementById("profileUsername");
  const bioElement = document.getElementById("profileBio");
  const idElement = document.getElementById("profileJanconnectId");

  if (nameElement) {
    nameElement.textContent = userData.name || "JANCONNECT User";
  }

  if (usernameElement) {
    usernameElement.textContent = "@" + (userData.username || "");
  }

  if (bioElement) {
    bioElement.textContent = userData.bio || "अपनी पहचान, अपनी आवाज़";
  }

  if (idElement) {
    idElement.textContent = userData.janconnectId || "";
  }
}
// ==========================================
// PART 16 - DISPLAY PROFILE PHOTO
// ==========================================

async function displayProfilePhoto(uid) {
  const userData = await loadUserProfile(uid);

  if (!userData) return;

  const photoElement = document.getElementById("profilePhoto");

  if (photoElement) {
    photoElement.src = userData.photoURL ||
      "https://placehold.co/150x150?text=Profile";
  }
}
// ==========================================
// PART 16 - AUTO LOAD USER PROFILE
// ==========================================

onAuthStateChanged(auth, async (user) => {
  if (!user) return;

  await displayUserProfile(user.uid);
  await displayProfilePhoto(user.uid);
});
// ==========================================
// PART 16 - PROFILE STATISTICS
// ==========================================

async function loadProfileStats(uid) {
  try {
    const userRef = doc(db, "users", uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) return null;

    const data = userSnap.data();

    return {
      posts: data.postsCount || 0,
      followers: data.followersCount || 0,
      following: data.followingCount || 0
    };

  } catch (error) {
    console.error("Profile Stats Error:", error);
    return null;
  }
}
// ==========================================
// PART 16 - DISPLAY PROFILE STATISTICS
// ==========================================

async function displayProfileStats(uid) {
  const stats = await loadProfileStats(uid);

  if (!stats) return;

  const posts = document.getElementById("profilePostsCount");
  const followers = document.getElementById("profileFollowersCount");
  const following = document.getElementById("profileFollowingCount");

  if (posts) posts.textContent = stats.posts;
  if (followers) followers.textContent = stats.followers;
  if (following) following.textContent = stats.following;
}
// ==========================================
// PART 16 - UPDATE PROFILE DETAILS
// ==========================================

async function updateUserProfileDetails(uid, details) {
  try {
    const userRef = doc(db, "users", uid);

    await updateDoc(userRef, {
      bio: details.bio || "",
      website: details.website || "",
      location: details.location || "",
      updatedAt: serverTimestamp()
    });

    toast("प्रोफाइल सफलतापूर्वक अपडेट हुई!");

    return true;

  } catch (error) {
    console.error("Profile Update Error:", error);
    toast("प्रोफाइल अपडेट नहीं हो सकी।");
    return false;
  }
}
// ==========================================
// PART 16 - FOLLOW USER
// ==========================================

async function followUser(targetUid) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      toast("पहले Login करें।");
      return false;
    }

    if (currentUser.uid === targetUid) {
      toast("आप खुद को Follow नहीं कर सकते।");
      return false;
    }

    const followRef = doc(
      db,
      "users",
      currentUser.uid,
      "following",
      targetUid
    );

    const followerRef = doc(
      db,
      "users",
      targetUid,
      "followers",
      currentUser.uid
    );

    await runTransaction(db, async (transaction) => {
      const followSnap = await transaction.get(followRef);

      if (followSnap.exists()) return;

      transaction.set(followRef, {
        uid: targetUid,
        createdAt: serverTimestamp()
      });

      transaction.set(followerRef, {
        uid: currentUser.uid,
        createdAt: serverTimestamp()
      });
    });

    toast("अब आप इस यूज़र को Follow कर रहे हैं!");
    return true;

  } catch (error) {
    console.error("Follow Error:", error);
    toast("Follow नहीं हो सका।");
    return false;
  }
}
// ==========================================
// PART 16 - UNFOLLOW USER
// ==========================================

async function unfollowUser(targetUid) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      toast("पहले Login करें।");
      return false;
    }

    if (currentUser.uid === targetUid) {
      return false;
    }

    const followRef = doc(
      db,
      "users",
      currentUser.uid,
      "following",
      targetUid
    );

    const followerRef = doc(
      db,
      "users",
      targetUid,
      "followers",
      currentUser.uid
    );

    await runTransaction(db, async (transaction) => {
      const followSnap = await transaction.get(followRef);

      if (!followSnap.exists()) return;

      transaction.delete(followRef);
      transaction.delete(followerRef);
    });

    toast("Unfollow सफल हुआ!");
    return true;

  } catch (error) {
    console.error("Unfollow Error:", error);
    toast("Unfollow नहीं हो सका।");
    return false;
  }
}
// ==========================================
// PART 16 - CHECK FOLLOW STATUS
// ==========================================

async function isFollowingUser(targetUid) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || currentUser.uid === targetUid) {
      return false;
    }

    const followRef = doc(
      db,
      "users",
      currentUser.uid,
      "following",
      targetUid
    );

    const followSnap = await getDoc(followRef);

    return followSnap.exists();

  } catch (error) {
    console.error("Follow Status Error:", error);
    return false;
  }
}
// ==========================================
// PART 16 - FOLLOW BUTTON ACTION
// ==========================================

async function toggleFollowUser(targetUid) {
  try {
    const following = await isFollowingUser(targetUid);

    if (following) {
      return await unfollowUser(targetUid);
    } else {
      return await followUser(targetUid);
    }

  } catch (error) {
    console.error("Follow Toggle Error:", error);
    toast("कुछ गलत हो गया।");
    return false;
  }
}
// ==========================================
// PART 16 - LOAD FOLLOWERS LIST
// ==========================================

async function loadFollowersList(uid) {
  try {
    const followersRef = collection(
      db,
      "users",
      uid,
      "followers"
    );

    const snapshot = await getDocs(followersRef);

    return snapshot.docs.map((item) => ({
      uid: item.id,
      ...item.data()
    }));

  } catch (error) {
    console.error("Followers List Error:", error);
    return [];
  }
}
// ==========================================
// PART 16 - LOAD FOLLOWING LIST
// ==========================================

async function loadFollowingList(uid) {
  try {
    const followingRef = collection(
      db,
      "users",
      uid,
      "following"
    );

    const snapshot = await getDocs(followingRef);

    return snapshot.docs.map((item) => ({
      uid: item.id,
      ...item.data()
    }));

  } catch (error) {
    console.error("Following List Error:", error);
    return [];
  }
}
// ==========================================
// PART 16 - FIND USER BY JANCONNECT ID
// ==========================================

async function findUserByJanconnectId(janconnectId) {
  try {
    const usersRef = collection(db, "users");

    const userQuery = query(
      usersRef,
      where("janconnectId", "==", janconnectId.trim().toUpperCase()),
      limit(1)
    );

    const snapshot = await getDocs(userQuery);

    if (snapshot.empty) {
      toast("यूज़र नहीं मिला।");
      return null;
    }

    const userDoc = snapshot.docs[0];

    return {
      uid: userDoc.id,
      ...userDoc.data()
    };

  } catch (error) {
    console.error("JANCONNECT ID Search Error:", error);
    toast("यूज़र खोजने में समस्या हुई।");
    return null;
  }
}
// ==========================================
// PART 16 - PROFILE VIEW COUNTER
// ==========================================

async function recordProfileView(targetUid) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || currentUser.uid === targetUid) {
      return false;
    }

    const viewRef = doc(
      db,
      "users",
      targetUid,
      "profileViews",
      currentUser.uid
    );

    const alreadyViewed = await getDoc(viewRef);

    if (alreadyViewed.exists()) {
      return false;
    }

    await setDoc(viewRef, {
      viewerUid: currentUser.uid,
      viewedAt: serverTimestamp()
    });

    return true;

  } catch (error) {
    console.error("Profile View Error:", error);
    return false;
  }
}
// ==========================================
// PART 16 - LOAD PROFILE VIEW COUNT
// ==========================================

async function loadProfileViewCount(uid) {
  try {
    const viewsRef = collection(
      db,
      "users",
      uid,
      "profileViews"
    );

    const snapshot = await getDocs(viewsRef);

    return snapshot.size;

  } catch (error) {
    console.error("Profile View Count Error:", error);
    return 0;
  }
}
// ==========================================
// PART 16 - BLOCK USER
// ==========================================

async function blockUser(targetUid) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      toast("पहले Login करें।");
      return false;
    }

    if (currentUser.uid === targetUid) {
      toast("आप खुद को Block नहीं कर सकते।");
      return false;
    }

    const blockRef = doc(
      db,
      "users",
      currentUser.uid,
      "blockedUsers",
      targetUid
    );

    await setDoc(blockRef, {
      uid: targetUid,
      blockedAt: serverTimestamp()
    });

    toast("यूज़र Block हो गया।");
    return true;

  } catch (error) {
    console.error("Block User Error:", error);
    toast("यूज़र Block नहीं हो सका।");
    return false;
  }
}
// ==========================================
// PART 16 - UNBLOCK USER
// ==========================================

async function unblockUser(targetUid) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      toast("पहले Login करें।");
      return false;
    }

    const blockRef = doc(
      db,
      "users",
      currentUser.uid,
      "blockedUsers",
      targetUid
    );

    await deleteDoc(blockRef);

    toast("यूज़र Unblock हो गया।");
    return true;

  } catch (error) {
    console.error("Unblock User Error:", error);
    toast("Unblock नहीं हो सका।");
    return false;
  }
}
// ==========================================
// PART 16 - CHECK BLOCK STATUS
// ==========================================

async function isUserBlocked(targetUid) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) return false;

    const blockRef = doc(
      db,
      "users",
      currentUser.uid,
      "blockedUsers",
      targetUid
    );

    const blockSnap = await getDoc(blockRef);

    return blockSnap.exists();

  } catch (error) {
    console.error("Block Status Error:", error);
    return false;
  }
}
// ==========================================
// PART 16 - LOAD BLOCKED USERS LIST
// ==========================================

async function loadBlockedUsers(uid) {
  try {
    const blockedRef = collection(
      db,
      "users",
      uid,
      "blockedUsers"
    );

    const snapshot = await getDocs(blockedRef);

    return snapshot.docs.map((item) => ({
      uid: item.id,
      ...item.data()
    }));

  } catch (error) {
    console.error("Blocked Users Error:", error);
    return [];
  }
}
// ==========================================
// PART 16 - REPORT USER
// ==========================================

async function reportUser(targetUid, reason) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      toast("पहले Login करें।");
      return false;
    }

    if (!targetUid || currentUser.uid === targetUid) {
      toast("यह रिपोर्ट स्वीकार नहीं की जा सकती।");
      return false;
    }

    if (!reason || !reason.trim()) {
      toast("रिपोर्ट का कारण लिखें।");
      return false;
    }

    const reportsRef = collection(db, "userReports");

    await addDoc(reportsRef, {
      reporterUid: currentUser.uid,
      reportedUid: targetUid,
      reason: reason.trim(),
      status: "pending",
      createdAt: serverTimestamp()
    });

    toast("आपकी रिपोर्ट भेज दी गई है!");
    return true;

  } catch (error) {
    console.error("Report User Error:", error);
    toast("रिपोर्ट भेजने में समस्या हुई।");
    return false;
  }
}
// ==========================================
// PART 16 - UPDATE ACCOUNT PRIVACY
// ==========================================

async function updateAccountPrivacy(isPrivate) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      toast("पहले Login करें।");
      return false;
    }

    const userRef = doc(db, "users", currentUser.uid);

    await updateDoc(userRef, {
      isPrivate: Boolean(isPrivate),
      updatedAt: serverTimestamp()
    });

    toast(
      isPrivate
        ? "Account Private कर दिया गया!"
        : "Account Public कर दिया गया!"
    );

    return true;

  } catch (error) {
    console.error("Privacy Update Error:", error);
    toast("Privacy Setting अपडेट नहीं हुई।");
    return false;
  }
}
// ==========================================
// PART 16 - GET ACCOUNT PRIVACY
// ==========================================

async function getAccountPrivacy(uid) {
  try {
    const userRef = doc(db, "users", uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) return null;

    const userData = userSnap.data();

    return userData.isPrivate === true
      ? "private"
      : "public";

  } catch (error) {
    console.error("Get Privacy Error:", error);
    return null;
  }
}
// ==========================================
// PART 16 - SEND FOLLOW REQUEST
// ==========================================

async function sendFollowRequest(targetUid) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      toast("पहले Login करें।");
      return false;
    }

    if (!targetUid || currentUser.uid === targetUid) {
      toast("यह Request स्वीकार नहीं है।");
      return false;
    }

    const targetRef = doc(db, "users", targetUid);
    const targetSnap = await getDoc(targetRef);

    if (!targetSnap.exists()) {
      toast("यूज़र नहीं मिला।");
      return false;
    }

    if (targetSnap.data().isPrivate !== true) {
      toast("यह अकाउंट Public है। सीधे Follow करें।");
      return false;
    }

    const requestRef = doc(
      db,
      "users",
      targetUid,
      "followRequests",
      currentUser.uid
    );

    const requestSnap = await getDoc(requestRef);

    if (requestSnap.exists()) {
      toast("Follow Request पहले से भेजी गई है।");
      return false;
    }

    await setDoc(requestRef, {
      uid: currentUser.uid,
      status: "pending",
      createdAt: serverTimestamp()
    });

    toast("Follow Request भेज दी गई!");
    return true;

  } catch (error) {
    console.error("Follow Request Error:", error);
    toast("Request भेजने में समस्या हुई।");
    return false;
  }
}
// ==========================================
// PART 16 - LOAD FOLLOW REQUESTS
// ==========================================

async function loadFollowRequests() {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      toast("पहले Login करें।");
      return [];
    }

    const requestsRef = collection(
      db,
      "users",
      currentUser.uid,
      "followRequests"
    );

    const requestsQuery = query(
      requestsRef,
      where("status", "==", "pending"),
      orderBy("createdAt", "desc")
    );

    const snapshot = await getDocs(requestsQuery);

    return snapshot.docs.map((item) => ({
      uid: item.id,
      ...item.data()
    }));

  } catch (error) {
    console.error("Follow Requests Error:", error);
    toast("Follow Requests लोड नहीं हुईं।");
    return [];
  }
}
// ==========================================
// PART 16 - ACCEPT FOLLOW REQUEST
// ==========================================

async function acceptFollowRequest(requesterUid) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      toast("पहले Login करें।");
      return false;
    }

    if (!requesterUid || requesterUid === currentUser.uid) {
      return false;
    }

    const requestRef = doc(
      db,
      "users",
      currentUser.uid,
      "followRequests",
      requesterUid
    );

    const myFollowerRef = doc(
      db,
      "users",
      currentUser.uid,
      "followers",
      requesterUid
    );

    const theirFollowingRef = doc(
      db,
      "users",
      requesterUid,
      "following",
      currentUser.uid
    );

    await runTransaction(db, async (transaction) => {
      const requestSnap = await transaction.get(requestRef);

      if (!requestSnap.exists() ||
          requestSnap.data().status !== "pending") {
        throw new Error("Follow request not found");
      }

      transaction.set(myFollowerRef, {
        uid: requesterUid,
        createdAt: serverTimestamp()
      });

      transaction.set(theirFollowingRef, {
        uid: currentUser.uid,
        createdAt: serverTimestamp()
      });

      transaction.delete(requestRef);
    });

    toast("Follow Request स्वीकार कर ली गई!");
    return true;

  } catch (error) {
    console.error("Accept Request Error:", error);
    toast("Request स्वीकार नहीं हुई।");
    return false;
  }
}
// ==========================================
// PART 16 - REJECT FOLLOW REQUEST
// ==========================================

async function rejectFollowRequest(requesterUid) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      toast("पहले Login करें।");
      return false;
    }

    if (!requesterUid || requesterUid === currentUser.uid) {
      return false;
    }

    const requestRef = doc(
      db,
      "users",
      currentUser.uid,
      "followRequests",
      requesterUid
    );

    const requestSnap = await getDoc(requestRef);

    if (!requestSnap.exists() ||
        requestSnap.data().status !== "pending") {
      toast("Follow Request नहीं मिली।");
      return false;
    }

    await deleteDoc(requestRef);

    toast("Follow Request अस्वीकार कर दी गई।");
    return true;

  } catch (error) {
    console.error("Reject Request Error:", error);
    toast("Request Reject नहीं हुई।");
    return false;
  }
}
// ==========================================
// PART 16 - CANCEL FOLLOW REQUEST
// ==========================================

async function cancelFollowRequest(targetUid) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      toast("पहले Login करें।");
      return false;
    }

    if (!targetUid || targetUid === currentUser.uid) {
      return false;
    }

    const requestRef = doc(
      db,
      "users",
      targetUid,
      "followRequests",
      currentUser.uid
    );

    const requestSnap = await getDoc(requestRef);

    if (!requestSnap.exists()) {
      toast("Follow Request नहीं मिली।");
      return false;
    }

    await deleteDoc(requestRef);

    toast("Follow Request वापस ले ली गई!");
    return true;

  } catch (error) {
    console.error("Cancel Request Error:", error);
    toast("Request वापस नहीं ली जा सकी।");
    return false;
  }
}
// ==========================================
// PART 16 - CHECK PENDING FOLLOW REQUEST
// ==========================================

async function hasPendingFollowRequest(targetUid) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || !targetUid) return false;

    const requestRef = doc(
      db,
      "users",
      targetUid,
      "followRequests",
      currentUser.uid
    );

    const requestSnap = await getDoc(requestRef);

    return requestSnap.exists() &&
      requestSnap.data().status === "pending";

  } catch (error) {
    console.error("Pending Request Error:", error);
    return false;
  }
}
// ==========================================
// PART 16 - LOAD USER PROFILE CARD
// ==========================================

async function loadUserProfileCard(uid) {
  try {
    if (!uid) return null;

    const userRef = doc(db, "users", uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) return null;

    const data = userSnap.data();

    return {
      uid: userSnap.id,
      name: data.name || "JANCONNECT User",
      username: data.username || "",
      janconnectId: data.janconnectId || "",
      photoURL: data.photoURL || "",
      bio: data.bio || "",
      isPrivate: data.isPrivate === true
    };

  } catch (error) {
    console.error("Profile Card Error:", error);
    return null;
  }
}
// ==========================================
// PART 16 - LOAD SUGGESTED USERS
// ==========================================

async function loadSuggestedUsers(maxUsers = 10) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) return [];

    const usersRef = collection(db, "users");
    const usersQuery = query(
      usersRef,
      limit(maxUsers + 10)
    );

    const snapshot = await getDocs(usersQuery);

    const suggestions = [];

    for (const item of snapshot.docs) {
      if (item.id === currentUser.uid) continue;

      const data = item.data();

      if (data.isPrivate === true) continue;

      suggestions.push({
        uid: item.id,
        name: data.name || "JANCONNECT User",
        username: data.username || "",
        photoURL: data.photoURL || "",
        janconnectId: data.janconnectId || ""
      });

      if (suggestions.length >= maxUsers) break;
    }

    return suggestions;

  } catch (error) {
    console.error("Suggested Users Error:", error);
    return [];
  }
}
// ==========================================
// PART 16 - SEARCH USERS BY USERNAME
// ==========================================

async function searchUsersByUsername(searchText) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) return [];

    const username = searchText
      .trim()
      .toLowerCase()
      .replace(/^@/, "");

    if (username.length < 2) return [];

    const usersRef = collection(db, "users");

    const usersQuery = query(
      usersRef,
      where("username", ">=", username),
      where("username", "<=", username + "\uf8ff"),
      limit(20)
    );

    const snapshot = await getDocs(usersQuery);

    return snapshot.docs
      .filter(item => item.id !== currentUser.uid)
      .map(item => ({
        uid: item.id,
        name: item.data().name || "JANCONNECT User",
        username: item.data().username || "",
        photoURL: item.data().photoURL || "",
        janconnectId: item.data().janconnectId || ""
      }));

  } catch (error) {
    console.error("Username Search Error:", error);
    return [];
  }
}
// ==========================================
// PART 16 - SEARCH USERS BY NAME
// ==========================================

async function searchUsersByName(searchText) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) return [];

    const searchName = searchText.trim().toLowerCase();

    if (searchName.length < 2) return [];

    const usersRef = collection(db, "users");

    const usersQuery = query(
      usersRef,
      where("nameLowercase", ">=", searchName),
      where("nameLowercase", "<=", searchName + "\uf8ff"),
      limit(20)
    );

    const snapshot = await getDocs(usersQuery);

    return snapshot.docs
      .filter(item => item.id !== currentUser.uid)
      .map(item => ({
        uid: item.id,
        name: item.data().name || "JANCONNECT User",
        username: item.data().username || "",
        photoURL: item.data().photoURL || "",
        janconnectId: item.data().janconnectId || ""
      }));

  } catch (error) {
    console.error("Name Search Error:", error);
    return [];
  }
}
// ==========================================
// PART 16 - GENERATE USER PROFILE LINK
// ==========================================

function getUserProfileLink(uid) {
  if (!uid) return "";

  const profileUrl = new URL(window.location.href);

  profileUrl.search = "";
  profileUrl.hash = "";

  profileUrl.searchParams.set("profile", uid);

  return profileUrl.toString();
}
// ==========================================
// PART 16 - SHARE USER PROFILE
// ==========================================

async function shareUserProfile(uid) {
  try {
    const profileLink = getUserProfileLink(uid);

    if (!profileLink) {
      toast("Profile Link उपलब्ध नहीं है।");
      return false;
    }

    if (navigator.share) {
      await navigator.share({
        title: "JANCONNECT Profile",
        text: "मुझे JANCONNECT पर देखें!",
        url: profileLink
      });

      return true;
    }

    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(profileLink);
      toast("Profile Link Copy हो गया!");
      return true;
    }

    toast("Share सुविधा उपलब्ध नहीं है।");
    return false;

  } catch (error) {
    if (error.name !== "AbortError") {
      console.error("Profile Share Error:", error);
      toast("Profile Share नहीं हो सकी।");
    }

    return false;
  }
}
// ==========================================
// PART 16 - COPY PROFILE LINK
// ==========================================

async function copyUserProfileLink(uid) {
  try {
    const profileLink = getUserProfileLink(uid);

    if (!profileLink) return false;

    await navigator.clipboard.writeText(profileLink);

    toast("JANCONNECT Profile Link Copy हो गया!");

    return true;

  } catch (error) {
    console.error("Copy Profile Link Error:", error);
    toast("Link Copy नहीं हो सका।");
    return false;
  }
}
// ==========================================
// PART 16 - OPEN SHARED PROFILE
// ==========================================

async function openSharedProfile() {
  try {
    const params = new URLSearchParams(window.location.search);
    const profileUid = params.get("profile");

    if (!profileUid) return null;

    const profileData = await loadUserProfileCard(profileUid);

    if (!profileData) {
      toast("प्रोफाइल नहीं मिली।");
      return null;
    }

    if (profileData.isPrivate) {
      const currentUser = auth.currentUser;

      if (!currentUser || currentUser.uid !== profileUid) {
        toast("यह Private Account है।");
        return null;
      }
    }

    return profileData;

  } catch (error) {
    console.error("Open Shared Profile Error:", error);
    return null;
  }
}
// ==========================================
// PART 16 - PROFILE QR CODE DATA
// ==========================================

function getProfileQRData(uid) {
  try {
    if (!uid) return "";

    const profileLink = getUserProfileLink(uid);

    return profileLink || "";

  } catch (error) {
    console.error("Profile QR Error:", error);
    return "";
  }
}
// ==========================================
// PART 16 - DOWNLOAD PROFILE QR CODE
// ==========================================

function downloadProfileQRCode(uid) {
  const qrData = getProfileQRData(uid);

  if (!qrData) {
    return toast("Profile link नहीं मिला।");
  }

  const qrURL =
    "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=" +
    encodeURIComponent(qrData);

  const link = document.createElement("a");
  link.href = qrURL;
  link.download = "JANCONNECT-QR.png";
  link.target = "_blank";
  link.click();
}
// ==========================================
// PART 16 - SHARE PROFILE QR CODE
// ==========================================

async function shareProfileQRCode(uid) {
  try {
    const qrData = getProfileQRData(uid);

    if (!qrData) {
      return toast("Profile link नहीं मिला।");
    }

    if (navigator.share) {
      await navigator.share({
        title: "My JANCONNECT Profile",
        text: "मुझे JANCONNECT पर फॉलो करें!",
        url: qrData
      });
    } else {
      await navigator.clipboard.writeText(qrData);
      toast("Profile link कॉपी हो गया!");
    }

  } catch (error) {
    console.error("QR Share Error:", error);
    toast("Share नहीं हो पाया।");
  }
}
// ==========================================
// PART 16 - GET PROFILE QR IMAGE URL
// ==========================================

function getProfileQRImageURL(uid) {
  try {
    const qrData = getProfileQRData(uid);

    if (!qrData) return "";

    return (
      "https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=" +
      encodeURIComponent(qrData)
    );

  } catch (error) {
    console.error("QR Image URL Error:", error);
    return "";
  }
}
// ==========================================
// PART 17 - CREATE POST
// ==========================================

async function createJanconnectPost(caption, mediaURL = "") {
  try {
    const user = auth.currentUser;

    if (!user) {
      return toast("पोस्ट करने के लिए पहले Login करें।");
    }

    const postData = {
      uid: user.uid,
      caption: caption.trim(),
      mediaURL: mediaURL,
      likesCount: 0,
      commentsCount: 0,
      createdAt: serverTimestamp()
    };

    await addDoc(collection(db, "posts"), postData);

    toast("आपकी पोस्ट सफलतापूर्वक प्रकाशित हो गई! 🎉");

  } catch (error) {
    console.error("Create Post Error:", error);
    toast("पोस्ट प्रकाशित नहीं हो सकी।");
  }
}
// ==========================================
// PART 17 - EDIT POST
// ==========================================

async function editJanconnectPost(postId, newCaption) {
  try {
    const user = auth.currentUser;

    if (!user) {
      return toast("पहले Login करें।");
    }

    if (!postId || !newCaption.trim()) {
      return toast("पोस्ट की जानकारी सही भरें।");
    }

    const postRef = doc(db, "posts", postId);
    const postSnap = await getDoc(postRef);

    if (!postSnap.exists()) {
      return toast("पोस्ट नहीं मिली।");
    }

    if (postSnap.data().uid !== user.uid) {
      return toast("आप केवल अपनी पोस्ट एडिट कर सकते हैं।");
    }

    await updateDoc(postRef, {
      caption: newCaption.trim(),
      updatedAt: serverTimestamp()
    });

    toast("पोस्ट अपडेट हो गई! 🎉");

  } catch (error) {
    console.error("Edit Post Error:", error);
    toast("पोस्ट अपडेट नहीं हो सकी।");
  }
}
// ==========================================
// PART 17 - DELETE POST
// ==========================================

async function deleteJanconnectPost(postId) {
  try {
    const user = auth.currentUser;

    if (!user) {
      return toast("पहले Login करें।");
    }

    if (!postId) {
      return toast("Post ID नहीं मिली।");
    }

    const postRef = doc(db, "posts", postId);
    const postSnap = await getDoc(postRef);

    if (!postSnap.exists()) {
      return toast("पोस्ट नहीं मिली।");
    }

    if (postSnap.data().uid !== user.uid) {
      return toast("आप केवल अपनी पोस्ट डिलीट कर सकते हैं।");
    }

    await deleteDoc(postRef);

    toast("पोस्ट डिलीट हो गई!");

  } catch (error) {
    console.error("Delete Post Error:", error);
    toast("पोस्ट डिलीट नहीं हो सकी।");
  }
}
// ==========================================
// PART 17 - LOAD POSTS
// ==========================================

async function loadJanconnectPosts(maxPosts = 20) {
  try {
    const postsQuery = query(
      collection(db, "posts"),
      orderBy("createdAt", "desc"),
      limit(maxPosts)
    );

    const snapshot = await getDocs(postsQuery);

    return snapshot.docs.map((postDoc) => ({
      id: postDoc.id,
      ...postDoc.data()
    }));

  } catch (error) {
    console.error("Load Posts Error:", error);
    toast("पोस्ट लोड नहीं हो सकीं।");
    return [];
  }
}
// ==========================================
// PART 17 - LIKE POST
// ==========================================

async function likeJanconnectPost(postId) {
  try {
    const user = auth.currentUser;

    if (!user) {
      return toast("Like करने के लिए पहले Login करें।");
    }

    if (!postId) {
      return toast("Post ID नहीं मिली।");
    }

    const postRef = doc(db, "posts", postId);
    const likeRef = doc(db, "posts", postId, "likes", user.uid);

    await runTransaction(db, async (transaction) => {
      const postSnap = await transaction.get(postRef);
      const likeSnap = await transaction.get(likeRef);

      if (!postSnap.exists()) {
        throw new Error("Post not found");
      }

      if (likeSnap.exists()) return;

      transaction.set(likeRef, {
        uid: user.uid,
        createdAt: serverTimestamp()
      });

      transaction.update(postRef, {
        likesCount: (postSnap.data().likesCount || 0) + 1
      });
    });

    toast("पोस्ट Like हो गई! ❤️");

  } catch (error) {
    console.error("Like Post Error:", error);
    toast("Like नहीं हो सकी।");
  }
}
// ==========================================
// PART 17 - UNLIKE POST
// ==========================================

async function unlikeJanconnectPost(postId) {
  try {
    const user = auth.currentUser;

    if (!user) {
      return toast("पहले Login करें।");
    }

    const postRef = doc(db, "posts", postId);
    const likeRef = doc(db, "posts", postId, "likes", user.uid);

    await runTransaction(db, async (transaction) => {
      const postSnap = await transaction.get(postRef);
      const likeSnap = await transaction.get(likeRef);

      if (!postSnap.exists() || !likeSnap.exists()) return;

      transaction.delete(likeRef);

      transaction.update(postRef, {
        likesCount: Math.max(
          0,
          (postSnap.data().likesCount || 0) - 1
        )
      });
    });

    toast("Like हटा दी गई।");

  } catch (error) {
    console.error("Unlike Post Error:", error);
    toast("Like नहीं हट सकी।");
  }
}
// ==========================================
// PART 17 - CHECK POST LIKE STATUS
// ==========================================

async function hasLikedJanconnectPost(postId) {
  try {
    const user = auth.currentUser;

    if (!user || !postId) return false;

    const likeRef = doc(
      db,
      "posts",
      postId,
      "likes",
      user.uid
    );

    const likeSnap = await getDoc(likeRef);

    return likeSnap.exists();

  } catch (error) {
    console.error("Check Like Error:", error);
    return false;
  }
}
// ==========================================
// PART 17 - ADD COMMENT
// ==========================================

async function addJanconnectComment(postId, commentText) {
  try {
    const user = auth.currentUser;

    if (!user) {
      return toast("कमेंट करने के लिए पहले Login करें।");
    }

    const text = commentText.trim();

    if (!postId || !text) {
      return toast("कृपया कमेंट लिखें।");
    }

    const postRef = doc(db, "posts", postId);
    const postSnap = await getDoc(postRef);

    if (!postSnap.exists()) {
      return toast("पोस्ट नहीं मिली।");
    }

    await addDoc(
      collection(db, "posts", postId, "comments"),
      {
        uid: user.uid,
        username: user.displayName || "JANCONNECT User",
        text: text,
        createdAt: serverTimestamp()
      }
    );

    await updateDoc(postRef, {
      commentsCount: (postSnap.data().commentsCount || 0) + 1
    });

    toast("कमेंट प्रकाशित हो गया! 💬");

  } catch (error) {
    console.error("Add Comment Error:", error);
    toast("कमेंट प्रकाशित नहीं हो सका।");
  }
}
// ==========================================
// PART 17 - LOAD COMMENTS
// ==========================================

async function loadJanconnectComments(postId, maxComments = 30) {
  try {
    if (!postId) return [];

    const commentsQuery = query(
      collection(db, "posts", postId, "comments"),
      orderBy("createdAt", "desc"),
      limit(maxComments)
    );

    const snapshot = await getDocs(commentsQuery);

    return snapshot.docs.map((commentDoc) => ({
      id: commentDoc.id,
      ...commentDoc.data()
    }));

  } catch (error) {
    console.error("Load Comments Error:", error);
    toast("कमेंट लोड नहीं हो सके।");
    return [];
  }
}
// ==========================================
// PART 17 - DELETE COMMENT
// ==========================================

async function deleteJanconnectComment(postId, commentId) {
  try {
    const user = auth.currentUser;

    if (!user) {
      return toast("पहले Login करें।");
    }

    if (!postId || !commentId) {
      return toast("Comment की जानकारी नहीं मिली।");
    }

    const commentRef = doc(
      db,
      "posts",
      postId,
      "comments",
      commentId
    );

    const commentSnap = await getDoc(commentRef);

    if (!commentSnap.exists()) {
      return toast("कमेंट नहीं मिला।");
    }

    if (commentSnap.data().uid !== user.uid) {
      return toast("आप केवल अपना कमेंट डिलीट कर सकते हैं।");
    }

    await deleteDoc(commentRef);

    const postRef = doc(db, "posts", postId);
    const postSnap = await getDoc(postRef);

    if (postSnap.exists()) {
      await updateDoc(postRef, {
        commentsCount: Math.max(
          0,
          (postSnap.data().commentsCount || 0) - 1
        )
      });
    }

    toast("कमेंट डिलीट हो गया!");

  } catch (error) {
    console.error("Delete Comment Error:", error);
    toast("कमेंट डिलीट नहीं हो सका।");
  }
}
// ==========================================
// PART 17 - EDIT COMMENT
// ==========================================

async function editJanconnectComment(postId, commentId, newText) {
  try {
    const user = auth.currentUser;

    if (!user) {
      return toast("पहले Login करें।");
    }

    const text = newText.trim();

    if (!postId || !commentId || !text) {
      return toast("कमेंट की जानकारी सही भरें।");
    }

    const commentRef = doc(
      db,
      "posts",
      postId,
      "comments",
      commentId
    );

    const commentSnap = await getDoc(commentRef);

    if (!commentSnap.exists()) {
      return toast("कमेंट नहीं मिला।");
    }

    if (commentSnap.data().uid !== user.uid) {
      return toast("आप केवल अपना कमेंट एडिट कर सकते हैं।");
    }

    await updateDoc(commentRef, {
      text: text,
      updatedAt: serverTimestamp()
    });

    toast("कमेंट अपडेट हो गया! ✨");

  } catch (error) {
    console.error("Edit Comment Error:", error);
    toast("कमेंट अपडेट नहीं हो सका।");
  }
}
// ==========================================
// PART 17 - SHARE POST
// ==========================================

async function shareJanconnectPost(postId) {
  try {
    if (!postId) {
      return toast("Post ID नहीं मिली।");
    }

    const postURL =
      window.location.origin +
      window.location.pathname +
      "?post=" +
      encodeURIComponent(postId);

    if (navigator.share) {
      await navigator.share({
        title: "JANCONNECT Post",
        text: "यह पोस्ट JANCONNECT पर देखें!",
        url: postURL
      });
    } else {
      await navigator.clipboard.writeText(postURL);
      toast("पोस्ट लिंक कॉपी हो गया!");
    }

  } catch (error) {
    if (error.name !== "AbortError") {
      console.error("Share Post Error:", error);
      toast("पोस्ट शेयर नहीं हो सकी।");
    }
  }
}
// ==========================================
// PART 17 - SAVE POST
// ==========================================

async function saveJanconnectPost(postId) {
  try {
    const user = auth.currentUser;

    if (!user) {
      return toast("पहले Login करें।");
    }

    if (!postId) {
      return toast("Post ID नहीं मिली।");
    }

    const postRef = doc(db, "posts", postId);
    const postSnap = await getDoc(postRef);

    if (!postSnap.exists()) {
      return toast("पोस्ट नहीं मिली।");
    }

    const savedPostRef = doc(
      db,
      "users",
      user.uid,
      "savedPosts",
      postId
    );

    await setDoc(savedPostRef, {
      postId: postId,
      savedAt: serverTimestamp()
    });

    toast("पोस्ट Saved हो गई! 🔖");

  } catch (error) {
    console.error("Save Post Error:", error);
    toast("पोस्ट सेव नहीं हो सकी।");
  }
}
