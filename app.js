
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
  collectionGroup,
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
// ==========================================
// PART 17 - REMOVE SAVED POST
// ==========================================

async function removeSavedJanconnectPost(postId) {
  try {
    const user = auth.currentUser;

    if (!user) {
      return toast("पहले Login करें।");
    }

    if (!postId) {
      return toast("Post ID नहीं मिली।");
    }

    const savedPostRef = doc(
      db,
      "users",
      user.uid,
      "savedPosts",
      postId
    );

    const savedPostSnap = await getDoc(savedPostRef);

    if (!savedPostSnap.exists()) {
      return toast("यह पोस्ट Saved नहीं है।");
    }

    await deleteDoc(savedPostRef);

    toast("Saved Post हटा दी गई।");

  } catch (error) {
    console.error("Remove Saved Post Error:", error);
    toast("Saved Post नहीं हट सकी।");
  }
}
// ==========================================
// PART 17 - LOAD SAVED POSTS
// ==========================================

async function loadSavedJanconnectPosts() {
  try {
    const user = auth.currentUser;

    if (!user) {
      toast("पहले Login करें।");
      return [];
    }

    const savedRef = collection(
      db,
      "users",
      user.uid,
      "savedPosts"
    );

    const savedQuery = query(
      savedRef,
      orderBy("savedAt", "desc"),
      limit(50)
    );

    const snapshot = await getDocs(savedQuery);

    return snapshot.docs.map((savedDoc) => ({
      id: savedDoc.id,
      ...savedDoc.data()
    }));

  } catch (error) {
    console.error("Load Saved Posts Error:", error);
    toast("Saved Posts लोड नहीं हो सकीं।");
    return [];
  }
}
// ==========================================
// PART 17 - CHECK SAVED POST STATUS
// ==========================================

async function isJanconnectPostSaved(postId) {
  try {
    const user = auth.currentUser;

    if (!user || !postId) return false;

    const savedPostRef = doc(
      db,
      "users",
      user.uid,
      "savedPosts",
      postId
    );

    const savedPostSnap = await getDoc(savedPostRef);

    return savedPostSnap.exists();

  } catch (error) {
    console.error("Saved Post Status Error:", error);
    return false;
  }
}
// ==========================================
// PART 17 - REPORT POST
// ==========================================

async function reportJanconnectPost(postId, reason) {
  try {
    const user = auth.currentUser;

    if (!user) {
      return toast("शिकायत करने के लिए पहले Login करें।");
    }

    const reportReason = reason.trim();

    if (!postId || !reportReason) {
      return toast("कृपया शिकायत का कारण लिखें।");
    }

    const postRef = doc(db, "posts", postId);
    const postSnap = await getDoc(postRef);

    if (!postSnap.exists()) {
      return toast("पोस्ट नहीं मिली।");
    }

    await addDoc(collection(db, "postReports"), {
      postId: postId,
      reporterUid: user.uid,
      reportedUserUid: postSnap.data().uid,
      reason: reportReason,
      status: "pending",
      createdAt: serverTimestamp()
    });

    toast("आपकी शिकायत भेज दी गई है।");

  } catch (error) {
    console.error("Report Post Error:", error);
    toast("शिकायत भेजी नहीं जा सकी।");
  }
}
// ==========================================
// PART 17 - HIDE POST
// ==========================================

async function hideJanconnectPost(postId) {
  try {
    const user = auth.currentUser;

    if (!user) {
      return toast("पहले Login करें।");
    }

    if (!postId) {
      return toast("Post ID नहीं मिली।");
    }

    const hiddenPostRef = doc(
      db,
      "users",
      user.uid,
      "hiddenPosts",
      postId
    );

    await setDoc(hiddenPostRef, {
      postId: postId,
      hiddenAt: serverTimestamp()
    });

    toast("पोस्ट आपकी Feed से छिपा दी गई।");

  } catch (error) {
    console.error("Hide Post Error:", error);
    toast("पोस्ट छिपाई नहीं जा सकी।");
  }
}
// ==========================================
// PART 17 - UNHIDE POST
// ==========================================

async function unhideJanconnectPost(postId) {
  try {
    const user = auth.currentUser;

    if (!user) {
      return toast("पहले Login करें।");
    }

    if (!postId) {
      return toast("Post ID नहीं मिली।");
    }

    const hiddenPostRef = doc(
      db,
      "users",
      user.uid,
      "hiddenPosts",
      postId
    );

    const hiddenSnap = await getDoc(hiddenPostRef);

    if (!hiddenSnap.exists()) {
      return toast("यह पोस्ट पहले से छिपी नहीं है।");
    }

    await deleteDoc(hiddenPostRef);

    toast("पोस्ट Unhide हो गई! 🎉");

  } catch (error) {
    console.error("Unhide Post Error:", error);
    toast("पोस्ट Unhide नहीं हो सकी।");
  }
}
// ==========================================
// PART 17 - LOAD HIDDEN POSTS
// ==========================================

async function loadHiddenJanconnectPosts() {
  try {
    const user = auth.currentUser;

    if (!user) {
      toast("पहले Login करें।");
      return [];
    }

    const hiddenRef = collection(
      db,
      "users",
      user.uid,
      "hiddenPosts"
    );

    const hiddenQuery = query(
      hiddenRef,
      orderBy("hiddenAt", "desc"),
      limit(50)
    );

    const snapshot = await getDocs(hiddenQuery);

    return snapshot.docs.map((hiddenDoc) => ({
      id: hiddenDoc.id,
      ...hiddenDoc.data()
    }));

  } catch (error) {
    console.error("Load Hidden Posts Error:", error);
    toast("Hidden Posts लोड नहीं हो सकीं।");
    return [];
  }
}
// ==========================================
// PART 17 - CHECK HIDDEN POST STATUS
// ==========================================

async function isJanconnectPostHidden(postId) {
  try {
    const user = auth.currentUser;

    if (!user || !postId) return false;

    const hiddenPostRef = doc(
      db,
      "users",
      user.uid,
      "hiddenPosts",
      postId
    );

    const hiddenSnap = await getDoc(hiddenPostRef);

    return hiddenSnap.exists();

  } catch (error) {
    console.error("Hidden Post Status Error:", error);
    return false;
  }
}
// ==========================================
// PART 17 - LOAD CLEAN JANCONNECT FEED
// ==========================================

async function loadJanconnectFeed(maxPosts = 20) {
  try {
    const user = auth.currentUser;

    const posts = await loadJanconnectPosts(maxPosts);

    if (!user) return posts;

    const hiddenPosts = await getDocs(
      collection(db, "users", user.uid, "hiddenPosts")
    );

    const hiddenIds = new Set(
      hiddenPosts.docs.map((item) => item.id)
    );

    return posts.filter(
      (post) => !hiddenIds.has(post.id)
    );

  } catch (error) {
    console.error("Load Feed Error:", error);
    toast("Feed लोड नहीं हो सकी।");
    return [];
  }
}
// ==========================================
// PART 17 - LOAD SINGLE POST
// ==========================================

async function loadSingleJanconnectPost(postId) {
  try {
    if (!postId) {
      toast("Post ID नहीं मिली।");
      return null;
    }

    const postRef = doc(db, "posts", postId);
    const postSnap = await getDoc(postRef);

    if (!postSnap.exists()) {
      toast("यह पोस्ट उपलब्ध नहीं है।");
      return null;
    }

    return {
      id: postSnap.id,
      ...postSnap.data()
    };

  } catch (error) {
    console.error("Load Single Post Error:", error);
    toast("पोस्ट लोड नहीं हो सकी।");
    return null;
  }
}
// ==========================================
// PART 17 - OPEN SHARED POST
// ==========================================

async function openSharedJanconnectPost() {
  try {
    const params = new URLSearchParams(window.location.search);
    const postId = params.get("post");

    if (!postId) return null;

    const post = await loadSingleJanconnectPost(postId);

    if (!post) return null;

    return post;

  } catch (error) {
    console.error("Open Shared Post Error:", error);
    toast("Shared Post नहीं खुल सकी।");
    return null;
  }
}
// ==========================================
// PART 17 - LOAD POST AUTHOR
// ==========================================

async function loadJanconnectPostAuthor(uid) {
  try {
    if (!uid) return null;

    const userRef = doc(db, "users", uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      return null;
    }

    const userData = userSnap.data();

    return {
      uid: uid,
      name: userData.name || "JANCONNECT User",
      username: userData.username || "",
      photoURL: userData.photoURL || "",
      janconnectId: userData.janconnectId || ""
    };

  } catch (error) {
    console.error("Post Author Error:", error);
    return null;
  }
}
// ==========================================
// PART 17 - LOAD COMPLETE POST DETAILS
// ==========================================

async function loadJanconnectPostDetails(postId) {
  try {
    const post = await loadSingleJanconnectPost(postId);

    if (!post) return null;

    const author = await loadJanconnectPostAuthor(post.uid);

    return {
      ...post,
      author: author
    };

  } catch (error) {
    console.error("Post Details Error:", error);
    toast("पोस्ट की जानकारी लोड नहीं हो सकी।");
    return null;
  }
}
// ==========================================
// PART 17 - LOAD POST LIKES
// ==========================================

async function loadJanconnectPostLikes(postId) {
  try {
    if (!postId) return [];

    const likesRef = collection(
      db,
      "posts",
      postId,
      "likes"
    );

    const likesQuery = query(
      likesRef,
      orderBy("createdAt", "desc"),
      limit(100)
    );

    const snapshot = await getDocs(likesQuery);

    return snapshot.docs.map((likeDoc) => ({
      uid: likeDoc.id,
      ...likeDoc.data()
    }));

  } catch (error) {
    console.error("Load Post Likes Error:", error);
    toast("Likes लोड नहीं हो सके।");
    return [];
  }
}
// ==========================================
// PART 17 - LOAD LIKED USER PROFILES
// ==========================================

async function loadJanconnectLikedUserProfiles(postId) {
  try {
    const likes = await loadJanconnectPostLikes(postId);

    const profiles = await Promise.all(
      likes.map(async (like) => {
        return await loadJanconnectPostAuthor(like.uid);
      })
    );

    return profiles.filter(Boolean);

  } catch (error) {
    console.error("Liked User Profiles Error:", error);
    toast("यूज़र्स की प्रोफाइल लोड नहीं हो सकीं।");
    return [];
  }
}
// ==========================================
// PART 17 - LOAD COMMENT AUTHOR
// ==========================================

async function loadJanconnectCommentAuthor(uid) {
  try {
    if (!uid) return null;

    const userRef = doc(db, "users", uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) return null;

    const userData = userSnap.data();

    return {
      uid: uid,
      name: userData.name || "JANCONNECT User",
      username: userData.username || "",
      photoURL: userData.photoURL || "",
      janconnectId: userData.janconnectId || ""
    };

  } catch (error) {
    console.error("Comment Author Error:", error);
    return null;
  }
}
// ======================================
// PART 17 - 30
// LOAD COMPLETE POST ENGAGEMENT
// ======================================

async function loadJanconnectPostEngagement(postId) {
  try {
    if (!postId) return null;

    const post = await loadJanconnectPostDetails(postId);

    if (!post) return null;

    const likes = await loadJanconnectPostLikes(postId);
    const comments = await loadJanconnectComments(postId);

    return {
      post: post,
      likes: likes || [],
      comments: comments || [],
      likesCount: likes?.length || 0,
      commentsCount: comments?.length || 0
    };

  } catch (error) {
    console.error("Post Engagement Error:", error);
    return null;
  }
}
// ======================================
// PART 18 - 01
// LOAD TRENDING POSTS
// ======================================

async function loadTrendingJanconnectPosts(maxPosts = 20) {
  try {
    const postsQuery = query(
      collection(db, "posts"),
      orderBy("likesCount", "desc"),
      limit(maxPosts)
    );

    const snapshot = await getDocs(postsQuery);

    return snapshot.docs.map((postDoc) => ({
      id: postDoc.id,
      ...postDoc.data()
    }));

  } catch (error) {
    console.error("Trending Posts Error:", error);
    return [];
  }
}
// ======================================
// PART 18 - 02
// LOAD RECENT POSTS
// ======================================

async function loadRecentJanconnectPosts(maxPosts = 20) {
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
    console.error("Recent Posts Error:", error);
    return [];
  }
}
// ======================================
// PART 18 - 03
// LOAD EXPLORE POSTS
// ======================================

async function loadExploreJanconnectPosts(maxPosts = 30) {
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
    console.error("Explore Posts Error:", error);
    return [];
  }
}
// ======================================
// PART 18 - 04
// SEARCH POSTS BY HASHTAG
// ======================================

async function searchJanconnectPostsByHashtag(hashtag) {
  try {
    if (!hashtag) return [];

    const cleanTag = hashtag
      .trim()
      .replace(/^#/, "")
      .toLowerCase();

    const postsQuery = query(
      collection(db, "posts"),
      where("hashtags", "array-contains", cleanTag),
      limit(30)
    );

    const snapshot = await getDocs(postsQuery);

    return snapshot.docs.map((postDoc) => ({
      id: postDoc.id,
      ...postDoc.data()
    }));

  } catch (error) {
    console.error("Hashtag Search Error:", error);
    return [];
  }
}
// ======================================
// PART 18 - 05
// SEARCH POSTS BY CAPTION
// ======================================

async function searchJanconnectPostsByCaption(searchText) {
  try {
    if (!searchText || !searchText.trim()) return [];

    const searchTerm = searchText.trim().toLowerCase();

    const postsQuery = query(
      collection(db, "posts"),
      orderBy("createdAt", "desc"),
      limit(100)
    );

    const snapshot = await getDocs(postsQuery);

    return snapshot.docs
      .map((postDoc) => ({
        id: postDoc.id,
        ...postDoc.data()
      }))
      .filter((post) =>
        (post.caption || "").toLowerCase().includes(searchTerm)
      );

  } catch (error) {
    console.error("Caption Search Error:", error);
    return [];
  }
}
// ======================================
// PART 18 - 06
// SEARCH POSTS BY CATEGORY
// ======================================

async function loadJanconnectPostsByCategory(category, maxPosts = 30) {
  try {
    if (!category) return [];

    const postsQuery = query(
      collection(db, "posts"),
      where("category", "==", category),
      orderBy("createdAt", "desc"),
      limit(maxPosts)
    );

    const snapshot = await getDocs(postsQuery);

    return snapshot.docs.map((postDoc) => ({
      id: postDoc.id,
      ...postDoc.data()
    }));

  } catch (error) {
    console.error("Category Posts Error:", error);
    return [];
  }
}
// ======================================
// PART 18 - 07
// LOAD VIDEO POSTS
// ======================================

async function loadJanconnectVideoPosts(maxPosts = 30) {
  try {
    const postsQuery = query(
      collection(db, "posts"),
      where("mediaType", "==", "video"),
      orderBy("createdAt", "desc"),
      limit(maxPosts)
    );

    const snapshot = await getDocs(postsQuery);

    return snapshot.docs.map((postDoc) => ({
      id: postDoc.id,
      ...postDoc.data()
    }));

  } catch (error) {
    console.error("Video Posts Error:", error);
    return [];
  }
}
// ======================================
// PART 18 - 08
// LOAD PHOTO POSTS
// ======================================

async function loadJanconnectPhotoPosts(maxPosts = 30) {
  try {
    const postsQuery = query(
      collection(db, "posts"),
      where("mediaType", "==", "image"),
      orderBy("createdAt", "desc"),
      limit(maxPosts)
    );

    const snapshot = await getDocs(postsQuery);

    return snapshot.docs.map((postDoc) => ({
      id: postDoc.id,
      ...postDoc.data()
    }));

  } catch (error) {
    console.error("Photo Posts Error:", error);
    return [];
  }
}
// ======================================
// PART 18 - 09
// LOAD MOST COMMENTED POSTS
// ======================================

async function loadMostCommentedJanconnectPosts(maxPosts = 20) {
  try {
    const postsQuery = query(
      collection(db, "posts"),
      orderBy("commentsCount", "desc"),
      limit(maxPosts)
    );

    const snapshot = await getDocs(postsQuery);

    return snapshot.docs.map((postDoc) => ({
      id: postDoc.id,
      ...postDoc.data()
    }));

  } catch (error) {
    console.error("Most Commented Posts Error:", error);
    return [];
  }
}
// ======================================
// PART 18 - 10
// LOAD POSTS BY USER
// ======================================

async function loadJanconnectPostsByUser(uid, maxPosts = 30) {
  try {
    if (!uid) return [];

    const postsQuery = query(
      collection(db, "posts"),
      where("uid", "==", uid),
      orderBy("createdAt", "desc"),
      limit(maxPosts)
    );

    const snapshot = await getDocs(postsQuery);

    return snapshot.docs.map((postDoc) => ({
      id: postDoc.id,
      ...postDoc.data()
    }));

  } catch (error) {
    console.error("User Posts Error:", error);
    return [];
  }
}
// ======================================
// PART 18 - 11
// LOAD SAVED POSTS FOR EXPLORE
// ======================================

async function loadJanconnectSavedPostsForExplore() {
  try {
    if (!auth.currentUser) return [];

    const savedRef = collection(
      db,
      "users",
      auth.currentUser.uid,
      "savedPosts"
    );

    const snapshot = await getDocs(savedRef);

    const posts = await Promise.all(
      snapshot.docs.map(async (savedDoc) => {
        return await loadSingleJanconnectPost(savedDoc.id);
      })
    );

    return posts.filter((post) => post !== null);

  } catch (error) {
    console.error("Saved Explore Posts Error:", error);
    return [];
  }
}
// ======================================
// PART 18 - 12
// FILTER HIDDEN POSTS FROM EXPLORE
// ======================================

async function filterHiddenJanconnectExplorePosts(posts) {
  try {
    if (!Array.isArray(posts)) return [];

    if (!auth.currentUser) return posts;

    const hiddenRef = collection(
      db,
      "users",
      auth.currentUser.uid,
      "hiddenPosts"
    );

    const hiddenSnapshot = await getDocs(hiddenRef);

    const hiddenPostIds = new Set(
      hiddenSnapshot.docs.map((item) => item.id)
    );

    return posts.filter(
      (post) => post && !hiddenPostIds.has(post.id)
    );

  } catch (error) {
    console.error("Hidden Explore Filter Error:", error);
    return posts;
  }
}
// ======================================
// PART 18 - 13
// REFRESH EXPLORE POSTS
// ======================================

async function refreshJanconnectExplorePosts(maxPosts = 30) {
  try {
    const posts = await loadExploreJanconnectPosts(maxPosts);

    const visiblePosts =
      await filterHiddenJanconnectExplorePosts(posts);

    return visiblePosts;

  } catch (error) {
    console.error("Explore Refresh Error:", error);
    return [];
  }
}
// ======================================
// PART 18 - 14
// COUNT EXPLORE POSTS
// ======================================

async function countJanconnectExplorePosts() {
  try {
    const postsQuery = query(
      collection(db, "posts")
    );

    const snapshot = await getDocs(postsQuery);

    return {
      totalPosts: snapshot.size
    };

  } catch (error) {
    console.error("Explore Posts Count Error:", error);

    return {
      totalPosts: 0
    };
  }
}
// ======================================
// PART 18 - 15
// EXPLORE DASHBOARD
// ======================================

async function loadJanconnectExploreDashboard() {
  try {
    const [
      trendingPosts,
      recentPosts,
      mostCommentedPosts,
      totalPosts
    ] = await Promise.all([
      loadTrendingJanconnectPosts(10),
      loadRecentJanconnectPosts(10),
      loadMostCommentedJanconnectPosts(10),
      countJanconnectExplorePosts()
    ]);

    const visibleTrending =
      await filterHiddenJanconnectExplorePosts(trendingPosts);

    const visibleRecent =
      await filterHiddenJanconnectExplorePosts(recentPosts);

    const visibleCommented =
      await filterHiddenJanconnectExplorePosts(mostCommentedPosts);

    return {
      trendingPosts: visibleTrending,
      recentPosts: visibleRecent,
      mostCommentedPosts: visibleCommented,
      totalPosts: totalPosts.totalPosts
    };

  } catch (error) {
    console.error("Explore Dashboard Error:", error);
    return null;
  }
}
// ======================================
// PART 19 - 01
// CREATE PRIVATE CHAT
// ======================================

async function createJanconnectPrivateChat(targetUid) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || !targetUid) {
      throw new Error("Login और User ID जरूरी हैं");
    }

    if (currentUser.uid === targetUid) {
      throw new Error("आप खुद से चैट नहीं कर सकते");
    }

    const members = [
      currentUser.uid,
      targetUid
    ].sort();

    const chatId = members.join("_");

    const chatRef = doc(db, "chats", chatId);
    const chatSnap = await getDoc(chatRef);

    if (!chatSnap.exists()) {
      await setDoc(chatRef, {
        members: members,
        createdAt: serverTimestamp(),
        lastMessage: "",
        lastMessageAt: serverTimestamp()
      });
    }

    return chatId;

  } catch (error) {
    console.error("Create Private Chat Error:", error);
    return null;
  }
}
// ======================================
// PART 19 - 02
// SEND CHAT MESSAGE
// ======================================

async function sendJanconnectChatMessage(chatId, messageText) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || !chatId || !messageText?.trim()) {
      return false;
    }

    const chatRef = doc(db, "chats", chatId);
    const chatSnap = await getDoc(chatRef);

    if (!chatSnap.exists()) {
      throw new Error("Chat नहीं मिली");
    }

    const chatData = chatSnap.data();

    if (!chatData.members?.includes(currentUser.uid)) {
      throw new Error("आप इस चैट के सदस्य नहीं हैं");
    }

    const messageRef = await addDoc(
      collection(db, "chats", chatId, "messages"),
      {
        senderId: currentUser.uid,
        text: messageText.trim(),
        createdAt: serverTimestamp(),
        messageType: "text",
        isRead: false
      }
    );

    await updateDoc(chatRef, {
      lastMessage: messageText.trim(),
      lastMessageAt: serverTimestamp(),
      lastMessageSenderId: currentUser.uid
    });

    return messageRef.id;

  } catch (error) {
    console.error("Send Chat Message Error:", error);
    return false;
  }
}
// ======================================
// PART 19 - 03
// LOAD CHAT MESSAGES
// ======================================

async function loadJanconnectChatMessages(chatId, maxMessages = 50) {
  try {
    if (!auth.currentUser || !chatId) return [];

    const chatRef = doc(db, "chats", chatId);
    const chatSnap = await getDoc(chatRef);

    if (!chatSnap.exists()) return [];

    if (!chatSnap.data().members?.includes(auth.currentUser.uid)) {
      throw new Error("आप इस चैट के सदस्य नहीं हैं");
    }

    const messagesQuery = query(
      collection(db, "chats", chatId, "messages"),
      orderBy("createdAt", "desc"),
      limit(maxMessages)
    );

    const snapshot = await getDocs(messagesQuery);

    return snapshot.docs.map((messageDoc) => ({
      id: messageDoc.id,
      ...messageDoc.data()
    })).reverse();

  } catch (error) {
    console.error("Load Chat Messages Error:", error);
    return [];
  }
}
// ======================================
// PART 19 - 04
// DELETE CHAT MESSAGE
// ======================================

async function deleteJanconnectChatMessage(chatId, messageId) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || !chatId || !messageId) {
      return false;
    }

    const messageRef = doc(
      db,
      "chats",
      chatId,
      "messages",
      messageId
    );

    const messageSnap = await getDoc(messageRef);

    if (!messageSnap.exists()) return false;

    if (messageSnap.data().senderId !== currentUser.uid) {
      throw new Error("आप केवल अपना मैसेज डिलीट कर सकते हैं");
    }

    await deleteDoc(messageRef);

    return true;

  } catch (error) {
    console.error("Delete Chat Message Error:", error);
    return false;
  }
}
// ======================================
// PART 19 - 05
// EDIT CHAT MESSAGE
// ======================================

async function editJanconnectChatMessage(chatId, messageId, newText) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || !chatId || !messageId || !newText?.trim()) {
      return false;
    }

    const messageRef = doc(
      db,
      "chats",
      chatId,
      "messages",
      messageId
    );

    const messageSnap = await getDoc(messageRef);

    if (!messageSnap.exists()) return false;

    if (messageSnap.data().senderId !== currentUser.uid) {
      throw new Error("आप केवल अपना मैसेज एडिट कर सकते हैं");
    }

    await updateDoc(messageRef, {
      text: newText.trim(),
      edited: true,
      editedAt: serverTimestamp()
    });

    return true;

  } catch (error) {
    console.error("Edit Chat Message Error:", error);
    return false;
  }
}
// ======================================
// PART 19 - 06
// MARK CHAT MESSAGES AS READ
// ======================================

async function markJanconnectMessagesAsRead(chatId) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || !chatId) return false;

    const chatRef = doc(db, "chats", chatId);
    const chatSnap = await getDoc(chatRef);

    if (!chatSnap.exists()) return false;

    if (!chatSnap.data().members?.includes(currentUser.uid)) {
      throw new Error("आप इस चैट के सदस्य नहीं हैं");
    }

    const messagesQuery = query(
      collection(db, "chats", chatId, "messages"),
      where("senderId", "!=", currentUser.uid),
      limit(100)
    );

    const snapshot = await getDocs(messagesQuery);

    const unreadMessages = snapshot.docs.filter(
      (messageDoc) => messageDoc.data().isRead !== true
    );

    await Promise.all(
      unreadMessages.map((messageDoc) =>
        updateDoc(messageDoc.ref, {
          isRead: true,
          readAt: serverTimestamp()
        })
      )
    );

    return true;

  } catch (error) {
    console.error("Mark Messages Read Error:", error);
    return false;
  }
}
// ======================================
// PART 19 - 07
// COUNT UNREAD CHAT MESSAGES
// ======================================

async function countJanconnectUnreadMessages(chatId) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || !chatId) return 0;

    const messagesQuery = query(
      collection(db, "chats", chatId, "messages"),
      where("senderId", "!=", currentUser.uid),
      where("isRead", "==", false),
      limit(100)
    );

    const snapshot = await getDocs(messagesQuery);

    return snapshot.size;

  } catch (error) {
    console.error("Unread Messages Count Error:", error);
    return 0;
  }
}
// ======================================
// PART 19 - 08
// LOAD USER CHAT LIST
// ======================================

async function loadJanconnectChatList() {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) return [];

    const chatsQuery = query(
      collection(db, "chats"),
      where("members", "array-contains", currentUser.uid),
      orderBy("lastMessageAt", "desc"),
      limit(50)
    );

    const snapshot = await getDocs(chatsQuery);

    return snapshot.docs.map((chatDoc) => ({
      id: chatDoc.id,
      ...chatDoc.data()
    }));

  } catch (error) {
    console.error("Chat List Error:", error);
    return [];
  }
}
// ======================================
// PART 19 - 09
// LOAD CHAT PARTICIPANT PROFILE
// ======================================

async function loadJanconnectChatParticipant(chatId) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || !chatId) return null;

    const chatRef = doc(db, "chats", chatId);
    const chatSnap = await getDoc(chatRef);

    if (!chatSnap.exists()) return null;

    const chatData = chatSnap.data();

    if (!chatData.members?.includes(currentUser.uid)) {
      throw new Error("आप इस चैट के सदस्य नहीं हैं");
    }

    const otherUid = chatData.members.find(
      (uid) => uid !== currentUser.uid
    );

    if (!otherUid) return null;

    const userRef = doc(db, "users", otherUid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) return null;

    const userData = userSnap.data();

    return {
      uid: otherUid,
      name: userData.name || "JANCONNECT User",
      username: userData.username || "",
      photoURL: userData.photoURL || "",
      janconnectId: userData.janconnectId || ""
    };

  } catch (error) {
    console.error("Chat Participant Error:", error);
    return null;
  }
}
// ======================================
// PART 19 - 10
// DELETE USER CHAT
// ======================================

async function deleteJanconnectUserChat(chatId) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || !chatId) return false;

    const chatRef = doc(db, "chats", chatId);
    const chatSnap = await getDoc(chatRef);

    if (!chatSnap.exists()) return false;

    if (!chatSnap.data().members?.includes(currentUser.uid)) {
      throw new Error("आप इस चैट के सदस्य नहीं हैं");
    }

    await setDoc(
      doc(db, "users", currentUser.uid, "deletedChats", chatId),
      {
        deletedAt: serverTimestamp()
      }
    );

    return true;

  } catch (error) {
    console.error("Delete User Chat Error:", error);
    return false;
  }
}
// ======================================
// PART 19 - 11
// MUTE USER CHAT
// ======================================

async function muteJanconnectChat(chatId) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || !chatId) return false;

    const chatRef = doc(db, "chats", chatId);
    const chatSnap = await getDoc(chatRef);

    if (!chatSnap.exists()) return false;

    if (!chatSnap.data().members?.includes(currentUser.uid)) {
      throw new Error("आप इस चैट के सदस्य नहीं हैं");
    }

    await setDoc(
      doc(db, "users", currentUser.uid, "mutedChats", chatId),
      {
        muted: true,
        mutedAt: serverTimestamp()
      }
    );

    return true;

  } catch (error) {
    console.error("Mute Chat Error:", error);
    return false;
  }
}
// ======================================
// PART 19 - 12
// UNMUTE USER CHAT
// ======================================

async function unmuteJanconnectChat(chatId) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || !chatId) return false;

    const chatRef = doc(db, "chats", chatId);
    const chatSnap = await getDoc(chatRef);

    if (!chatSnap.exists()) return false;

    if (!chatSnap.data().members?.includes(currentUser.uid)) {
      throw new Error("आप इस चैट के सदस्य नहीं हैं");
    }

    await deleteDoc(
      doc(db, "users", currentUser.uid, "mutedChats", chatId)
    );

    return true;

  } catch (error) {
    console.error("Unmute Chat Error:", error);
    return false;
  }
}
// ======================================
// PART 19 - 13
// SEARCH CHAT MESSAGES
// ======================================

async function searchJanconnectChatMessages(chatId, searchText) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || !chatId || !searchText?.trim()) {
      return [];
    }

    const chatRef = doc(db, "chats", chatId);
    const chatSnap = await getDoc(chatRef);

    if (!chatSnap.exists()) return [];

    if (!chatSnap.data().members?.includes(currentUser.uid)) {
      throw new Error("आप इस चैट के सदस्य नहीं हैं");
    }

    const messagesQuery = query(
      collection(db, "chats", chatId, "messages"),
      orderBy("createdAt", "desc"),
      limit(100)
    );

    const snapshot = await getDocs(messagesQuery);

    const term = searchText.trim().toLowerCase();

    return snapshot.docs
      .map((messageDoc) => ({
        id: messageDoc.id,
        ...messageDoc.data()
      }))
      .filter((message) =>
        (message.text || "").toLowerCase().includes(term)
      );

  } catch (error) {
    console.error("Search Chat Messages Error:", error);
    return [];
  }
}
// ======================================
// PART 19 - 14
// SEND EMOJI MESSAGE
// ======================================

async function sendJanconnectEmojiMessage(chatId, emoji) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || !chatId || !emoji?.trim()) {
      return false;
    }

    const chatRef = doc(db, "chats", chatId);
    const chatSnap = await getDoc(chatRef);

    if (!chatSnap.exists()) return false;

    if (!chatSnap.data().members?.includes(currentUser.uid)) {
      throw new Error("आप इस चैट के सदस्य नहीं हैं");
    }

    const messageRef = await addDoc(
      collection(db, "chats", chatId, "messages"),
      {
        senderId: currentUser.uid,
        text: emoji.trim(),
        messageType: "emoji",
        isRead: false,
        createdAt: serverTimestamp()
      }
    );

    await updateDoc(chatRef, {
      lastMessage: emoji.trim(),
      lastMessageAt: serverTimestamp(),
      lastMessageSenderId: currentUser.uid
    });

    return messageRef.id;

  } catch (error) {
    console.error("Emoji Message Error:", error);
    return false;
  }
}
// ======================================
// PART 19 - 15
// CHAT DASHBOARD
// ======================================

async function loadJanconnectChatDashboard() {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) return null;

    const chats = await loadJanconnectChatList();

    const chatDashboard = await Promise.all(
      chats.map(async (chat) => {
        const otherUid = chat.members?.find(
          (uid) => uid !== currentUser.uid
        );

        const profile = otherUid
          ? await loadJanconnectChatParticipant(chat.id)
          : null;

        const unreadCount =
          await countJanconnectUnreadMessages(chat.id);

        return {
          chatId: chat.id,
          participant: profile,
          lastMessage: chat.lastMessage || "",
          lastMessageAt: chat.lastMessageAt || null,
          unreadCount: unreadCount
        };
      })
    );

    return chatDashboard;

  } catch (error) {
    console.error("Chat Dashboard Error:", error);
    return [];
  }
}
// ======================================
// PART 20 - 01
// CREATE NOTIFICATION
// ======================================

async function createJanconnectNotification(
  targetUid,
  type,
  message,
  relatedId = ""
) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || !targetUid || !type || !message) {
      return false;
    }

    if (currentUser.uid === targetUid) {
      return false;
    }

    const notificationRef = await addDoc(
      collection(db, "users", targetUid, "notifications"),
      {
        senderId: currentUser.uid,
        type: type,
        message: message,
        relatedId: relatedId,
        isRead: false,
        createdAt: serverTimestamp()
      }
    );

    return notificationRef.id;

  } catch (error) {
    console.error("Create Notification Error:", error);
    return false;
  }
}
// ======================================
// PART 20 - 02
// LOAD USER NOTIFICATIONS
// ======================================

async function loadJanconnectNotifications(maxNotifications = 50) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) return [];

    const notificationsQuery = query(
      collection(db, "users", currentUser.uid, "notifications"),
      orderBy("createdAt", "desc"),
      limit(maxNotifications)
    );

    const snapshot = await getDocs(notificationsQuery);

    return snapshot.docs.map((notificationDoc) => ({
      id: notificationDoc.id,
      ...notificationDoc.data()
    }));

  } catch (error) {
    console.error("Load Notifications Error:", error);
    return [];
  }
}
// ======================================
// PART 20 - 03
// MARK NOTIFICATION AS READ
// ======================================

async function markJanconnectNotificationAsRead(notificationId) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || !notificationId) return false;

    const notificationRef = doc(
      db,
      "users",
      currentUser.uid,
      "notifications",
      notificationId
    );

    const notificationSnap = await getDoc(notificationRef);

    if (!notificationSnap.exists()) return false;

    await updateDoc(notificationRef, {
      isRead: true,
      readAt: serverTimestamp()
    });

    return true;

  } catch (error) {
    console.error("Mark Notification Read Error:", error);
    return false;
  }
}
// ======================================
// PART 20 - 04
// MARK ALL NOTIFICATIONS AS READ
// ======================================

async function markAllJanconnectNotificationsAsRead() {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) return false;

    const notificationsQuery = query(
      collection(db, "users", currentUser.uid, "notifications"),
      where("isRead", "==", false),
      limit(100)
    );

    const snapshot = await getDocs(notificationsQuery);

    await Promise.all(
      snapshot.docs.map((notificationDoc) =>
        updateDoc(notificationDoc.ref, {
          isRead: true,
          readAt: serverTimestamp()
        })
      )
    );

    return true;

  } catch (error) {
    console.error("Mark All Notifications Error:", error);
    return false;
  }
}
// ======================================
// PART 20 - 05
// COUNT UNREAD NOTIFICATIONS
// ======================================

async function countJanconnectUnreadNotifications() {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) return 0;

    const notificationsQuery = query(
      collection(db, "users", currentUser.uid, "notifications"),
      where("isRead", "==", false),
      limit(100)
    );

    const snapshot = await getDocs(notificationsQuery);

    return snapshot.size;

  } catch (error) {
    console.error("Unread Notifications Error:", error);
    return 0;
  }
}
// ======================================
// PART 20 - 06
// DELETE NOTIFICATION
// ======================================

async function deleteJanconnectNotification(notificationId) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || !notificationId) return false;

    const notificationRef = doc(
      db,
      "users",
      currentUser.uid,
      "notifications",
      notificationId
    );

    const notificationSnap = await getDoc(notificationRef);

    if (!notificationSnap.exists()) return false;

    await deleteDoc(notificationRef);

    return true;

  } catch (error) {
    console.error("Delete Notification Error:", error);
    return false;
  }
}
// ======================================
// PART 20 - 07
// FILTER NOTIFICATIONS BY TYPE
// ======================================

async function filterJanconnectNotificationsByType(type) {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || !type) return [];

    const notificationsQuery = query(
      collection(
        db,
        "users",
        currentUser.uid,
        "notifications"
      ),
      where("type", "==", type),
      orderBy("createdAt", "desc"),
      limit(50)
    );

    const snapshot = await getDocs(notificationsQuery);

    return snapshot.docs.map((notificationDoc) => ({
      id: notificationDoc.id,
      ...notificationDoc.data()
    }));

  } catch (error) {
    console.error("Filter Notifications Error:", error);
    return [];
  }
}
// ======================================
// PART 20 - 08
// SEND LIKE NOTIFICATION
// ======================================

async function sendJanconnectLikeNotification(
  postOwnerUid,
  postId
) {
  try {
    if (!postOwnerUid || !postId) return false;

    return await createJanconnectNotification(
      postOwnerUid,
      "like",
      "आपकी पोस्ट को किसी ने Like किया है।",
      postId
    );

  } catch (error) {
    console.error("Like Notification Error:", error);
    return false;
  }
}
// ======================================
// PART 20 - 09
// SEND COMMENT NOTIFICATION
// ======================================

async function sendJanconnectCommentNotification(
  postOwnerUid,
  postId
) {
  try {
    if (!postOwnerUid || !postId) return false;

    return await createJanconnectNotification(
      postOwnerUid,
      "comment",
      "किसी ने आपकी पोस्ट पर Comment किया है।",
      postId
    );

  } catch (error) {
    console.error("Comment Notification Error:", error);
    return false;
  }
}
// ======================================
// PART 20 - 10
// SEND FOLLOW NOTIFICATION
// ======================================

async function sendJanconnectFollowNotification(
  targetUid
) {
  try {
    if (!targetUid) return false;

    return await createJanconnectNotification(
      targetUid,
      "follow",
      "किसी ने आपको Follow किया है।"
    );

  } catch (error) {
    console.error("Follow Notification Error:", error);
    return false;
  }
}
// ======================================
// PART 20 - 11
// SEND MESSAGE NOTIFICATION
// ======================================

async function sendJanconnectMessageNotification(
  targetUid,
  chatId
) {
  try {
    if (!targetUid || !chatId) return false;

    return await createJanconnectNotification(
      targetUid,
      "message",
      "आपको एक नया Message मिला है।",
      chatId
    );

  } catch (error) {
    console.error("Message Notification Error:", error);
    return false;
  }
}
// ======================================
// PART 20 - 12
// NOTIFICATION DASHBOARD
// ======================================

async function loadJanconnectNotificationDashboard() {
  try {
    if (!auth.currentUser) return null;

    const notifications =
      await loadJanconnectNotifications(50);

    const unreadCount =
      await countJanconnectUnreadNotifications();

    return {
      notifications: notifications || [],
      unreadCount: unreadCount || 0,
      totalCount: (notifications || []).length
    };

  } catch (error) {
    console.error("Notification Dashboard Error:", error);
    return null;
  }
}
// ======================================
// PART 21 - 01
// CREATE REELS COLLECTION
// ======================================

async function createJanconnectReel(reelData) {
  try {
    if (!auth.currentUser) {
      throw new Error("कृपया पहले Login करें।");
    }

    if (!reelData || !reelData.videoUrl) {
      throw new Error("वीडियो URL जरूरी है।");
    }

    const reel = {
      uid: auth.currentUser.uid,
      videoUrl: reelData.videoUrl,
      caption: reelData.caption || "",
      thumbnailUrl: reelData.thumbnailUrl || "",
      likesCount: 0,
      commentsCount: 0,
      viewsCount: 0,
      createdAt: serverTimestamp()
    };

    const reelRef = await addDoc(
      collection(db, "reels"),
      reel
    );

    return {
      success: true,
      reelId: reelRef.id
    };

  } catch (error) {
    console.error("Create Reel Error:", error);
    return {
      success: false,
      message: error.message
    };
  }
}
// ======================================
// PART 21 - 02
// LOAD REELS FEED
// ======================================

async function loadJanconnectReels(maxReels = 20) {
  try {
    const reelsQuery = query(
      collection(db, "reels"),
      orderBy("createdAt", "desc"),
      limit(maxReels)
    );

    const snapshot = await getDocs(reelsQuery);

    return snapshot.docs.map(docSnap => ({
      id: docSnap.id,
      ...docSnap.data()
    }));

  } catch (error) {
    console.error("Load Reels Error:", error);
    return [];
  }
}
// ======================================
// PART 21 - 03
// LOAD USER REELS
// ======================================

async function loadJanconnectUserReels(
  userUid,
  maxReels = 20
) {
  try {
    if (!userUid) return [];

    const reelsQuery = query(
      collection(db, "reels"),
      where("uid", "==", userUid),
      orderBy("createdAt", "desc"),
      limit(maxReels)
    );

    const snapshot = await getDocs(reelsQuery);

    return snapshot.docs.map(docSnap => ({
      id: docSnap.id,
      ...docSnap.data()
    }));

  } catch (error) {
    console.error("Load User Reels Error:", error);
    return [];
  }
}
// ======================================
// PART 21 - 04
// LIKE REEL
// ======================================

async function likeJanconnectReel(reelId) {
  try {
    if (!auth.currentUser) {
      throw new Error("कृपया पहले Login करें।");
    }

    if (!reelId) return false;

    const likeRef = doc(
      db,
      "reels",
      reelId,
      "likes",
      auth.currentUser.uid
    );

    const result = await runTransaction(db, async (transaction) => {
      const likeSnap = await transaction.get(likeRef);

      if (likeSnap.exists()) return false;

      transaction.set(likeRef, {
        uid: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });

      return true;
    });

    return result;

  } catch (error) {
    console.error("Like Reel Error:", error);
    return false;
  }
}
// ======================================
// PART 21 - 05
// UNLIKE REEL
// ======================================

async function unlikeJanconnectReel(reelId) {
  try {
    if (!auth.currentUser) {
      throw new Error("कृपया पहले Login करें।");
    }

    if (!reelId) return false;

    const likeRef = doc(
      db,
      "reels",
      reelId,
      "likes",
      auth.currentUser.uid
    );

    const likeSnap = await getDoc(likeRef);

    if (!likeSnap.exists()) return false;

    await deleteDoc(likeRef);

    return true;

  } catch (error) {
    console.error("Unlike Reel Error:", error);
    return false;
  }
}
// ======================================
// PART 21 - 06
// CHECK REEL LIKE
// ======================================

async function hasLikedJanconnectReel(reelId) {
  try {
    if (!auth.currentUser || !reelId) {
      return false;
    }

    const likeRef = doc(
      db,
      "reels",
      reelId,
      "likes",
      auth.currentUser.uid
    );

    const likeSnap = await getDoc(likeRef);

    return likeSnap.exists();

  } catch (error) {
    console.error("Check Reel Like Error:", error);
    return false;
  }
}
// ======================================
// PART 21 - 07
// ADD REEL COMMENT
// ======================================

async function addJanconnectReelComment(
  reelId,
  commentText
) {
  try {
    if (!auth.currentUser) {
      throw new Error("कृपया पहले Login करें।");
    }

    if (!reelId || !commentText?.trim()) {
      return false;
    }

    const commentRef = await addDoc(
      collection(db, "reels", reelId, "comments"),
      {
        uid: auth.currentUser.uid,
        text: commentText.trim(),
        createdAt: serverTimestamp()
      }
    );

    return {
      success: true,
      commentId: commentRef.id
    };

  } catch (error) {
    console.error("Reel Comment Error:", error);
    return false;
  }
}
// ======================================
// PART 21 - 08
// LOAD REEL COMMENTS
// ======================================

async function loadJanconnectReelComments(
  reelId,
  maxComments = 50
) {
  try {
    if (!reelId) return [];

    const commentsQuery = query(
      collection(db, "reels", reelId, "comments"),
      orderBy("createdAt", "desc"),
      limit(maxComments)
    );

    const snapshot = await getDocs(commentsQuery);

    return snapshot.docs.map(docSnap => ({
      id: docSnap.id,
      ...docSnap.data()
    }));

  } catch (error) {
    console.error("Load Reel Comments Error:", error);
    return [];
  }
}
// ======================================
// PART 21 - 09
// DELETE REEL COMMENT
// ======================================

async function deleteJanconnectReelComment(
  reelId,
  commentId
) {
  try {
    if (!auth.currentUser) {
      throw new Error("कृपया पहले Login करें।");
    }

    if (!reelId || !commentId) return false;

    const commentRef = doc(
      db,
      "reels",
      reelId,
      "comments",
      commentId
    );

    const commentSnap = await getDoc(commentRef);

    if (!commentSnap.exists()) return false;

    if (commentSnap.data().uid !== auth.currentUser.uid) {
      throw new Error("आप केवल अपना Comment हटा सकते हैं।");
    }

    await deleteDoc(commentRef);

    return true;

  } catch (error) {
    console.error("Delete Reel Comment Error:", error);
    return false;
  }
}
// ======================================
// PART 21 - 10
// SHARE REEL
// ======================================

async function shareJanconnectReel(reelId) {
  try {
    if (!reelId) return false;

    const reelUrl =
      `${window.location.origin}/?reel=${encodeURIComponent(reelId)}`;

    if (navigator.share) {
      await navigator.share({
        title: "JANCONNECT Reel",
        text: "यह शानदार Reel JANCONNECT पर देखें!",
        url: reelUrl
      });
    } else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(reelUrl);
      toast("Reel लिंक कॉपी हो गया!");
    } else {
      return reelUrl;
    }

    return true;

  } catch (error) {
    if (error.name === "AbortError") return false;

    console.error("Share Reel Error:", error);
    return false;
  }
}
// ======================================
// PART 21 - 11
// SAVE REEL
// ======================================

async function saveJanconnectReel(reelId) {
  try {
    if (!auth.currentUser) {
      throw new Error("कृपया पहले Login करें।");
    }

    if (!reelId) return false;

    const savedRef = doc(
      db,
      "users",
      auth.currentUser.uid,
      "savedReels",
      reelId
    );

    await setDoc(savedRef, {
      reelId: reelId,
      savedAt: serverTimestamp()
    });

    return true;

  } catch (error) {
    console.error("Save Reel Error:", error);
    return false;
  }
}
// ======================================
// PART 21 - 12
// REMOVE SAVED REEL
// ======================================

async function removeJanconnectSavedReel(reelId) {
  try {
    if (!auth.currentUser) {
      throw new Error("कृपया पहले Login करें।");
    }

    if (!reelId) return false;

    const savedRef = doc(
      db,
      "users",
      auth.currentUser.uid,
      "savedReels",
      reelId
    );

    await deleteDoc(savedRef);

    return true;

  } catch (error) {
    console.error("Remove Saved Reel Error:", error);
    return false;
  }
}
// ======================================
// PART 21 - 13
// LOAD SAVED REELS
// ======================================

async function loadJanconnectSavedReels(
  maxReels = 50
) {
  try {
    if (!auth.currentUser) {
      throw new Error("कृपया पहले Login करें।");
    }

    const savedQuery = query(
      collection(
        db,
        "users",
        auth.currentUser.uid,
        "savedReels"
      ),
      orderBy("savedAt", "desc"),
      limit(maxReels)
    );

    const snapshot = await getDocs(savedQuery);

    const reels = await Promise.all(
      snapshot.docs.map(async (savedDoc) => {
        const reelSnap = await getDoc(
          doc(db, "reels", savedDoc.id)
        );

        if (!reelSnap.exists()) return null;

        return {
          id: reelSnap.id,
          ...reelSnap.data()
        };
      })
    );

    return reels.filter(Boolean);

  } catch (error) {
    console.error("Load Saved Reels Error:", error);
    return [];
  }
}
// ======================================
// PART 21 - 14
// COUNT REEL VIEWS
// ======================================

async function viewJanconnectReel(reelId) {
  try {
    if (!reelId) return false;

    const viewerId = auth.currentUser?.uid;

    if (!viewerId) return false;

    const viewRef = doc(
      db,
      "reels",
      reelId,
      "views",
      viewerId
    );

    const reelRef = doc(db, "reels", reelId);

    const result = await runTransaction(
      db,
      async (transaction) => {
        const viewSnap = await transaction.get(viewRef);
        const reelSnap = await transaction.get(reelRef);

        if (!reelSnap.exists()) return false;
        if (viewSnap.exists()) return false;

        transaction.set(viewRef, {
          uid: viewerId,
          viewedAt: serverTimestamp()
        });

        transaction.update(reelRef, {
          viewsCount:
            (reelSnap.data().viewsCount || 0) + 1
        });

        return true;
      }
    );

    return result;

  } catch (error) {
    console.error("Reel View Error:", error);
    return false;
  }
}
// ======================================
// PART 21 - 15
// LOAD TRENDING REELS
// ======================================

async function loadJanconnectTrendingReels(
  maxReels = 20
) {
  try {
    const reelsQuery = query(
      collection(db, "reels"),
      orderBy("viewsCount", "desc"),
      limit(maxReels)
    );

    const snapshot = await getDocs(reelsQuery);

    return snapshot.docs.map(docSnap => ({
      id: docSnap.id,
      ...docSnap.data()
    }));

  } catch (error) {
    console.error("Trending Reels Error:", error);
    return [];
  }
}
// ================================================
// JANCONNECT - PART 22
// COMPLETE LIVE STREAMING SYSTEM
// ================================================


// ================================================
// PART 22 - 01
// START LIVE STREAM
// ================================================

async function startJanconnectLive(title, description = "") {
  try {
    if (!auth.currentUser) {
      throw new Error("कृपया पहले Login करें।");
    }

    if (!title?.trim()) {
      throw new Error("Live का Title लिखें।");
    }

    const liveRef = doc(collection(db, "liveStreams"));

    const liveData = {
      hostUid: auth.currentUser.uid,
      title: title.trim(),
      description: description.trim(),
      status: "live",
      viewerCount: 0,
      likesCount: 0,
      commentsCount: 0,
      startedAt: serverTimestamp(),
      endedAt: null
    };

    await setDoc(liveRef, liveData);

    return {
      success: true,
      liveId: liveRef.id
    };

  } catch (error) {
    console.error("Start Live Error:", error);

    return {
      success: false,
      message: error.message
    };
  }
}


// ================================================
// PART 22 - 02
// LOAD LIVE FEED
// ================================================

async function loadJanconnectLiveFeed(maxLives = 30) {
  try {
    const liveQuery = query(
      collection(db, "liveStreams"),
      where("status", "==", "live"),
      orderBy("startedAt", "desc"),
      limit(maxLives)
    );

    const snapshot = await getDocs(liveQuery);

    return snapshot.docs.map(liveDoc => ({
      id: liveDoc.id,
      ...liveDoc.data()
    }));

  } catch (error) {
    console.error("Live Feed Error:", error);
    return [];
  }
}


// ================================================
// PART 22 - 03
// JOIN LIVE STREAM
// ================================================

async function joinJanconnectLive(liveId) {
  try {
    if (!auth.currentUser) {
      throw new Error("पहले Login करें।");
    }

    if (!liveId) return false;

    const uid = auth.currentUser.uid;

    const liveRef = doc(db, "liveStreams", liveId);

    const viewerRef = doc(
      db,
      "liveStreams",
      liveId,
      "viewers",
      uid
    );

    return await runTransaction(db, async transaction => {
      const liveSnap = await transaction.get(liveRef);
      const viewerSnap = await transaction.get(viewerRef);

      if (!liveSnap.exists()) {
        throw new Error("Live Stream नहीं मिली।");
      }

      if (liveSnap.data().status !== "live") {
        throw new Error("यह Live Stream समाप्त हो चुकी है।");
      }

      if (viewerSnap.exists()) return true;

      transaction.set(viewerRef, {
        uid: uid,
        joinedAt: serverTimestamp()
      });

      transaction.update(liveRef, {
        viewerCount: (liveSnap.data().viewerCount || 0) + 1
      });

      return true;
    });

  } catch (error) {
    console.error("Join Live Error:", error);
    return false;
  }
}


// ================================================
// PART 22 - 04
// LEAVE LIVE STREAM
// ================================================

async function leaveJanconnectLive(liveId) {
  try {
    if (!auth.currentUser || !liveId) return false;

    const uid = auth.currentUser.uid;

    const liveRef = doc(db, "liveStreams", liveId);

    const viewerRef = doc(
      db,
      "liveStreams",
      liveId,
      "viewers",
      uid
    );

    return await runTransaction(db, async transaction => {
      const liveSnap = await transaction.get(liveRef);
      const viewerSnap = await transaction.get(viewerRef);

      if (!viewerSnap.exists()) return true;

      transaction.delete(viewerRef);

      if (liveSnap.exists()) {
        transaction.update(liveRef, {
          viewerCount: Math.max(
            0,
            (liveSnap.data().viewerCount || 0) - 1
          )
        });
      }

      return true;
    });

  } catch (error) {
    console.error("Leave Live Error:", error);
    return false;
  }
}


// ================================================
// PART 22 - 05
// ADD LIVE COMMENT
// ================================================

async function addJanconnectLiveComment(
  liveId,
  commentText
) {
  try {
    if (!auth.currentUser) {
      throw new Error("पहले Login करें।");
    }

    if (!liveId || !commentText?.trim()) return false;

    const commentRef = doc(
      collection(db, "liveStreams", liveId, "comments")
    );

    const liveRef = doc(db, "liveStreams", liveId);

    await runTransaction(db, async transaction => {
      const liveSnap = await transaction.get(liveRef);

      if (!liveSnap.exists() ||
          liveSnap.data().status !== "live") {
        throw new Error("Live Stream उपलब्ध नहीं है।");
      }

      transaction.set(commentRef, {
        uid: auth.currentUser.uid,
        text: commentText.trim(),
        createdAt: serverTimestamp()
      });

      transaction.update(liveRef, {
        commentsCount:
          (liveSnap.data().commentsCount || 0) + 1
      });
    });

    return {
      success: true,
      commentId: commentRef.id
    };

  } catch (error) {
    console.error("Live Comment Error:", error);
    return false;
  }
}


// ================================================
// PART 22 - 06
// LOAD LIVE COMMENTS
// ================================================

async function loadJanconnectLiveComments(
  liveId,
  maxComments = 50
) {
  try {
    if (!liveId) return [];

    const commentsQuery = query(
      collection(db, "liveStreams", liveId, "comments"),
      orderBy("createdAt", "desc"),
      limit(maxComments)
    );

    const snapshot = await getDocs(commentsQuery);

    return snapshot.docs.map(commentDoc => ({
      id: commentDoc.id,
      ...commentDoc.data()
    }));

  } catch (error) {
    console.error("Load Live Comments Error:", error);
    return [];
  }
}


// ================================================
// PART 22 - 07
// LIKE LIVE STREAM
// ================================================

async function likeJanconnectLive(liveId) {
  try {
    if (!auth.currentUser) {
      throw new Error("पहले Login करें।");
    }

    if (!liveId) return false;

    const uid = auth.currentUser.uid;

    const liveRef = doc(db, "liveStreams", liveId);

    const likeRef = doc(
      db,
      "liveStreams",
      liveId,
      "likes",
      uid
    );

    return await runTransaction(db, async transaction => {
      const liveSnap = await transaction.get(liveRef);
      const likeSnap = await transaction.get(likeRef);

      if (!liveSnap.exists() ||
          liveSnap.data().status !== "live") {
        return false;
      }

      if (likeSnap.exists()) return false;

      transaction.set(likeRef, {
        uid: uid,
        createdAt: serverTimestamp()
      });

      transaction.update(liveRef, {
        likesCount: (liveSnap.data().likesCount || 0) + 1
      });

      return true;
    });

  } catch (error) {
    console.error("Live Like Error:", error);
    return false;
  }
}


// ================================================
// PART 22 - 08
// SEND LIVE NOTIFICATION
// ================================================

async function sendJanconnectLiveNotification(targetUid, liveId) {
  try {
    if (!targetUid || !liveId) return false;

    return await createJanconnectNotification(
      targetUid,
      "live",
      "आपका पसंदीदा Creator अभी Live है!",
      liveId
    );

  } catch (error) {
    console.error("Live Notification Error:", error);
    return false;
  }
}


// ================================================
// PART 22 - 09
// END LIVE STREAM
// ================================================

async function endJanconnectLive(liveId) {
  try {
    if (!auth.currentUser) {
      throw new Error("पहले Login करें।");
    }

    if (!liveId) return false;

    const liveRef = doc(db, "liveStreams", liveId);

    return await runTransaction(db, async transaction => {
      const liveSnap = await transaction.get(liveRef);

      if (!liveSnap.exists()) return false;

      if (liveSnap.data().hostUid !== auth.currentUser.uid) {
        throw new Error("आप इस Live के Owner नहीं हैं।");
      }

      if (liveSnap.data().status !== "live") return false;

      transaction.update(liveRef, {
        status: "ended",
        endedAt: serverTimestamp()
      });

      return true;
    });

  } catch (error) {
    console.error("End Live Error:", error);
    return false;
  }
}


// ================================================
// PART 22 - 10
// LIVE DASHBOARD
// ================================================

async function loadJanconnectLiveDashboard() {
  try {
    if (!auth.currentUser) {
      throw new Error("पहले Login करें।");
    }

    const liveQuery = query(
      collection(db, "liveStreams"),
      where("hostUid", "==", auth.currentUser.uid),
      orderBy("startedAt", "desc"),
      limit(30)
    );

    const snapshot = await getDocs(liveQuery);

    const lives = snapshot.docs.map(liveDoc => ({
      id: liveDoc.id,
      ...liveDoc.data()
    }));

    const activeLives = lives.filter(
      live => live.status === "live"
    );

    return {
      lives: lives,
      activeLives: activeLives,
      totalLives: lives.length,
      activeCount: activeLives.length
    };

  } catch (error) {
    console.error("Live Dashboard Error:", error);
    return null;
  }
}


// ================================================
// PART 22 - COMPLETE
// JANCONNECT LIVE STREAMING BACKEND HELPERS
// ================================================

// ==================================================
// JANCONNECT - PART 23
// GROUPS & COMMUNITY SYSTEM
// ==================================================


// ==================================================
// 01. CREATE GROUP
// ==================================================

async function createJanconnectGroup(groupData) {
  try {
    if (!auth.currentUser) {
      throw new Error("कृपया पहले Login करें।");
    }

    if (!groupData?.name?.trim()) {
      throw new Error("Group का नाम जरूरी है।");
    }

    const uid = auth.currentUser.uid;
    const groupRef = doc(collection(db, "groups"));

    const memberRef = doc(
      db, "groups", groupRef.id, "members", uid
    );

    const group = {
      name: groupData.name.trim(),
      description: groupData.description?.trim() || "",
      photoUrl: groupData.photoUrl || "",
      privacy: groupData.privacy === "private"
        ? "private"
        : "public",
      ownerUid: uid,
      adminUids: [uid],
      memberCount: 1,
      postCount: 0,
      status: "active",
      createdAt: serverTimestamp()
    };

    await runTransaction(db, async transaction => {
      transaction.set(groupRef, group);

      transaction.set(memberRef, {
        uid,
        role: "owner",
        joinedAt: serverTimestamp()
      });
    });

    return {
      success: true,
      groupId: groupRef.id
    };

  } catch (error) {
    console.error("Create Group Error:", error);
    return { success: false, message: error.message };
  }
}


// ==================================================
// 02. LOAD GROUP DETAILS
// ==================================================

async function loadJanconnectGroupDetails(groupId) {
  try {
    if (!groupId) return null;

    const groupSnap = await getDoc(
      doc(db, "groups", groupId)
    );

    if (!groupSnap.exists()) return null;

    return {
      id: groupSnap.id,
      ...groupSnap.data()
    };

  } catch (error) {
    console.error("Group Details Error:", error);
    return null;
  }
}


// UPDATE GROUP DETAILS

async function updateJanconnectGroup(groupId, updates) {
  try {
    if (!auth.currentUser || !groupId) return false;

    const groupRef = doc(db, "groups", groupId);
    const groupSnap = await getDoc(groupRef);

    if (!groupSnap.exists()) return false;

    const group = groupSnap.data();

    if (!group.adminUids?.includes(auth.currentUser.uid)) {
      throw new Error("केवल Group Admin बदलाव कर सकता है।");
    }

    const allowed = {};

    if (typeof updates.name === "string" && updates.name.trim()) {
      allowed.name = updates.name.trim();
    }

    if (typeof updates.description === "string") {
      allowed.description = updates.description.trim();
    }

    if (typeof updates.photoUrl === "string") {
      allowed.photoUrl = updates.photoUrl;
    }

    if (["public", "private"].includes(updates.privacy)) {
      allowed.privacy = updates.privacy;
    }

    if (Object.keys(allowed).length === 0) return false;

    await updateDoc(groupRef, allowed);

    return true;

  } catch (error) {
    console.error("Update Group Error:", error);
    return false;
  }
}


// ==================================================
// 03. LOAD PUBLIC GROUPS
// ==================================================

async function loadJanconnectPublicGroups(maxGroups = 30) {
  try {
    const groupsQuery = query(
      collection(db, "groups"),
      where("privacy", "==", "public"),
      where("status", "==", "active"),
      orderBy("createdAt", "desc"),
      limit(maxGroups)
    );

    const snapshot = await getDocs(groupsQuery);

    return snapshot.docs.map(groupDoc => ({
      id: groupDoc.id,
      ...groupDoc.data()
    }));

  } catch (error) {
    console.error("Public Groups Error:", error);
    return [];
  }
}


// ==================================================
// 04. JOIN GROUP
// ==================================================

async function joinJanconnectGroup(groupId) {
  try {
    if (!auth.currentUser) {
      throw new Error("पहले Login करें।");
    }

    if (!groupId) return false;

    const uid = auth.currentUser.uid;

    const groupRef = doc(db, "groups", groupId);

    const memberRef = doc(
      db, "groups", groupId, "members", uid
    );

    const requestRef = doc(
      db, "groups", groupId, "joinRequests", uid
    );

    return await runTransaction(db, async transaction => {
      const groupSnap = await transaction.get(groupRef);
      const memberSnap = await transaction.get(memberRef);

      if (!groupSnap.exists()) {
        throw new Error("Group नहीं मिला।");
      }

      const group = groupSnap.data();

      if (group.status !== "active") {
        throw new Error("यह Group सक्रिय नहीं है।");
      }

      if (memberSnap.exists()) return "already_member";

      if (group.privacy === "private") {
        const requestSnap = await transaction.get(requestRef);

        if (!requestSnap.exists()) {
          transaction.set(requestRef, {
            uid,
            status: "pending",
            requestedAt: serverTimestamp()
          });
        }

        return "request_sent";
      }

      transaction.set(memberRef, {
        uid,
        role: "member",
        joinedAt: serverTimestamp()
      });

      transaction.update(groupRef, {
        memberCount: (group.memberCount || 0) + 1
      });

      return "joined";
    });

  } catch (error) {
    console.error("Join Group Error:", error);
    return false;
  }
}


// APPROVE PRIVATE GROUP JOIN REQUEST

async function approveJanconnectGroupRequest(groupId, userUid) {
  try {
    if (!auth.currentUser || !groupId || !userUid) {
      return false;
    }

    const groupRef = doc(db, "groups", groupId);

    const memberRef = doc(
      db, "groups", groupId, "members", userUid
    );

    const requestRef = doc(
      db, "groups", groupId, "joinRequests", userUid
    );

    return await runTransaction(db, async transaction => {
      const groupSnap = await transaction.get(groupRef);
      const requestSnap = await transaction.get(requestRef);
      const memberSnap = await transaction.get(memberRef);

      if (!groupSnap.exists() || !requestSnap.exists()) {
        return false;
      }

      const group = groupSnap.data();

      if (!group.adminUids?.includes(auth.currentUser.uid)) {
        throw new Error("केवल Admin Request स्वीकार कर सकता है।");
      }

      if (memberSnap.exists()) {
        transaction.delete(requestRef);
        return true;
      }

      transaction.set(memberRef, {
        uid: userUid,
        role: "member",
        joinedAt: serverTimestamp()
      });

      transaction.update(groupRef, {
        memberCount: (group.memberCount || 0) + 1
      });

      transaction.delete(requestRef);

      return true;
    });

  } catch (error) {
    console.error("Approve Group Request Error:", error);
    return false;
  }
}


// ==================================================
// 05. LEAVE GROUP
// ==================================================

async function leaveJanconnectGroup(groupId) {
  try {
    if (!auth.currentUser || !groupId) return false;

    const uid = auth.currentUser.uid;

    const groupRef = doc(db, "groups", groupId);

    const memberRef = doc(
      db, "groups", groupId, "members", uid
    );

    return await runTransaction(db, async transaction => {
      const groupSnap = await transaction.get(groupRef);
      const memberSnap = await transaction.get(memberRef);

      if (!groupSnap.exists() || !memberSnap.exists()) {
        return false;
      }

      const group = groupSnap.data();

      if (group.ownerUid === uid) {
        throw new Error(
          "Group Owner पहले किसी दूसरे Admin को Owner बनाए।"
        );
      }

      transaction.delete(memberRef);

      transaction.update(groupRef, {
        memberCount: Math.max(0, (group.memberCount || 0) - 1),
        adminUids: (group.adminUids || []).filter(
          adminUid => adminUid !== uid
        )
      });

      return true;
    });

  } catch (error) {
    console.error("Leave Group Error:", error);
    return false;
  }
}


// ==================================================
// 06. LOAD GROUP MEMBERS
// ==================================================

async function loadJanconnectGroupMembers(
  groupId,
  maxMembers = 100
) {
  try {
    if (!groupId) return [];

    const membersQuery = query(
      collection(db, "groups", groupId, "members"),
      orderBy("joinedAt", "desc"),
      limit(maxMembers)
    );

    const snapshot = await getDocs(membersQuery);

    return snapshot.docs.map(memberDoc => ({
      id: memberDoc.id,
      ...memberDoc.data()
    }));

  } catch (error) {
    console.error("Group Members Error:", error);
    return [];
  }
}


// REMOVE GROUP MEMBER

async function removeJanconnectGroupMember(groupId, userUid) {
  try {
    if (!auth.currentUser || !groupId || !userUid) {
      return false;
    }

    const groupRef = doc(db, "groups", groupId);

    const memberRef = doc(
      db, "groups", groupId, "members", userUid
    );

    return await runTransaction(db, async transaction => {
      const groupSnap = await transaction.get(groupRef);
      const memberSnap = await transaction.get(memberRef);

      if (!groupSnap.exists() || !memberSnap.exists()) {
        return false;
      }

      const group = groupSnap.data();
      const currentUid = auth.currentUser.uid;

      if (!group.adminUids?.includes(currentUid)) {
        throw new Error("केवल Admin सदस्य हटा सकता है।");
      }

      if (userUid === group.ownerUid) {
        throw new Error("Group Owner को नहीं हटाया जा सकता।");
      }

      const targetMember = memberSnap.data();

      if (
        targetMember.role === "admin" &&
        currentUid !== group.ownerUid
      ) {
        throw new Error("दूसरे Admin को केवल Owner हटा सकता है।");
      }

      transaction.delete(memberRef);

      transaction.update(groupRef, {
        memberCount: Math.max(0, (group.memberCount || 0) - 1),
        adminUids: (group.adminUids || []).filter(
          adminUid => adminUid !== userUid
        )
      });

      return true;
    });

  } catch (error) {
    console.error("Remove Group Member Error:", error);
    return false;
  }
}


// ==================================================
// 07. GROUP ADMIN CONTROL
// ==================================================

async function makeJanconnectGroupAdmin(groupId, userUid) {
  try {
    if (!auth.currentUser || !groupId || !userUid) {
      return false;
    }

    const groupRef = doc(db, "groups", groupId);

    const memberRef = doc(
      db, "groups", groupId, "members", userUid
    );

    return await runTransaction(db, async transaction => {
      const groupSnap = await transaction.get(groupRef);
      const memberSnap = await transaction.get(memberRef);

      if (!groupSnap.exists() || !memberSnap.exists()) {
        return false;
      }

      const group = groupSnap.data();

      if (group.ownerUid !== auth.currentUser.uid) {
        throw new Error("केवल Group Owner Admin बना सकता है।");
      }

      const adminUids = group.adminUids || [];

      if (adminUids.includes(userUid)) return true;

      transaction.update(groupRef, {
        adminUids: [...adminUids, userUid]
      });

      transaction.update(memberRef, {
        role: "admin"
      });

      return true;
    });

  } catch (error) {
    console.error("Make Group Admin Error:", error);
    return false;
  }
}


// ==================================================
// 08. CREATE GROUP POST
// ==================================================

async function createJanconnectGroupPost(groupId, postText) {
  try {
    if (!auth.currentUser) {
      throw new Error("पहले Login करें।");
    }

    if (!groupId || !postText?.trim()) {
      throw new Error("Post लिखना जरूरी है।");
    }

    const uid = auth.currentUser.uid;

    const groupRef = doc(db, "groups", groupId);

    const memberRef = doc(
      db, "groups", groupId, "members", uid
    );

    const postRef = doc(
      collection(db, "groups", groupId, "posts")
    );

    await runTransaction(db, async transaction => {
      const groupSnap = await transaction.get(groupRef);
      const memberSnap = await transaction.get(memberRef);

      if (!groupSnap.exists() || !memberSnap.exists()) {
        throw new Error("केवल Group Members Post कर सकते हैं।");
      }

      if (groupSnap.data().status !== "active") {
        throw new Error("यह Group सक्रिय नहीं है।");
      }

      transaction.set(postRef, {
        uid,
        text: postText.trim(),
        likesCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp()
      });

      transaction.update(groupRef, {
        postCount: (groupSnap.data().postCount || 0) + 1
      });
    });

    return {
      success: true,
      postId: postRef.id
    };

  } catch (error) {
    console.error("Group Post Error:", error);
    return { success: false, message: error.message };
  }
}


// ==================================================
// 09. LOAD GROUP FEED
// ==================================================

async function loadJanconnectGroupFeed(
  groupId,
  maxPosts = 30
) {
  try {
    if (!auth.currentUser || !groupId) return [];

    const groupRef = doc(db, "groups", groupId);

    const memberRef = doc(
      db, "groups", groupId, "members",
      auth.currentUser.uid
    );

    const [groupSnap, memberSnap] = await Promise.all([
      getDoc(groupRef),
      getDoc(memberRef)
    ]);

    if (!groupSnap.exists()) return [];

    const group = groupSnap.data();

    if (
      group.privacy === "private" &&
      !memberSnap.exists() &&
      !group.adminUids?.includes(auth.currentUser.uid)
    ) {
      throw new Error("यह Private Group है।");
    }

    const postsQuery = query(
      collection(db, "groups", groupId, "posts"),
      orderBy("createdAt", "desc"),
      limit(maxPosts)
    );

    const snapshot = await getDocs(postsQuery);

    return snapshot.docs.map(postDoc => ({
      id: postDoc.id,
      ...postDoc.data()
    }));

  } catch (error) {
    console.error("Group Feed Error:", error);
    return [];
  }
}


// ==================================================
// 10. GROUP POST LIKE
// ==================================================

async function likeJanconnectGroupPost(groupId, postId) {
  try {
    if (!auth.currentUser) {
      throw new Error("पहले Login करें।");
    }

    if (!groupId || !postId) return false;

    const uid = auth.currentUser.uid;

    const memberRef = doc(
      db, "groups", groupId, "members", uid
    );

    const postRef = doc(
      db, "groups", groupId, "posts", postId
    );

    const likeRef = doc(
      db, "groups", groupId, "posts",
      postId, "likes", uid
    );

    return await runTransaction(db, async transaction => {
      const memberSnap = await transaction.get(memberRef);
      const postSnap = await transaction.get(postRef);
      const likeSnap = await transaction.get(likeRef);

      if (!memberSnap.exists() || !postSnap.exists()) {
        return false;
      }

      if (likeSnap.exists()) return false;

      transaction.set(likeRef, {
        uid,
        createdAt: serverTimestamp()
      });

      transaction.update(postRef, {
        likesCount: (postSnap.data().likesCount || 0) + 1
      });

      return true;
    });

  } catch (error) {
    console.error("Group Post Like Error:", error);
    return false;
  }
}


// ==================================================
// 11. GROUP POST COMMENT
// ==================================================

async function addJanconnectGroupPostComment(
  groupId,
  postId,
  commentText
) {
  try {
    if (!auth.currentUser) {
      throw new Error("पहले Login करें।");
    }

    if (!groupId || !postId || !commentText?.trim()) {
      return false;
    }

    const uid = auth.currentUser.uid;

    const memberRef = doc(
      db, "groups", groupId, "members", uid
    );

    const postRef = doc(
      db, "groups", groupId, "posts", postId
    );

    const commentRef = doc(
      collection(
        db,
        "groups",
        groupId,
        "posts",
        postId,
        "comments"
      )
    );

    await runTransaction(db, async transaction => {
      const memberSnap = await transaction.get(memberRef);
      const postSnap = await transaction.get(postRef);

      if (!memberSnap.exists() || !postSnap.exists()) {
        throw new Error("Group Member या Post नहीं मिला।");
      }

      transaction.set(commentRef, {
        uid,
        text: commentText.trim(),
        createdAt: serverTimestamp()
      });

      transaction.update(postRef, {
        commentsCount: (postSnap.data().commentsCount || 0) + 1
      });
    });

    return {
      success: true,
      commentId: commentRef.id
    };

  } catch (error) {
    console.error("Group Comment Error:", error);
    return false;
  }
}


// LOAD GROUP POST COMMENTS

async function loadJanconnectGroupPostComments(
  groupId,
  postId,
  maxComments = 50
) {
  try {
    if (!groupId || !postId) return [];

    const commentsQuery = query(
      collection(
        db,
        "groups",
        groupId,
        "posts",
        postId,
        "comments"
      ),
      orderBy("createdAt", "desc"),
      limit(maxComments)
    );

    const snapshot = await getDocs(commentsQuery);

    return snapshot.docs.map(commentDoc => ({
      id: commentDoc.id,
      ...commentDoc.data()
    }));

  } catch (error) {
    console.error("Group Comments Error:", error);
    return [];
  }
}


// ==================================================
// 12. GROUP DASHBOARD
// ==================================================

async function loadJanconnectGroupDashboard() {
  try {
    if (!auth.currentUser) {
      throw new Error("पहले Login करें।");
    }

    const uid = auth.currentUser.uid;

    const membershipsQuery = query(
      collectionGroup(db, "members"),
      where("uid", "==", uid),
      limit(100)
    );

    const snapshot = await getDocs(membershipsQuery);

    const groups = await Promise.all(
      snapshot.docs.map(async memberDoc => {
        const groupRef = memberDoc.ref.parent.parent;

        if (!groupRef) return null;

        const groupSnap = await getDoc(groupRef);

        if (!groupSnap.exists()) return null;

        return {
          id: groupSnap.id,
          role: memberDoc.data().role || "member",
          ...groupSnap.data()
        };
      })
    );

    const validGroups = groups.filter(Boolean);

    return {
      groups: validGroups,
      totalGroups: validGroups.length,
      adminGroups: validGroups.filter(group =>
        ["owner", "admin"].includes(group.role)
      ),
      memberGroups: validGroups.filter(
        group => group.role === "member"
      )
    };

  } catch (error) {
    console.error("Group Dashboard Error:", error);
    return null;
  }
}


// ==================================================
// LOAD MY GROUPS
// ==================================================

async function loadJanconnectMyGroups(maxGroups = 50) {
  try {
    const dashboard = await loadJanconnectGroupDashboard();

    if (!dashboard) return [];

    return dashboard.groups.slice(0, maxGroups);

  } catch (error) {
    console.error("My Groups Error:", error);
    return [];
  }
}


// ==================================================
// JANCONNECT PART 23 COMPLETE
// GROUPS & COMMUNITY SYSTEM
// ==================================================

// ======================================================
// PART 24 - JANCONNECT ADMIN & MODERATION SYSTEM
// ======================================================

// 1. CHECK ADMIN PERMISSION
async function isJanconnectAdmin() {
  const user = auth.currentUser;
  if (!user) return false;

  const userSnap = await getDoc(doc(db, "users", user.uid));
  if (!userSnap.exists()) return false;

  const data = userSnap.data();
  return data.role === "admin" || data.isAdmin === true;
}

// 2. REQUIRE ADMIN
async function requireJanconnectAdmin() {
  const allowed = await isJanconnectAdmin();

  if (!allowed) {
    throw new Error("आपको Admin permission नहीं है।");
  }

  return true;
}

// 3. ADMIN ACTIVITY LOG
async function addJanconnectAdminLog(action, targetUid = "", details = "") {
  await requireJanconnectAdmin();

  const user = auth.currentUser;

  return await addDoc(collection(db, "adminLogs"), {
    adminUid: user.uid,
    action,
    targetUid,
    details,
    createdAt: serverTimestamp()
  });
}

// 4. SUBMIT USER / POST REPORT
async function submitJanconnectModerationReport(
  targetType,
  targetId,
  reason,
  details = ""
) {
  const user = auth.currentUser;

  if (!user) throw new Error("पहले Login करें।");

  if (!["user", "post", "comment", "group", "reel"].includes(targetType)) {
    throw new Error("गलत Report Type।");
  }

  if (!targetId || !reason.trim()) {
    throw new Error("Report की पूरी जानकारी भरें।");
  }

  return await addDoc(collection(db, "moderationReports"), {
    reporterUid: user.uid,
    targetType,
    targetId,
    reason: reason.trim(),
    details: details.trim(),
    status: "pending",
    createdAt: serverTimestamp(),
    reviewedBy: "",
    reviewedAt: null,
    adminNote: ""
  });
}

// 5. LOAD ADMIN REPORTS
async function loadJanconnectAdminReports(
  status = "pending",
  maxReports = 50
) {
  await requireJanconnectAdmin();

  const reportsQuery = query(
    collection(db, "moderationReports"),
    where("status", "==", status),
    orderBy("createdAt", "desc"),
    limit(maxReports)
  );

  const snapshot = await getDocs(reportsQuery);

  return snapshot.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 6. APPROVE / REJECT REPORT
async function resolveJanconnectReport(
  reportId,
  decision,
  adminNote = ""
) {
  await requireJanconnectAdmin();

  if (!["resolved", "rejected"].includes(decision)) {
    throw new Error("गलत Report Decision।");
  }

  const user = auth.currentUser;
  const reportRef = doc(db, "moderationReports", reportId);
  const reportSnap = await getDoc(reportRef);

  if (!reportSnap.exists()) {
    throw new Error("Report नहीं मिली।");
  }

  await updateDoc(reportRef, {
    status: decision,
    reviewedBy: user.uid,
    reviewedAt: serverTimestamp(),
    adminNote: adminNote.trim()
  });

  await addJanconnectAdminLog(
    "report_" + decision,
    reportSnap.data().targetId,
    adminNote
  );

  return true;
}

// 7. WARN A USER
async function warnJanconnectUser(targetUid, reason) {
  await requireJanconnectAdmin();

  const admin = auth.currentUser;

  if (!targetUid || !reason.trim()) {
    throw new Error("यूज़र और Warning का कारण जरूरी है।");
  }

  if (targetUid === admin.uid) {
    throw new Error("आप खुद को Warning नहीं दे सकते।");
  }

  const userRef = doc(db, "users", targetUid);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    throw new Error("यूज़र नहीं मिला।");
  }

  const warningRef = await addDoc(
    collection(db, "users", targetUid, "moderationWarnings"),
    {
      reason: reason.trim(),
      adminUid: admin.uid,
      createdAt: serverTimestamp(),
      status: "active"
    }
  );

  await addJanconnectAdminLog(
    "user_warning",
    targetUid,
    reason
  );

  return warningRef.id;
}

// 8. SUSPEND A USER
async function suspendJanconnectUser(
  targetUid,
  reason,
  days = 7
) {
  await requireJanconnectAdmin();

  const admin = auth.currentUser;

  if (!targetUid || !reason.trim()) {
    throw new Error("यूज़र और कारण जरूरी हैं।");
  }

  if (targetUid === admin.uid) {
    throw new Error("आप अपना अकाउंट Suspend नहीं कर सकते।");
  }

  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw new Error("Suspend अवधि 1 से 365 दिन के बीच रखें।");
  }

  const userRef = doc(db, "users", targetUid);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    throw new Error("यूज़र नहीं मिला।");
  }

  const until = Date.now() + days * 24 * 60 * 60 * 1000;

  await updateDoc(userRef, {
    moderationStatus: "suspended",
    moderationReason: reason.trim(),
    suspendedUntil: until,
    moderatedBy: admin.uid,
    moderatedAt: serverTimestamp()
  });

  await addJanconnectAdminLog(
    "user_suspended",
    targetUid,
    reason + " | Days: " + days
  );

  return true;
}

// 9. PERMANENTLY BAN A USER
async function banJanconnectUser(targetUid, reason) {
  await requireJanconnectAdmin();

  const admin = auth.currentUser;

  if (!targetUid || !reason.trim()) {
    throw new Error("यूज़र और Ban का कारण जरूरी है।");
  }

  if (targetUid === admin.uid) {
    throw new Error("आप खुद को Ban नहीं कर सकते।");
  }

  const userRef = doc(db, "users", targetUid);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    throw new Error("यूज़र नहीं मिला।");
  }

  await updateDoc(userRef, {
    moderationStatus: "banned",
    moderationReason: reason.trim(),
    suspendedUntil: null,
    moderatedBy: admin.uid,
    moderatedAt: serverTimestamp()
  });

  await addJanconnectAdminLog(
    "user_banned",
    targetUid,
    reason
  );

  return true;
}

// 10. RESTORE / UNSUSPEND USER
async function restoreJanconnectUser(targetUid, reason = "") {
  await requireJanconnectAdmin();

  const userRef = doc(db, "users", targetUid);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    throw new Error("यूज़र नहीं मिला।");
  }

  await updateDoc(userRef, {
    moderationStatus: "active",
    moderationReason: "",
    suspendedUntil: null,
    moderatedBy: auth.currentUser.uid,
    moderatedAt: serverTimestamp()
  });

  await addJanconnectAdminLog(
    "user_restored",
    targetUid,
    reason
  );

  return true;
}

// 11. HIDE / REMOVE A POST
async function moderateJanconnectPost(
  postId,
  action,
  reason = ""
) {
  await requireJanconnectAdmin();

  if (!["hidden", "removed", "visible"].includes(action)) {
    throw new Error("गलत Post Action।");
  }

  const postRef = doc(db, "posts", postId);
  const postSnap = await getDoc(postRef);

  if (!postSnap.exists()) {
    throw new Error("Post नहीं मिली।");
  }

  await updateDoc(postRef, {
    moderationStatus: action,
    moderationReason: reason.trim(),
    moderatedBy: auth.currentUser.uid,
    moderatedAt: serverTimestamp()
  });

  await addJanconnectAdminLog(
    "post_" + action,
    postSnap.data().uid || "",
    "Post ID: " + postId + " | " + reason
  );

  return true;
}

// 12. LOAD SUSPENDED USERS
async function loadJanconnectSuspendedUsers(maxUsers = 50) {
  await requireJanconnectAdmin();

  const usersQuery = query(
    collection(db, "users"),
    where("moderationStatus", "==", "suspended"),
    limit(maxUsers)
  );

  const snapshot = await getDocs(usersQuery);

  return snapshot.docs.map(item => ({
    uid: item.id,
    ...item.data()
  }));
}

// 13. LOAD BANNED USERS
async function loadJanconnectBannedUsers(maxUsers = 50) {
  await requireJanconnectAdmin();

  const usersQuery = query(
    collection(db, "users"),
    where("moderationStatus", "==", "banned"),
    limit(maxUsers)
  );

  const snapshot = await getDocs(usersQuery);

  return snapshot.docs.map(item => ({
    uid: item.id,
    ...item.data()
  }));
}

// 14. LOAD ADMIN ACTIVITY LOGS
async function loadJanconnectAdminLogs(maxLogs = 50) {
  await requireJanconnectAdmin();

  const logsQuery = query(
    collection(db, "adminLogs"),
    orderBy("createdAt", "desc"),
    limit(maxLogs)
  );

  const snapshot = await getDocs(logsQuery);

  return snapshot.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 15. ADMIN DASHBOARD SUMMARY
async function loadJanconnectAdminDashboard() {
  await requireJanconnectAdmin();

  const [
    pendingReports,
    suspendedUsers,
    bannedUsers,
    recentLogs
  ] = await Promise.all([
    loadJanconnectAdminReports("pending", 50),
    loadJanconnectSuspendedUsers(50),
    loadJanconnectBannedUsers(50),
    loadJanconnectAdminLogs(20)
  ]);

  return {
    pendingReports,
    suspendedUsers,
    bannedUsers,
    recentLogs,
    pendingReportsCount: pendingReports.length,
    suspendedUsersCount: suspendedUsers.length,
    bannedUsersCount: bannedUsers.length
  };
}

// 16. CHECK USER MODERATION STATUS
async function getJanconnectModerationStatus(uid) {
  const userSnap = await getDoc(doc(db, "users", uid));

  if (!userSnap.exists()) {
    return { status: "not_found" };
  }

  const data = userSnap.data();
  const status = data.moderationStatus || "active";

  if (
    status === "suspended" &&
    data.suspendedUntil &&
    data.suspendedUntil <= Date.now()
  ) {
    return { status: "active" };
  }

  return {
    status,
    reason: data.moderationReason || "",
    suspendedUntil: data.suspendedUntil || null
  };
}

// ======================================================
// PART 25 - JANCONNECT BUSINESS, CREATOR & MONETIZATION
// ======================================================

// COMMON LOGIN CHECK
function requireJanconnectLogin() {
  const user = auth.currentUser;
  if (!user) throw new Error("पहले JANCONNECT में Login करें।");
  return user;
}

// 1. CREATE / UPDATE CREATOR PROFILE
async function saveJanconnectCreatorProfile(creatorData) {
  const user = requireJanconnectLogin();

  const data = {
    uid: user.uid,
    creatorName: String(creatorData.creatorName || "").trim(),
    bio: String(creatorData.bio || "").trim(),
    category: String(creatorData.category || "").trim(),
    profileImage: String(creatorData.profileImage || "").trim(),
    website: String(creatorData.website || "").trim(),
    updatedAt: serverTimestamp()
  };

  if (!data.creatorName) {
    throw new Error("Creator का नाम जरूरी है।");
  }

  const profileRef = doc(db, "creatorProfiles", user.uid);
  const existing = await getDoc(profileRef);

  if (existing.exists()) {
    await updateDoc(profileRef, data);
  } else {
    await setDoc(profileRef, {
      ...data,
      status: "pending",
      createdAt: serverTimestamp()
    });
  }

  return true;
}

// 2. LOAD CREATOR PROFILE
async function loadJanconnectCreatorProfile(uid = "") {
  const user = requireJanconnectLogin();
  const targetUid = uid || user.uid;

  const snap = await getDoc(
    doc(db, "creatorProfiles", targetUid)
  );

  if (!snap.exists()) return null;

  return {
    uid: snap.id,
    ...snap.data()
  };
}

// 3. CREATE BUSINESS PROFILE
async function createJanconnectBusinessProfile(businessData) {
  const user = requireJanconnectLogin();

  const name = String(businessData.name || "").trim();

  if (!name) {
    throw new Error("Business का नाम जरूरी है।");
  }

  const businessRef = await addDoc(
    collection(db, "businessProfiles"),
    {
      ownerUid: user.uid,
      name,
      category: String(businessData.category || "").trim(),
      description: String(businessData.description || "").trim(),
      website: String(businessData.website || "").trim(),
      contactEmail: String(businessData.contactEmail || "").trim(),
      city: String(businessData.city || "").trim(),
      status: "pending",
      verificationStatus: "unverified",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }
  );

  return businessRef.id;
}

// 4. LOAD MY BUSINESSES
async function loadJanconnectMyBusinesses(maxItems = 30) {
  const user = requireJanconnectLogin();

  const q = query(
    collection(db, "businessProfiles"),
    where("ownerUid", "==", user.uid),
    limit(maxItems)
  );

  const snap = await getDocs(q);

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 5. REQUEST BUSINESS VERIFICATION
async function requestJanconnectBusinessVerification(
  businessId,
  documentDescription
) {
  const user = requireJanconnectLogin();

  if (!businessId || !String(documentDescription || "").trim()) {
    throw new Error("Business ID और दस्तावेज़ की जानकारी जरूरी है।");
  }

  const businessRef = doc(db, "businessProfiles", businessId);
  const businessSnap = await getDoc(businessRef);

  if (
    !businessSnap.exists() ||
    businessSnap.data().ownerUid !== user.uid
  ) {
    throw new Error("यह Business आपके अकाउंट से जुड़ा नहीं है।");
  }

  const requestRef = await addDoc(
    collection(db, "businessVerificationRequests"),
    {
      businessId,
      ownerUid: user.uid,
      documentDescription: String(documentDescription).trim(),
      status: "pending",
      createdAt: serverTimestamp()
    }
  );

  return requestRef.id;
}

// 6. CREATE CREATOR SUBSCRIPTION PLAN
async function createJanconnectSubscriptionPlan(planData) {
  const user = requireJanconnectLogin();

  const planName = String(planData.name || "").trim();
  const price = Number(planData.price);

  if (!planName || !Number.isFinite(price) || price < 0) {
    throw new Error("Plan का नाम और सही कीमत भरें।");
  }

  const planRef = await addDoc(
    collection(db, "creatorSubscriptionPlans"),
    {
      creatorUid: user.uid,
      name: planName,
      description: String(planData.description || "").trim(),
      price,
      currency: "INR",
      durationDays: Math.max(
        1,
        Math.min(365, Number(planData.durationDays) || 30)
      ),
      status: "draft",
      createdAt: serverTimestamp()
    }
  );

  return planRef.id;
}

// 7. REQUEST PREMIUM MEMBERSHIP
async function requestJanconnectPremiumMembership(planId) {
  const user = requireJanconnectLogin();

  if (!planId) throw new Error("Plan चुनें।");

  const planSnap = await getDoc(
    doc(db, "creatorSubscriptionPlans", planId)
  );

  if (!planSnap.exists() || planSnap.data().status !== "active") {
    throw new Error("यह Subscription Plan उपलब्ध नहीं है।");
  }

  const plan = planSnap.data();

  if (plan.creatorUid === user.uid) {
    throw new Error("आप अपने ही Plan को Subscribe नहीं कर सकते।");
  }

  const requestRef = await addDoc(
    collection(db, "membershipRequests"),
    {
      subscriberUid: user.uid,
      creatorUid: plan.creatorUid,
      planId,
      amount: plan.price,
      currency: "INR",
      paymentStatus: "not_paid",
      membershipStatus: "pending_payment",
      createdAt: serverTimestamp()
    }
  );

  return requestRef.id;
}

// 8. CREATE PAID CONTENT
async function createJanconnectPaidContent(contentData) {
  const user = requireJanconnectLogin();

  const title = String(contentData.title || "").trim();
  const price = Number(contentData.price);

  if (!title || !Number.isFinite(price) || price < 0) {
    throw new Error("Content का नाम और सही कीमत जरूरी है।");
  }

  const contentRef = await addDoc(
    collection(db, "paidContent"),
    {
      creatorUid: user.uid,
      title,
      description: String(contentData.description || "").trim(),
      contentUrl: String(contentData.contentUrl || "").trim(),
      thumbnailUrl: String(contentData.thumbnailUrl || "").trim(),
      price,
      currency: "INR",
      status: "draft",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }
  );

  return contentRef.id;
}

// 9. REQUEST PAID CONTENT ACCESS
async function requestJanconnectPaidContentAccess(contentId) {
  const user = requireJanconnectLogin();

  const contentSnap = await getDoc(
    doc(db, "paidContent", contentId)
  );

  if (!contentSnap.exists() || contentSnap.data().status !== "active") {
    throw new Error("यह Paid Content उपलब्ध नहीं है।");
  }

  const content = contentSnap.data();

  if (content.creatorUid === user.uid) {
    throw new Error("यह आपका अपना Content है।");
  }

  const requestRef = await addDoc(
    collection(db, "paidContentAccessRequests"),
    {
      contentId,
      creatorUid: content.creatorUid,
      buyerUid: user.uid,
      amount: content.price,
      currency: "INR",
      paymentStatus: "not_paid",
      status: "pending_payment",
      createdAt: serverTimestamp()
    }
  );

  return requestRef.id;
}

// 10. SEND BRAND COLLABORATION REQUEST
async function sendJanconnectBrandCollaboration(
  creatorUid,
  collaborationData
) {
  const user = requireJanconnectLogin();

  if (!creatorUid || creatorUid === user.uid) {
    throw new Error("सही Creator चुनें।");
  }

  const brandName = String(
    collaborationData.brandName || ""
  ).trim();

  if (!brandName) {
    throw new Error("Brand का नाम जरूरी है।");
  }

  const requestRef = await addDoc(
    collection(db, "brandCollaborationRequests"),
    {
      brandUid: user.uid,
      creatorUid,
      brandName,
      campaign: String(collaborationData.campaign || "").trim(),
      message: String(collaborationData.message || "").trim(),
      proposedBudget: Math.max(
        0,
        Number(collaborationData.proposedBudget) || 0
      ),
      currency: "INR",
      status: "pending",
      createdAt: serverTimestamp()
    }
  );

  return requestRef.id;
}

// 11. CREATE SPONSORED POST REQUEST
async function createJanconnectSponsoredPost(sponsorData) {
  const user = requireJanconnectLogin();

  const postId = String(sponsorData.postId || "").trim();
  const budget = Number(sponsorData.budget);

  if (!postId || !Number.isFinite(budget) || budget <= 0) {
    throw new Error("Post ID और सही Budget जरूरी है।");
  }

  const postSnap = await getDoc(doc(db, "posts", postId));

  if (
    !postSnap.exists() ||
    postSnap.data().uid !== user.uid
  ) {
    throw new Error("आप केवल अपनी Post को Sponsor कर सकते हैं।");
  }

  const requestRef = await addDoc(
    collection(db, "sponsoredPostRequests"),
    {
      ownerUid: user.uid,
      postId,
      budget,
      currency: "INR",
      targetCity: String(sponsorData.targetCity || "").trim(),
      targetAudience: String(sponsorData.targetAudience || "").trim(),
      status: "pending_review",
      createdAt: serverTimestamp()
    }
  );

  return requestRef.id;
}

// 12. CREATE ADVERTISEMENT REQUEST
async function createJanconnectAdvertisement(adData) {
  const user = requireJanconnectLogin();

  const title = String(adData.title || "").trim();
  const budget = Number(adData.budget);

  if (!title || !Number.isFinite(budget) || budget <= 0) {
    throw new Error("Ad का नाम और सही Budget जरूरी है।");
  }

  const adRef = await addDoc(
    collection(db, "advertisementRequests"),
    {
      advertiserUid: user.uid,
      title,
      description: String(adData.description || "").trim(),
      imageUrl: String(adData.imageUrl || "").trim(),
      destinationUrl: String(adData.destinationUrl || "").trim(),
      budget,
      currency: "INR",
      status: "pending_review",
      createdAt: serverTimestamp()
    }
  );

  return adRef.id;
}

// 13. LOAD CREATOR EARNINGS RECORDS
async function loadJanconnectCreatorEarnings(maxItems = 50) {
  const user = requireJanconnectLogin();

  const q = query(
    collection(db, "creatorEarnings"),
    where("creatorUid", "==", user.uid),
    orderBy("createdAt", "desc"),
    limit(maxItems)
  );

  const snap = await getDocs(q);

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 14. REQUEST WITHDRAWAL
async function requestJanconnectWithdrawal(withdrawalData) {
  const user = requireJanconnectLogin();

  const amount = Number(withdrawalData.amount);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Withdrawal की सही राशि भरें।");
  }

  const requestRef = await addDoc(
    collection(db, "withdrawalRequests"),
    {
      creatorUid: user.uid,
      amount,
      currency: "INR",
      paymentMethod: String(
        withdrawalData.paymentMethod || ""
      ).trim(),
      accountDetailsProvided: Boolean(
        withdrawalData.accountDetailsProvided
      ),
      status: "pending_review",
      createdAt: serverTimestamp()
    }
  );

  return requestRef.id;
}

// 15. CREATE / USE REFERRAL CODE
async function createJanconnectReferralCode() {
  const user = requireJanconnectLogin();

  const referralRef = doc(db, "referralCodes", user.uid);
  const existing = await getDoc(referralRef);

  if (existing.exists()) {
    return existing.data().code;
  }

  const code = (
    "JAN" + user.uid.replace(/[^a-zA-Z0-9]/g, "").slice(0, 10)
  ).toUpperCase();

  await setDoc(referralRef, {
    ownerUid: user.uid,
    code,
    createdAt: serverTimestamp()
  });

  return code;
}

// 16. APPLY REFERRAL CODE
async function applyJanconnectReferralCode(codeInput) {
  const user = requireJanconnectLogin();
  const code = String(codeInput || "").trim().toUpperCase();

  if (!code) throw new Error("Referral Code डालें।");

  const q = query(
    collection(db, "referralCodes"),
    where("code", "==", code),
    limit(1)
  );

  const snap = await getDocs(q);

  if (snap.empty) throw new Error("Referral Code नहीं मिला।");

  const referral = snap.docs[0].data();

  if (referral.ownerUid === user.uid) {
    throw new Error("आप अपना Referral Code इस्तेमाल नहीं कर सकते।");
  }

  const recordRef = doc(db, "referralUses", user.uid);
  const existing = await getDoc(recordRef);

  if (existing.exists()) {
    throw new Error("आप पहले ही Referral Code इस्तेमाल कर चुके हैं।");
  }

  await setDoc(recordRef, {
    referredUid: user.uid,
    referrerUid: referral.ownerUid,
    referralCode: code,
    rewardStatus: "pending_verification",
    createdAt: serverTimestamp()
  });

  return true;
}

// 17. LOAD CREATOR MONETIZATION DASHBOARD
async function loadJanconnectMonetizationDashboard() {
  const user = requireJanconnectLogin();

  const [
    plansSnap,
    contentSnap,
    earnings,
    collaborationsSnap,
    withdrawalsSnap
  ] = await Promise.all([
    getDocs(query(
      collection(db, "creatorSubscriptionPlans"),
      where("creatorUid", "==", user.uid),
      limit(50)
    )),
    getDocs(query(
      collection(db, "paidContent"),
      where("creatorUid", "==", user.uid),
      limit(50)
    )),
    loadJanconnectCreatorEarnings(50),
    getDocs(query(
      collection(db, "brandCollaborationRequests"),
      where("creatorUid", "==", user.uid),
      limit(50)
    )),
    getDocs(query(
      collection(db, "withdrawalRequests"),
      where("creatorUid", "==", user.uid),
      limit(50)
    ))
  ]);

  const totalEarnings = earnings.reduce((total, item) => {
    const amount = Number(item.amount);
    return total + (
      item.status === "confirmed" && Number.isFinite(amount)
        ? amount
        : 0
    );
  }, 0);

  return {
    plans: plansSnap.docs.map(item => ({
      id: item.id,
      ...item.data()
    })),
    paidContent: contentSnap.docs.map(item => ({
      id: item.id,
      ...item.data()
    })),
    earnings,
    collaborations: collaborationsSnap.docs.map(item => ({
      id: item.id,
      ...item.data()
    })),
    withdrawals: withdrawalsSnap.docs.map(item => ({
      id: item.id,
      ...item.data()
    })),
    confirmedEarnings: totalEarnings
  };
}

// 18. LOAD REFERRAL DASHBOARD
async function loadJanconnectReferralDashboard() {
  const user = requireJanconnectLogin();

  const codeSnap = await getDoc(
    doc(db, "referralCodes", user.uid)
  );

  const usesQuery = query(
    collection(db, "referralUses"),
    where("referrerUid", "==", user.uid),
    limit(100)
  );

  const usesSnap = await getDocs(usesQuery);

  return {
    referralCode: codeSnap.exists()
      ? codeSnap.data().code
      : null,
    referrals: usesSnap.docs.map(item => ({
      id: item.id,
      ...item.data()
    })),
    referralCount: usesSnap.size
  };
}

// ======================================================
// PART 26 - JANCONNECT SECURITY, PERSONALIZATION & ENGAGEMENT
// ======================================================

// 1. USER DATA PROTECTION - LOAD OWN PRIVATE DATA
async function loadJanconnectPrivateUserData() {
  const user = requireJanconnectLogin();
  const snap = await getDoc(doc(db, "users", user.uid));

  if (!snap.exists()) return null;

  return { uid: user.uid, ...snap.data() };
}

// 2. ADMIN PERMISSION STATUS
async function checkJanconnectAdminPermission() {
  const user = requireJanconnectLogin();
  const snap = await getDoc(doc(db, "users", user.uid));

  if (!snap.exists()) return false;

  return snap.data().role === "admin" ||
    snap.data().isAdmin === true;
}

// 3. LOGIN AND ACCOUNT SECURITY STATUS
async function getJanconnectAccountSecurityStatus() {
  const user = requireJanconnectLogin();
  const snap = await getDoc(doc(db, "users", user.uid));

  if (!snap.exists()) throw new Error("यूज़र नहीं मिला।");

  const data = snap.data();

  return {
    emailVerified: user.emailVerified,
    email: user.email,
    accountStatus: data.moderationStatus || "active",
    createdAt: user.metadata.creationTime || null,
    lastSignIn: user.metadata.lastSignInTime || null
  };
}

// 4. POST OWNERSHIP CHECK
async function canJanconnectUserEditPost(postId) {
  const user = requireJanconnectLogin();
  const snap = await getDoc(doc(db, "posts", postId));

  return snap.exists() && snap.data().uid === user.uid;
}

// 5. CHAT PRIVACY CHECK
async function canJanconnectAccessChat(chatId) {
  const user = requireJanconnectLogin();
  const snap = await getDoc(doc(db, "chats", chatId));

  return snap.exists() &&
    Array.isArray(snap.data().members) &&
    snap.data().members.includes(user.uid);
}

// 6. GROUP PRIVACY CHECK
async function canJanconnectAccessGroup(groupId) {
  const user = requireJanconnectLogin();
  const snap = await getDoc(doc(db, "groups", groupId));

  if (!snap.exists()) return false;

  const group = snap.data();

  if (group.privacy === "public") return true;

  const memberSnap = await getDoc(
    doc(db, "groups", groupId, "members", user.uid)
  );

  return memberSnap.exists();
}

// 7. MODERATION STATUS CHECK
async function checkJanconnectUserModeration() {
  const user = requireJanconnectLogin();

  return await getJanconnectModerationStatus(user.uid);
}

// 8. MEDIA UPLOAD URL VALIDATION
function validateJanconnectMediaUrl(url) {
  try {
    const parsed = new URL(url);

    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "ghtwavuotzivqyoskmcd.supabase.co"
    );
  } catch {
    return false;
  }
}

// 9. SPAM CHECK
async function checkJanconnectSpam(textValue) {
  const user = requireJanconnectLogin();
  const text = String(textValue || "").trim();

  if (!text) return { allowed: false, reason: "खाली Content।" };

  if (text.length > 5000) {
    return { allowed: false, reason: "Content बहुत लंबा है।" };
  }

  const recentQuery = query(
    collection(db, "users", user.uid, "activity"),
    orderBy("createdAt", "desc"),
    limit(10)
  );

  const recent = await getDocs(recentQuery);

  const sameText = recent.docs.filter(item =>
    item.data().content === text
  );

  if (sameText.length >= 3) {
    return { allowed: false, reason: "बार-बार एक जैसा Content न डालें।" };
  }

  return { allowed: true };
}

// 10. SAVE USER INTERESTS
async function saveJanconnectUserInterests(interests = []) {
  const user = requireJanconnectLogin();

  const cleanInterests = [...new Set(
    interests.map(item => String(item).trim().toLowerCase())
      .filter(Boolean)
  )].slice(0, 30);

  await setDoc(
    doc(db, "users", user.uid, "settings", "interests"),
    {
      interests: cleanInterests,
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );

  return true;
}

// 11. LOAD USER INTERESTS
async function loadJanconnectUserInterests() {
  const user = requireJanconnectLogin();

  const snap = await getDoc(
    doc(db, "users", user.uid, "settings", "interests")
  );

  return snap.exists() ? snap.data().interests || [] : [];
}

// 12. SMART POST RECOMMENDATIONS
async function loadJanconnectSmartRecommendations(maxPosts = 20) {
  const user = requireJanconnectLogin();
  const interests = await loadJanconnectUserInterests();

  const q = query(
    collection(db, "posts"),
    orderBy("createdAt", "desc"),
    limit(100)
  );

  const snap = await getDocs(q);

  const posts = snap.docs
    .map(item => ({ id: item.id, ...item.data() }))
    .filter(post => post.uid !== user.uid)
    .map(post => {
      const hashtags = (post.hashtags || []).map(tag =>
        String(tag).toLowerCase()
      );

      const caption = String(post.caption || "").toLowerCase();

      const score = interests.reduce((total, interest) => {
        return total +
          (hashtags.includes(interest) ? 3 : 0) +
          (caption.includes(interest) ? 1 : 0);
      }, 0);

      return { ...post, recommendationScore: score };
    })
    .sort((a, b) =>
      b.recommendationScore - a.recommendationScore
    );

  return posts.slice(0, maxPosts);
}

// 13. PERSONALIZED NEWS FEED
async function loadJanconnectPersonalizedFeed(maxPosts = 30) {
  const user = requireJanconnectLogin();

  const [recommendations, hiddenSnap] = await Promise.all([
    loadJanconnectSmartRecommendations(100),
    getDocs(collection(db, "users", user.uid, "hiddenPosts"))
  ]);

  const hiddenIds = new Set(hiddenSnap.docs.map(item => item.id));

  return recommendations
    .filter(post => !hiddenIds.has(post.id))
    .slice(0, maxPosts);
}

// 14. TRENDING TOPICS
async function loadJanconnectTrendingTopics(maxTopics = 20) {
  const snap = await getDocs(query(
    collection(db, "posts"),
    orderBy("createdAt", "desc"),
    limit(100)
  ));

  const counts = {};

  snap.docs.forEach(item => {
    (item.data().hashtags || []).forEach(tag => {
      const cleanTag = String(tag).replace(/^#/, "").toLowerCase();

      if (cleanTag) {
        counts[cleanTag] = (counts[cleanTag] || 0) + 1;
      }
    });
  });

  return Object.entries(counts)
    .map(([hashtag, count]) => ({ hashtag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, maxTopics);
}

// 15. HASHTAG DISCOVERY
async function discoverJanconnectHashtag(hashtag, maxPosts = 30) {
  const cleanTag = String(hashtag || "")
    .replace(/^#/, "")
    .trim()
    .toLowerCase();

  if (!cleanTag) throw new Error("Hashtag डालें।");

  const q = query(
    collection(db, "posts"),
    where("hashtags", "array-contains", cleanTag),
    limit(maxPosts)
  );

  const snap = await getDocs(q);

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 16. USER ACTIVITY TRACKING
async function trackJanconnectUserActivity(action, content = "") {
  const user = requireJanconnectLogin();

  return await addDoc(
    collection(db, "users", user.uid, "activity"),
    {
      action: String(action).slice(0, 80),
      content: String(content).slice(0, 500),
      createdAt: serverTimestamp()
    }
  );
}

// 17. DAILY LOGIN REWARD
async function claimJanconnectDailyLoginReward() {
  const user = requireJanconnectLogin();

  const today = new Date().toISOString().slice(0, 10);
  const rewardRef = doc(
    db, "users", user.uid, "dailyRewards", today
  );

  const pointsRef = doc(db, "users", user.uid);

  return await runTransaction(db, async transaction => {
    const rewardSnap = await transaction.get(rewardRef);
    const userSnap = await transaction.get(pointsRef);

    if (rewardSnap.exists()) {
      throw new Error("आज का Reward पहले ही मिल चुका है।");
    }

    const oldPoints = userSnap.exists()
      ? Number(userSnap.data().points || 0)
      : 0;

    transaction.set(rewardRef, {
      points: 10,
      date: today,
      createdAt: serverTimestamp()
    });

    transaction.set(pointsRef, {
      points: oldPoints + 10
    }, { merge: true });

    return { pointsAwarded: 10, totalPoints: oldPoints + 10 };
  });
}

// 18. POINTS BALANCE
async function loadJanconnectPointsBalance() {
  const user = requireJanconnectLogin();
  const snap = await getDoc(doc(db, "users", user.uid));

  return snap.exists()
    ? Number(snap.data().points || 0)
    : 0;
}

// 19. USER BADGES AND ACHIEVEMENTS
async function loadJanconnectUserBadges(uid = "") {
  const user = requireJanconnectLogin();
  const targetUid = uid || user.uid;

  const snap = await getDoc(doc(db, "users", targetUid));

  if (!snap.exists()) return [];

  const points = Number(snap.data().points || 0);
  const badges = [];

  if (points >= 10) badges.push("Newcomer");
  if (points >= 100) badges.push("Active Member");
  if (points >= 500) badges.push("Super Contributor");
  if (points >= 1000) badges.push("JANCONNECT Star");

  return badges;
}

// 20. LEADERBOARD
async function loadJanconnectLeaderboard(maxUsers = 50) {
  const q = query(
    collection(db, "users"),
    orderBy("points", "desc"),
    limit(maxUsers)
  );

  const snap = await getDocs(q);

  return snap.docs.map((item, index) => ({
    rank: index + 1,
    uid: item.id,
    name: item.data().name || "JANCONNECT User",
    points: Number(item.data().points || 0)
  }));
}

// 21. DAILY CHALLENGES
async function loadJanconnectDailyChallenges() {
  return [
    {
      id: "daily_post",
      title: "आज एक Post करें",
      points: 20
    },
    {
      id: "daily_comment",
      title: "तीन Posts पर Comment करें",
      points: 10
    },
    {
      id: "daily_like",
      title: "पाँच Posts को Like करें",
      points: 5
    },
    {
      id: "daily_follow",
      title: "एक नया Creator Follow करें",
      points: 10
    }
  ];
}

// 22. CLAIM DAILY CHALLENGE
async function claimJanconnectChallenge(challengeId) {
  const user = requireJanconnectLogin();

  const challenges = await loadJanconnectDailyChallenges();
  const challenge = challenges.find(item => item.id === challengeId);

  if (!challenge) throw new Error("Challenge नहीं मिला।");

  const today = new Date().toISOString().slice(0, 10);
  const claimRef = doc(
    db, "users", user.uid, "challengeClaims",
    today + "_" + challengeId
  );

  const userRef = doc(db, "users", user.uid);

  return await runTransaction(db, async transaction => {
    const claimSnap = await transaction.get(claimRef);
    const userSnap = await transaction.get(userRef);

    if (claimSnap.exists()) {
      throw new Error("यह Challenge पहले Claim किया जा चुका है।");
    }

    const oldPoints = userSnap.exists()
      ? Number(userSnap.data().points || 0)
      : 0;

    transaction.set(claimRef, {
      challengeId,
      points: challenge.points,
      createdAt: serverTimestamp()
    });

    transaction.set(userRef, {
      points: oldPoints + challenge.points
    }, { merge: true });

    return {
      pointsAwarded: challenge.points,
      totalPoints: oldPoints + challenge.points
    };
  });
}

// 23. PROFILE ACTIVITY TIMELINE
async function loadJanconnectProfileTimeline(uid = "", maxItems = 30) {
  const user = requireJanconnectLogin();
  const targetUid = uid || user.uid;

  const q = query(
    collection(db, "users", targetUid, "activity"),
    orderBy("createdAt", "desc"),
    limit(maxItems)
  );

  const snap = await getDocs(q);

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 24. CREATE BOOKMARK COLLECTION
async function createJanconnectBookmarkCollection(name) {
  const user = requireJanconnectLogin();
  const cleanName = String(name || "").trim();

  if (!cleanName) throw new Error("Collection का नाम डालें।");

  const ref = await addDoc(
    collection(db, "users", user.uid, "bookmarkCollections"),
    {
      name: cleanName,
      createdAt: serverTimestamp()
    }
  );

  return ref.id;
}

// 25. ADD POST TO BOOKMARK COLLECTION
async function addJanconnectPostToCollection(collectionId, postId) {
  const user = requireJanconnectLogin();

  const collectionSnap = await getDoc(
    doc(db, "users", user.uid, "bookmarkCollections", collectionId)
  );

  if (!collectionSnap.exists()) {
    throw new Error("Bookmark Collection नहीं मिली।");
  }

  const postSnap = await getDoc(doc(db, "posts", postId));

  if (!postSnap.exists()) throw new Error("Post नहीं मिली।");

  await setDoc(
    doc(
      db, "users", user.uid, "bookmarkCollections",
      collectionId, "posts", postId
    ),
    {
      postId,
      addedAt: serverTimestamp()
    }
  );

  return true;
}

// 26. LOAD BOOKMARK COLLECTIONS
async function loadJanconnectBookmarkCollections() {
  const user = requireJanconnectLogin();

  const snap = await getDocs(
    collection(db, "users", user.uid, "bookmarkCollections")
  );

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 27. CREATE POST POLL
async function createJanconnectPoll(question, options = []) {
  const user = requireJanconnectLogin();

  const cleanQuestion = String(question || "").trim();
  const cleanOptions = options
    .map(item => String(item).trim())
    .filter(Boolean);

  if (!cleanQuestion || cleanOptions.length < 2 || cleanOptions.length > 6) {
    throw new Error("सवाल और 2 से 6 विकल्प जरूरी हैं।");
  }

  const ref = await addDoc(collection(db, "polls"), {
    ownerUid: user.uid,
    question: cleanQuestion,
    options: cleanOptions,
    votesCount: 0,
    status: "active",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 28. VOTE IN POLL
async function voteJanconnectPoll(pollId, optionIndex) {
  const user = requireJanconnectLogin();

  const pollRef = doc(db, "polls", pollId);
  const voteRef = doc(db, "polls", pollId, "votes", user.uid);

  return await runTransaction(db, async transaction => {
    const pollSnap = await transaction.get(pollRef);
    const voteSnap = await transaction.get(voteRef);

    if (!pollSnap.exists()) throw new Error("Poll नहीं मिला।");

    const poll = pollSnap.data();

    if (poll.status !== "active") {
      throw new Error("यह Poll बंद हो चुका है।");
    }

    if (
      !Number.isInteger(optionIndex) ||
      optionIndex < 0 ||
      optionIndex >= poll.options.length
    ) {
      throw new Error("गलत विकल्प चुना गया।");
    }

    if (voteSnap.exists()) {
      throw new Error("आप पहले ही Vote कर चुके हैं।");
    }

    transaction.set(voteRef, {
      uid: user.uid,
      optionIndex,
      createdAt: serverTimestamp()
    });

    transaction.update(pollRef, {
      votesCount: Number(poll.votesCount || 0) + 1
    });

    return true;
  });
}

// 29. LOAD POLL RESULTS
async function loadJanconnectPollResults(pollId) {
  const pollSnap = await getDoc(doc(db, "polls", pollId));

  if (!pollSnap.exists()) throw new Error("Poll नहीं मिला।");

  const poll = pollSnap.data();

  const votesSnap = await getDocs(
    collection(db, "polls", pollId, "votes")
  );

  const results = poll.options.map((option, index) => {
    const count = votesSnap.docs.filter(
      vote => vote.data().optionIndex === index
    ).length;

    return {
      option,
      count,
      percentage: votesSnap.size
        ? Math.round(count / votesSnap.size * 100)
        : 0
    };
  });

  return {
    question: poll.question,
    totalVotes: votesSnap.size,
    results
  };
}

// 30. SUBMIT USER FEEDBACK
async function submitJanconnectFeedback(
  category,
  message,
  rating = 0
) {
  const user = requireJanconnectLogin();

  const cleanMessage = String(message || "").trim();

  if (!cleanMessage) throw new Error("Feedback लिखें।");

  return await addDoc(collection(db, "userFeedback"), {
    uid: user.uid,
    category: String(category || "general"),
    message: cleanMessage.slice(0, 3000),
    rating: Math.max(0, Math.min(5, Number(rating) || 0)),
    status: "pending",
    createdAt: serverTimestamp()
  });
}

// 31. USER ENGAGEMENT DASHBOARD
async function loadJanconnectEngagementDashboard() {
  const user = requireJanconnectLogin();

  const [
    points,
    badges,
    interests,
    activities,
    challenges,
    collections,
    timeline
  ] = await Promise.all([
    loadJanconnectPointsBalance(),
    loadJanconnectUserBadges(),
    loadJanconnectUserInterests(),
    getDocs(query(
      collection(db, "users", user.uid, "activity"),
      orderBy("createdAt", "desc"),
      limit(30)
    )),
    loadJanconnectDailyChallenges(),
    loadJanconnectBookmarkCollections(),
    loadJanconnectProfileTimeline(user.uid, 10)
  ]);

  return {
    points,
    badges,
    interests,
    activityCount: activities.size,
    challenges,
    collections,
    timeline
  };
}

// 32. LOAD TRENDING POSTS
async function loadJanconnectTrendingPostsV2(maxPosts = 20) {
  const snap = await getDocs(query(
    collection(db, "posts"),
    orderBy("likesCount", "desc"),
    limit(maxPosts)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 33. LOAD USER ACTIVITY COUNT
async function countJanconnectUserActivities(uid = "") {
  const user = requireJanconnectLogin();
  const targetUid = uid || user.uid;

  const snap = await getDocs(
    collection(db, "users", targetUid, "activity")
  );

  return snap.size;
}

// 34. LOAD POLL
async function loadJanconnectPoll(pollId) {
  const snap = await getDoc(doc(db, "polls", pollId));

  if (!snap.exists()) return null;

  return { id: snap.id, ...snap.data() };
}

// 35. LOAD ALL FEEDBACK FOR ADMIN
async function loadJanconnectFeedbackForAdmin(maxItems = 50) {
  await requireJanconnectAdmin();

  const snap = await getDocs(query(
    collection(db, "userFeedback"),
    orderBy("createdAt", "desc"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 36. UPDATE FEEDBACK STATUS FOR ADMIN
async function updateJanconnectFeedbackStatus(feedbackId, status, note = "") {
  await requireJanconnectAdmin();

  if (!["reviewed", "resolved", "rejected"].includes(status)) {
    throw new Error("गलत Feedback Status।");
  }

  await updateDoc(doc(db, "userFeedback", feedbackId), {
    status,
    adminNote: String(note).trim(),
    reviewedBy: auth.currentUser.uid,
    reviewedAt: serverTimestamp()
  });

  return true;
}

// ======================================================
// PART 27 - JANCONNECT ADVANCED PLATFORM FEATURES
// ======================================================

// COMMON TEXT CLEANER
function cleanJanconnectText(value, maxLength = 2000) {
  return String(value || "").trim().slice(0, maxLength);
}

// 1. USER BLUE TICK / VERIFICATION REQUEST
async function requestJanconnectVerification(data) {
  const user = requireJanconnectLogin();

  const reason = cleanJanconnectText(data.reason, 1000);

  if (!reason) throw new Error("Verification का कारण लिखें।");

  const ref = await addDoc(
    collection(db, "verificationRequests"),
    {
      uid: user.uid,
      accountType: data.accountType === "business" ? "business" : "person",
      reason,
      documentDescription: cleanJanconnectText(
        data.documentDescription, 1000
      ),
      status: "pending",
      createdAt: serverTimestamp()
    }
  );

  return ref.id;
}

// 2. CREATOR PROFESSIONAL PORTFOLIO
async function saveJanconnectCreatorPortfolio(data) {
  const user = requireJanconnectLogin();

  await setDoc(
    doc(db, "creatorPortfolios", user.uid),
    {
      uid: user.uid,
      headline: cleanJanconnectText(data.headline, 150),
      about: cleanJanconnectText(data.about, 2000),
      skills: Array.isArray(data.skills)
        ? data.skills.map(x => cleanJanconnectText(x, 50)).filter(Boolean).slice(0, 20)
        : [],
      workLinks: Array.isArray(data.workLinks)
        ? data.workLinks.map(x => cleanJanconnectText(x, 500)).slice(0, 10)
        : [],
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );

  return true;
}

// 3. BUSINESS MARKETPLACE LISTING
async function createJanconnectMarketplaceListing(data) {
  const user = requireJanconnectLogin();

  const title = cleanJanconnectText(data.title, 150);
  const price = Number(data.price);

  if (!title || !Number.isFinite(price) || price < 0) {
    throw new Error("सही Product नाम और कीमत भरें।");
  }

  const ref = await addDoc(collection(db, "marketplaceListings"), {
    ownerUid: user.uid,
    title,
    description: cleanJanconnectText(data.description, 2000),
    category: cleanJanconnectText(data.category, 80),
    price,
    currency: "INR",
    imageUrl: cleanJanconnectText(data.imageUrl, 1000),
    city: cleanJanconnectText(data.city, 100),
    status: "pending_review",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 4. LOCAL BUSINESS DISCOVERY
async function discoverJanconnectLocalBusinesses(city, maxItems = 30) {
  const cleanCity = cleanJanconnectText(city, 100);

  if (!cleanCity) throw new Error("शहर का नाम डालें।");

  const q = query(
    collection(db, "businessProfiles"),
    where("city", "==", cleanCity),
    where("status", "==", "active"),
    limit(maxItems)
  );

  const snap = await getDocs(q);

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 5. CREATE JOB / OPPORTUNITY
async function createJanconnectJob(data) {
  const user = requireJanconnectLogin();

  const title = cleanJanconnectText(data.title, 150);

  if (!title) throw new Error("Job का नाम जरूरी है।");

  const ref = await addDoc(collection(db, "jobOpportunities"), {
    ownerUid: user.uid,
    title,
    company: cleanJanconnectText(data.company, 150),
    description: cleanJanconnectText(data.description, 3000),
    location: cleanJanconnectText(data.location, 150),
    jobType: cleanJanconnectText(data.jobType, 50),
    salary: cleanJanconnectText(data.salary, 100),
    applicationUrl: cleanJanconnectText(data.applicationUrl, 1000),
    status: "pending_review",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 6. APPLY FOR JOB
async function applyJanconnectJob(jobId, applicationMessage = "") {
  const user = requireJanconnectLogin();

  const jobSnap = await getDoc(doc(db, "jobOpportunities", jobId));

  if (!jobSnap.exists() || jobSnap.data().status !== "active") {
    throw new Error("यह Job उपलब्ध नहीं है।");
  }

  const applicationRef = doc(
    db, "jobOpportunities", jobId, "applications", user.uid
  );

  const existing = await getDoc(applicationRef);

  if (existing.exists()) {
    throw new Error("आप पहले ही Apply कर चुके हैं।");
  }

  await setDoc(applicationRef, {
    applicantUid: user.uid,
    message: cleanJanconnectText(applicationMessage, 2000),
    status: "submitted",
    createdAt: serverTimestamp()
  });

  return true;
}

// 7. CREATE COMMUNITY EVENT
async function createJanconnectEvent(data) {
  const user = requireJanconnectLogin();

  const title = cleanJanconnectText(data.title, 150);
  const eventDate = Number(data.eventDate);

  if (!title || !Number.isFinite(eventDate) || eventDate <= Date.now()) {
    throw new Error("Event का नाम और भविष्य की तारीख जरूरी है।");
  }

  const ref = await addDoc(collection(db, "communityEvents"), {
    ownerUid: user.uid,
    title,
    description: cleanJanconnectText(data.description, 2000),
    location: cleanJanconnectText(data.location, 200),
    eventDate,
    imageUrl: cleanJanconnectText(data.imageUrl, 1000),
    status: "active",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 8. JOIN COMMUNITY EVENT
async function joinJanconnectEvent(eventId) {
  const user = requireJanconnectLogin();

  const eventSnap = await getDoc(doc(db, "communityEvents", eventId));

  if (!eventSnap.exists() || eventSnap.data().status !== "active") {
    throw new Error("Event उपलब्ध नहीं है।");
  }

  await setDoc(
    doc(db, "communityEvents", eventId, "attendees", user.uid),
    {
      uid: user.uid,
      joinedAt: serverTimestamp()
    }
  );

  return true;
}

// 9. CREATE FUNDRAISING CAMPAIGN
async function createJanconnectFundraisingCampaign(data) {
  const user = requireJanconnectLogin();

  const title = cleanJanconnectText(data.title, 150);
  const goal = Number(data.goalAmount);

  if (!title || !Number.isFinite(goal) || goal <= 0) {
    throw new Error("Campaign और सही लक्ष्य राशि जरूरी है।");
  }

  const ref = await addDoc(collection(db, "fundraisingCampaigns"), {
    ownerUid: user.uid,
    title,
    description: cleanJanconnectText(data.description, 3000),
    goalAmount: goal,
    raisedAmount: 0,
    currency: "INR",
    status: "pending_review",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 10. RECORD DONATION PLEDGE
async function createJanconnectDonationPledge(campaignId, amount) {
  const user = requireJanconnectLogin();
  const value = Number(amount);

  if (!Number.isFinite(value) || value <= 0) {
    throw new Error("सही Donation राशि डालें।");
  }

  const campaignSnap = await getDoc(
    doc(db, "fundraisingCampaigns", campaignId)
  );

  if (
    !campaignSnap.exists() ||
    campaignSnap.data().status !== "active"
  ) {
    throw new Error("Campaign उपलब्ध नहीं है।");
  }

  const ref = await addDoc(collection(db, "donationPledges"), {
    campaignId,
    donorUid: user.uid,
    amount: value,
    currency: "INR",
    paymentStatus: "not_paid",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 11. CREATE ONLINE COURSE
async function createJanconnectCourse(data) {
  const user = requireJanconnectLogin();

  const title = cleanJanconnectText(data.title, 150);
  const price = Number(data.price || 0);

  if (!title || !Number.isFinite(price) || price < 0) {
    throw new Error("Course का नाम और सही कीमत भरें।");
  }

  const ref = await addDoc(collection(db, "learningCourses"), {
    instructorUid: user.uid,
    title,
    description: cleanJanconnectText(data.description, 3000),
    category: cleanJanconnectText(data.category, 100),
    price,
    currency: "INR",
    lessons: [],
    status: "draft",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 12. ENROLL IN COURSE
async function enrollJanconnectCourse(courseId) {
  const user = requireJanconnectLogin();

  const courseSnap = await getDoc(doc(db, "learningCourses", courseId));

  if (!courseSnap.exists() || courseSnap.data().status !== "active") {
    throw new Error("Course उपलब्ध नहीं है।");
  }

  const enrollmentRef = doc(
    db, "learningCourses", courseId, "students", user.uid
  );

  const existing = await getDoc(enrollmentRef);

  if (existing.exists()) {
    throw new Error("आप पहले से Enrolled हैं।");
  }

  await setDoc(enrollmentRef, {
    studentUid: user.uid,
    paymentStatus: Number(courseSnap.data().price || 0) > 0
      ? "not_paid"
      : "free",
    enrolledAt: serverTimestamp()
  });

  return true;
}

// 13. LOAD CREATOR LIVE ANALYTICS
async function loadJanconnectCreatorAnalytics() {
  const user = requireJanconnectLogin();

  const [postsSnap, reelsSnap, storiesSnap] = await Promise.all([
    getDocs(query(
      collection(db, "posts"),
      where("uid", "==", user.uid),
      limit(100)
    )),
    getDocs(query(
      collection(db, "reels"),
      where("uid", "==", user.uid),
      limit(100)
    )),
    getDocs(query(
      collection(db, "stories"),
      where("uid", "==", user.uid),
      limit(100)
    ))
  ]);

  const sum = (snapshot, field) => snapshot.docs.reduce(
    (total, item) => total + Number(item.data()[field] || 0),
    0
  );

  return {
    posts: postsSnap.size,
    reels: reelsSnap.size,
    stories: storiesSnap.size,
    postLikes: sum(postsSnap, "likesCount"),
    postComments: sum(postsSnap, "commentsCount"),
    reelViews: sum(reelsSnap, "viewsCount"),
    reelLikes: sum(reelsSnap, "likesCount")
  };
}

// 14. CREATE STORY
async function createJanconnectStory(data) {
  const user = requireJanconnectLogin();

  const mediaUrl = cleanJanconnectText(data.mediaUrl, 1000);

  if (!mediaUrl || !mediaUrl.startsWith("https://")) {
    throw new Error("सही HTTPS Story Media URL जरूरी है।");
  }

  const ref = await addDoc(collection(db, "stories"), {
    uid: user.uid,
    mediaUrl,
    mediaType: data.mediaType === "video" ? "video" : "image",
    caption: cleanJanconnectText(data.caption, 500),
    createdAt: serverTimestamp(),
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    status: "active"
  });

  return ref.id;
}

// 15. LOAD ACTIVE STORIES
async function loadJanconnectActiveStories(maxItems = 50) {
  const snap = await getDocs(query(
    collection(db, "stories"),
    where("status", "==", "active"),
    orderBy("createdAt", "desc"),
    limit(maxItems)
  ));

  const now = Date.now();

  return snap.docs
    .map(item => ({ id: item.id, ...item.data() }))
    .filter(story => Number(story.expiresAt || 0) > now);
}

// 16. CREATE DISAPPEARING MESSAGE
async function sendJanconnectDisappearingMessage(
  chatId,
  messageText,
  expiryHours = 24
) {
  const user = requireJanconnectLogin();

  if (!await canJanconnectAccessChat(chatId)) {
    throw new Error("Chat Access नहीं है।");
  }

  const text = cleanJanconnectText(messageText, 3000);
  const hours = Math.max(1, Math.min(168, Number(expiryHours) || 24));

  if (!text) throw new Error("Message लिखें।");

  const ref = await addDoc(
    collection(db, "chats", chatId, "messages"),
    {
      senderId: user.uid,
      text,
      messageType: "disappearing",
      expiresAt: Date.now() + hours * 60 * 60 * 1000,
      createdAt: serverTimestamp(),
      isRead: false
    }
  );

  return ref.id;
}

// 17. CREATE VOICE NOTE RECORD
async function sendJanconnectVoiceNote(chatId, audioUrl, durationSeconds) {
  const user = requireJanconnectLogin();

  if (!await canJanconnectAccessChat(chatId)) {
    throw new Error("Chat Access नहीं है।");
  }

  const duration = Number(durationSeconds);

  if (
    !audioUrl ||
    !String(audioUrl).startsWith("https://") ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    duration > 600
  ) {
    throw new Error("Voice Note की जानकारी सही नहीं है।");
  }

  const ref = await addDoc(
    collection(db, "chats", chatId, "messages"),
    {
      senderId: user.uid,
      audioUrl: String(audioUrl),
      durationSeconds: duration,
      messageType: "voice",
      createdAt: serverTimestamp(),
      isRead: false
    }
  );

  return ref.id;
}

// 18. CREATE AUDIO ROOM
async function createJanconnectAudioRoom(data) {
  const user = requireJanconnectLogin();

  const title = cleanJanconnectText(data.title, 150);

  if (!title) throw new Error("Audio Room का नाम डालें।");

  const ref = await addDoc(collection(db, "audioRooms"), {
    hostUid: user.uid,
    title,
    description: cleanJanconnectText(data.description, 1000),
    status: "scheduled",
    provider: "webrtc_integration_required",
    participantCount: 0,
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 19. JOIN AUDIO ROOM
async function joinJanconnectAudioRoom(roomId) {
  const user = requireJanconnectLogin();

  const roomRef = doc(db, "audioRooms", roomId);
  const roomSnap = await getDoc(roomRef);

  if (!roomSnap.exists() || roomSnap.data().status === "ended") {
    throw new Error("Audio Room उपलब्ध नहीं है।");
  }

  await setDoc(
    doc(db, "audioRooms", roomId, "participants", user.uid),
    {
      uid: user.uid,
      joinedAt: serverTimestamp()
    }
  );

  return true;
}

// 20. MENTION USERS IN CONTENT
async function createJanconnectMention(targetUid, contentType, contentId) {
  const user = requireJanconnectLogin();

  if (!targetUid || targetUid === user.uid) {
    throw new Error("सही User चुनें।");
  }

  const allowedTypes = ["post", "comment", "reel"];

  if (!allowedTypes.includes(contentType) || !contentId) {
    throw new Error("Mention की जानकारी गलत है।");
  }

  const ref = await addDoc(
    collection(db, "users", targetUid, "mentions"),
    {
      fromUid: user.uid,
      contentType,
      contentId,
      createdAt: serverTimestamp(),
      isRead: false
    }
  );

  return ref.id;
}

// 21. CREATE LOCATION-BASED POST
async function createJanconnectLocationPost(data) {
  const user = requireJanconnectLogin();

  const latitude = Number(data.latitude);
  const longitude = Number(data.longitude);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 || latitude > 90 ||
    longitude < -180 || longitude > 180
  ) {
    throw new Error("Location Coordinates सही नहीं हैं।");
  }

  const ref = await addDoc(collection(db, "locationPosts"), {
    uid: user.uid,
    caption: cleanJanconnectText(data.caption, 3000),
    latitude,
    longitude,
    locationName: cleanJanconnectText(data.locationName, 200),
    createdAt: serverTimestamp(),
    status: "active"
  });

  return ref.id;
}

// 22. REQUEST CONTENT TRANSLATION
async function requestJanconnectTranslation(textValue, targetLanguage) {
  requireJanconnectLogin();

  const originalText = cleanJanconnectText(textValue, 5000);
  const language = cleanJanconnectText(targetLanguage, 30);

  if (!originalText || !language) {
    throw new Error("Text और Target Language जरूरी हैं।");
  }

  const ref = await addDoc(collection(db, "translationRequests"), {
    originalText,
    targetLanguage: language,
    status: "pending",
    createdAt: serverTimestamp()
  });

  return {
    requestId: ref.id,
    status: "pending",
    message: "Translation API जोड़ने के बाद अनुवाद उपलब्ध होगा।"
  };
}

// 23. SCHEDULE A POST
async function scheduleJanconnectPost(data) {
  const user = requireJanconnectLogin();

  const caption = cleanJanconnectText(data.caption, 5000);
  const scheduledAt = Number(data.scheduledAt);

  if (!Number.isFinite(scheduledAt) || scheduledAt <= Date.now()) {
    throw new Error("Future में Post का समय चुनें।");
  }

  const ref = await addDoc(collection(db, "scheduledPosts"), {
    uid: user.uid,
    caption,
    mediaUrl: cleanJanconnectText(data.mediaUrl, 1000),
    scheduledAt,
    status: "scheduled",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 24. CREATE POST DRAFT
async function saveJanconnectPostDraft(data) {
  const user = requireJanconnectLogin();

  const ref = await addDoc(
    collection(db, "users", user.uid, "postDrafts"),
    {
      caption: cleanJanconnectText(data.caption, 5000),
      mediaUrl: cleanJanconnectText(data.mediaUrl, 1000),
      mediaType: cleanJanconnectText(data.mediaType, 30),
      updatedAt: serverTimestamp()
    }
  );

  return ref.id;
}

// 25. LOAD POST DRAFTS
async function loadJanconnectPostDrafts(maxItems = 30) {
  const user = requireJanconnectLogin();

  const snap = await getDocs(query(
    collection(db, "users", user.uid, "postDrafts"),
    orderBy("updatedAt", "desc"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 26. DELETE POST DRAFT
async function deleteJanconnectPostDraft(draftId) {
  const user = requireJanconnectLogin();

  await deleteDoc(
    doc(db, "users", user.uid, "postDrafts", draftId)
  );

  return true;
}

// 27. ACCOUNT INSIGHTS
async function loadJanconnectAccountInsights() {
  const user = requireJanconnectLogin();

  const [postsSnap, followersSnap, followingSnap, reelsSnap] =
    await Promise.all([
      getDocs(query(
        collection(db, "posts"),
        where("uid", "==", user.uid),
        limit(100)
      )),
      getDocs(collection(db, "users", user.uid, "followers")),
      getDocs(collection(db, "users", user.uid, "following")),
      getDocs(query(
        collection(db, "reels"),
        where("uid", "==", user.uid),
        limit(100)
      ))
    ]);

  const totalLikes = postsSnap.docs.reduce(
    (sum, item) => sum + Number(item.data().likesCount || 0), 0
  );

  const totalComments = postsSnap.docs.reduce(
    (sum, item) => sum + Number(item.data().commentsCount || 0), 0
  );

  return {
    posts: postsSnap.size,
    followers: followersSnap.size,
    following: followingSnap.size,
    reels: reelsSnap.size,
    totalLikes,
    totalComments
  };
}

// 28. ADVANCED USER SEARCH
async function searchJanconnectUsersAdvanced(searchText, maxItems = 30) {
  requireJanconnectLogin();

  const term = cleanJanconnectText(searchText, 80).toLowerCase();

  if (!term) return [];

  const snap = await getDocs(query(
    collection(db, "users"),
    limit(200)
  ));

  return snap.docs
    .map(item => ({ uid: item.id, ...item.data() }))
    .filter(user => {
      const name = String(user.name || "").toLowerCase();
      const username = String(user.username || "").toLowerCase();
      const janconnectId = String(user.janconnectId || "").toLowerCase();

      return name.includes(term) ||
        username.includes(term) ||
        janconnectId.includes(term);
    })
    .slice(0, maxItems);
}

// 29. ADVANCED POST SEARCH
async function searchJanconnectPostsAdvanced(searchText, maxItems = 30) {
  requireJanconnectLogin();

  const term = cleanJanconnectText(searchText, 100).toLowerCase();

  if (!term) return [];

  const snap = await getDocs(query(
    collection(db, "posts"),
    orderBy("createdAt", "desc"),
    limit(100)
  ));

  return snap.docs
    .map(item => ({ id: item.id, ...item.data() }))
    .filter(post => {
      const caption = String(post.caption || "").toLowerCase();
      const hashtags = (post.hashtags || []).join(" ").toLowerCase();

      return caption.includes(term) || hashtags.includes(term);
    })
    .slice(0, maxItems);
}

// 30. LOAD USER MENTIONS
async function loadJanconnectMyMentions(maxItems = 50) {
  const user = requireJanconnectLogin();

  const snap = await getDocs(query(
    collection(db, "users", user.uid, "mentions"),
    orderBy("createdAt", "desc"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 31. LOAD COMMUNITY EVENTS
async function loadJanconnectCommunityEvents(maxItems = 30) {
  const snap = await getDocs(query(
    collection(db, "communityEvents"),
    where("status", "==", "active"),
    orderBy("eventDate", "asc"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 32. LOAD JOB OPPORTUNITIES
async function loadJanconnectJobOpportunities(maxItems = 30) {
  const snap = await getDocs(query(
    collection(db, "jobOpportunities"),
    where("status", "==", "active"),
    orderBy("createdAt", "desc"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 33. LOAD MARKETPLACE LISTINGS
async function loadJanconnectMarketplace(maxItems = 30) {
  const snap = await getDocs(query(
    collection(db, "marketplaceListings"),
    where("status", "==", "active"),
    orderBy("createdAt", "desc"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 34. LOAD LEARNING COURSES
async function loadJanconnectLearningCourses(maxItems = 30) {
  const snap = await getDocs(query(
    collection(db, "learningCourses"),
    where("status", "==", "active"),
    orderBy("createdAt", "desc"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// ======================================================
// PART 28 - JANCONNECT AI, PRIVACY & ACCOUNT SYSTEM
// ======================================================

function cleanJanconnect28(value, max = 2000) {
  return String(value || "").trim().slice(0, max);
}

// 1. AI SMART FEED PREFERENCES
async function saveJanconnectAIFeedPreferences(data) {
  const user = requireJanconnectLogin();

  await setDoc(doc(db, "users", user.uid, "settings", "aiFeed"), {
    interests: Array.isArray(data.interests)
      ? data.interests.map(x => cleanJanconnect28(x, 50)).slice(0, 30)
      : [],
    language: cleanJanconnect28(data.language, 30),
    updatedAt: serverTimestamp()
  }, { merge: true });

  return true;
}

// 2. AI CONTENT RECOMMENDATION REQUEST
async function requestJanconnectAIRecommendations() {
  const user = requireJanconnectLogin();

  const ref = await addDoc(collection(db, "aiRecommendationRequests"), {
    uid: user.uid,
    status: "pending",
    createdAt: serverTimestamp()
  });

  return {
    requestId: ref.id,
    message: "AI recommendation service integration बाकी है।"
  };
}

// 3. AI CHAT ASSISTANT REQUEST
async function sendJanconnectAIChatMessage(message) {
  const user = requireJanconnectLogin();
  const text = cleanJanconnect28(message, 3000);

  if (!text) throw new Error("अपना सवाल लिखें।");

  const ref = await addDoc(collection(db, "aiAssistantRequests"), {
    uid: user.uid,
    message: text,
    status: "pending",
    createdAt: serverTimestamp()
  });

  return {
    requestId: ref.id,
    status: "pending",
    message: "AI Assistant API जोड़ने के बाद जवाब मिलेगा।"
  };
}

// 4. SMART NOTIFICATION PREFERENCES
async function saveJanconnectNotificationPreferences(data) {
  const user = requireJanconnectLogin();

  await setDoc(doc(db, "users", user.uid, "settings", "notifications"), {
    likes: data.likes !== false,
    comments: data.comments !== false,
    messages: data.messages !== false,
    followers: data.followers !== false,
    mentions: data.mentions !== false,
    groups: data.groups !== false,
    marketing: data.marketing === true,
    updatedAt: serverTimestamp()
  }, { merge: true });

  return true;
}

// 5. BLOCK USER
async function blockJanconnectUser(targetUid) {
  const user = requireJanconnectLogin();

  if (!targetUid || targetUid === user.uid) {
    throw new Error("इस User को Block नहीं कर सकते।");
  }

  await setDoc(
    doc(db, "users", user.uid, "blockedUsers", targetUid),
    {
      uid: targetUid,
      createdAt: serverTimestamp()
    }
  );

  return true;
}

// 6. UNBLOCK USER
async function unblockJanconnectUser(targetUid) {
  const user = requireJanconnectLogin();

  await deleteDoc(
    doc(db, "users", user.uid, "blockedUsers", targetUid)
  );

  return true;
}

// 7. LOAD BLOCKED USERS
async function loadJanconnectBlockedUsers(maxItems = 100) {
  const user = requireJanconnectLogin();

  const snap = await getDocs(query(
    collection(db, "users", user.uid, "blockedUsers"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 8. MUTE USER
async function muteJanconnectUser(targetUid, days = 30) {
  const user = requireJanconnectLogin();

  if (!targetUid || targetUid === user.uid) {
    throw new Error("सही User चुनें।");
  }

  const duration = Math.max(1, Math.min(365, Number(days) || 30));

  await setDoc(
    doc(db, "users", user.uid, "mutedUsers", targetUid),
    {
      uid: targetUid,
      expiresAt: Date.now() + duration * 86400000,
      createdAt: serverTimestamp()
    }
  );

  return true;
}

// 9. CLOSE FRIENDS
async function addJanconnectCloseFriend(targetUid) {
  const user = requireJanconnectLogin();

  if (!targetUid || targetUid === user.uid) {
    throw new Error("सही User चुनें।");
  }

  await setDoc(
    doc(db, "users", user.uid, "closeFriends", targetUid),
    {
      uid: targetUid,
      createdAt: serverTimestamp()
    }
  );

  return true;
}

// 10. REMOVE CLOSE FRIEND
async function removeJanconnectCloseFriend(targetUid) {
  const user = requireJanconnectLogin();

  await deleteDoc(
    doc(db, "users", user.uid, "closeFriends", targetUid)
  );

  return true;
}

// 11. PRIVATE ACCOUNT SETTINGS
async function updateJanconnectPrivacySettings(data) {
  const user = requireJanconnectLogin();

  await setDoc(doc(db, "users", user.uid, "settings", "privacy"), {
    isPrivate: data.isPrivate === true,
    allowMessages: data.allowMessages !== false,
    allowComments: data.allowComments !== false,
    showOnlineStatus: data.showOnlineStatus !== false,
    showActivityStatus: data.showActivityStatus !== false,
    allowTagging: data.allowTagging !== false,
    updatedAt: serverTimestamp()
  }, { merge: true });

  return true;
}

// 12. TWO-FACTOR AUTHENTICATION SETUP REQUEST
async function requestJanconnectTwoFactorSetup() {
  const user = requireJanconnectLogin();

  const ref = await addDoc(collection(db, "securityRequests"), {
    uid: user.uid,
    requestType: "two_factor_setup",
    status: "pending",
    createdAt: serverTimestamp()
  });

  return {
    requestId: ref.id,
    message: "वास्तविक 2FA के लिए Firebase MFA integration जरूरी है।"
  };
}

// 13. LOGIN DEVICE RECORD
async function registerJanconnectLoginDevice(deviceName) {
  const user = requireJanconnectLogin();

  const ref = await addDoc(
    collection(db, "users", user.uid, "loginDevices"),
    {
      deviceName: cleanJanconnect28(deviceName || "Unknown Device", 100),
      lastActiveAt: serverTimestamp(),
      createdAt: serverTimestamp()
    }
  );

  return ref.id;
}

// 14. LOAD LOGIN DEVICES
async function loadJanconnectLoginDevices(maxItems = 30) {
  const user = requireJanconnectLogin();

  const snap = await getDocs(query(
    collection(db, "users", user.uid, "loginDevices"),
    orderBy("lastActiveAt", "desc"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 15. REMOVE LOGIN DEVICE RECORD
async function removeJanconnectLoginDevice(deviceId) {
  const user = requireJanconnectLogin();

  await deleteDoc(
    doc(db, "users", user.uid, "loginDevices", deviceId)
  );

  return true;
}

// 16. ACCOUNT RECOVERY REQUEST
async function createJanconnectAccountRecoveryRequest(reason) {
  const user = requireJanconnectLogin();

  const ref = await addDoc(collection(db, "accountRecoveryRequests"), {
    uid: user.uid,
    email: user.email || "",
    reason: cleanJanconnect28(reason, 1000),
    status: "pending",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 17. COPYRIGHT REPORT
async function reportJanconnectCopyrightContent(data) {
  const user = requireJanconnectLogin();

  const contentId = cleanJanconnect28(data.contentId, 150);
  const reason = cleanJanconnect28(data.reason, 1000);

  if (!contentId || !reason) {
    throw new Error("Content ID और Report का कारण जरूरी है।");
  }

  const ref = await addDoc(collection(db, "copyrightReports"), {
    reporterUid: user.uid,
    contentId,
    contentType: cleanJanconnect28(data.contentType, 30),
    reason,
    status: "pending",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 18. COMMUNITY GUIDELINES ACKNOWLEDGEMENT
async function acceptJanconnectCommunityGuidelines(version = "1.0") {
  const user = requireJanconnectLogin();

  await setDoc(
    doc(db, "users", user.uid, "settings", "guidelines"),
    {
      accepted: true,
      version: cleanJanconnect28(version, 20),
      acceptedAt: serverTimestamp()
    },
    { merge: true }
  );

  return true;
}

// 19. TRENDING HASHTAGS
async function loadJanconnectTrendingHashtags(maxItems = 30) {
  const snap = await getDocs(query(
    collection(db, "trendingHashtags"),
    orderBy("postCount", "desc"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 20. CREATE POLL
async function createJanconnectPoll(data) {
  const user = requireJanconnectLogin();

  const question = cleanJanconnect28(data.question, 500);
  const options = Array.isArray(data.options)
    ? data.options.map(x => cleanJanconnect28(x, 100))
      .filter(Boolean).slice(0, 6)
    : [];

  if (!question || options.length < 2) {
    throw new Error("Poll Question और कम से कम 2 Options जरूरी हैं।");
  }

  const ref = await addDoc(collection(db, "polls"), {
    uid: user.uid,
    question,
    options,
    status: "active",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 21. VOTE IN POLL
async function voteJanconnectPoll(pollId, optionIndex) {
  const user = requireJanconnectLogin();

  const pollSnap = await getDoc(doc(db, "polls", pollId));

  if (!pollSnap.exists() || pollSnap.data().status !== "active") {
    throw new Error("Poll उपलब्ध नहीं है।");
  }

  const options = pollSnap.data().options || [];
  const index = Number(optionIndex);

  if (!Number.isInteger(index) || index < 0 || index >= options.length) {
    throw new Error("सही Poll Option चुनें।");
  }

  const voteRef = doc(db, "polls", pollId, "votes", user.uid);
  const existing = await getDoc(voteRef);

  if (existing.exists()) {
    throw new Error("आप पहले ही Vote कर चुके हैं।");
  }

  await setDoc(voteRef, {
    uid: user.uid,
    optionIndex: index,
    createdAt: serverTimestamp()
  });

  return true;
}

// 22. PROFILE THEME CUSTOMIZATION
async function saveJanconnectProfileTheme(data) {
  const user = requireJanconnectLogin();

  const allowedThemes = [
    "default", "blue", "purple", "pink", "orange", "dark"
  ];

  const theme = allowedThemes.includes(data.theme)
    ? data.theme
    : "default";

  await setDoc(
    doc(db, "users", user.uid, "settings", "profileTheme"),
    {
      theme,
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );

  return true;
}

// 23. ACHIEVEMENT BADGE RECORD
async function requestJanconnectAchievementBadge(badgeType) {
  const user = requireJanconnectLogin();

  const ref = await addDoc(collection(db, "badgeRequests"), {
    uid: user.uid,
    badgeType: cleanJanconnect28(badgeType, 50),
    status: "pending",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 24. DIGITAL IDENTITY CARD DATA
async function loadJanconnectDigitalIdentityCard() {
  const user = requireJanconnectLogin();

  const snap = await getDoc(doc(db, "users", user.uid));

  if (!snap.exists()) {
    throw new Error("User Profile नहीं मिला।");
  }

  const data = snap.data();

  return {
    uid: user.uid,
    name: data.name || "",
    username: data.username || "",
    janconnectId: data.janconnectId || "",
    photoURL: data.photoURL || ""
  };
}

// 25. QR PROFILE SHARE DATA
async function getJanconnectProfileShareData() {
  const user = requireJanconnectLogin();

  const snap = await getDoc(doc(db, "users", user.uid));

  if (!snap.exists()) {
    throw new Error("Profile नहीं मिला।");
  }

  const data = snap.data();

  return {
    uid: user.uid,
    username: data.username || "",
    janconnectId: data.janconnectId || "",
    profilePath: "/profile/" + user.uid
  };
}

// 26. SAVE BOOKMARK COLLECTION
async function createJanconnectBookmarkCollection(name) {
  const user = requireJanconnectLogin();
  const title = cleanJanconnect28(name, 100);

  if (!title) throw new Error("Collection का नाम लिखें।");

  const ref = await addDoc(
    collection(db, "users", user.uid, "bookmarkCollections"),
    {
      name: title,
      createdAt: serverTimestamp()
    }
  );

  return ref.id;
}

// 27. ADD ITEM TO BOOKMARK COLLECTION
async function addJanconnectBookmarkToCollection(
  collectionId, contentId, contentType
) {
  const user = requireJanconnectLogin();

  if (!collectionId || !contentId) {
    throw new Error("Collection और Content जरूरी हैं।");
  }

  const allowedTypes = ["post", "reel", "story"];

  if (!allowedTypes.includes(contentType)) {
    throw new Error("Content Type सही नहीं है।");
  }

  const collectionSnap = await getDoc(
    doc(db, "users", user.uid, "bookmarkCollections", collectionId)
  );

  if (!collectionSnap.exists()) {
    throw new Error("Bookmark Collection नहीं मिला।");
  }

  const ref = await addDoc(
    collection(
      db, "users", user.uid,
      "bookmarkCollections", collectionId, "items"
    ),
    {
      contentId,
      contentType,
      createdAt: serverTimestamp()
    }
  );

  return ref.id;
}

// 28. DATA EXPORT REQUEST
async function requestJanconnectDataExport() {
  const user = requireJanconnectLogin();

  const ref = await addDoc(collection(db, "dataExportRequests"), {
    uid: user.uid,
    status: "pending",
    createdAt: serverTimestamp()
  });

  return {
    requestId: ref.id,
    message: "Data Export तैयार करने के लिए server processing जरूरी है।"
  };
}

// 29. ACCOUNT DELETION REQUEST
async function requestJanconnectAccountDeletion(reason = "") {
  const user = requireJanconnectLogin();

  const ref = await addDoc(collection(db, "accountDeletionRequests"), {
    uid: user.uid,
    email: user.email || "",
    reason: cleanJanconnect28(reason, 1000),
    status: "pending",
    createdAt: serverTimestamp()
  });

  return {
    requestId: ref.id,
    message: "Deletion Request जमा हुई है। Account अभी Delete नहीं हुआ है।"
  };
}

// 30. LOAD USER SECURITY SETTINGS
async function loadJanconnectSecuritySettings() {
  const user = requireJanconnectLogin();

  const [privacySnap, notificationSnap, themeSnap] = await Promise.all([
    getDoc(doc(db, "users", user.uid, "settings", "privacy")),
    getDoc(doc(db, "users", user.uid, "settings", "notifications")),
    getDoc(doc(db, "users", user.uid, "settings", "profileTheme"))
  ]);

  return {
    privacy: privacySnap.exists() ? privacySnap.data() : {},
    notifications: notificationSnap.exists()
      ? notificationSnap.data() : {},
    theme: themeSnap.exists() ? themeSnap.data() : {}
  };
}

// 31. ADMIN PLATFORM OVERVIEW REQUEST
async function loadJanconnectPlatformOverview() {
  const user = requireJanconnectLogin();

  const adminSnap = await getDoc(doc(db, "users", user.uid));

  if (
    !adminSnap.exists() ||
    (adminSnap.data().role !== "admin" &&
     adminSnap.data().isAdmin !== true)
  ) {
    throw new Error("Admin Permission जरूरी है।");
  }

  const [usersSnap, postsSnap, reportsSnap] = await Promise.all([
    getDocs(query(collection(db, "users"), limit(500))),
    getDocs(query(collection(db, "posts"), limit(500))),
    getDocs(query(collection(db, "reports"), limit(500)))
  ]);

  return {
    usersLoaded: usersSnap.size,
    postsLoaded: postsSnap.size,
    reportsLoaded: reportsSnap.size,
    note: "ये सीमित रिकॉर्ड की संख्या है, पूरे Platform के कुल आँकड़े नहीं।"
  };
}

// 32. LOAD MY COPYRIGHT REPORTS
async function loadJanconnectMyCopyrightReports(maxItems = 50) {
  const user = requireJanconnectLogin();

  const snap = await getDocs(query(
    collection(db, "copyrightReports"),
    where("reporterUid", "==", user.uid),
    orderBy("createdAt", "desc"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 33. LOAD MY ACCOUNT REQUESTS
async function loadJanconnectMyAccountRequests(maxItems = 50) {
  const user = requireJanconnectLogin();

  const [recoverySnap, exportSnap, deletionSnap] = await Promise.all([
    getDocs(query(
      collection(db, "accountRecoveryRequests"),
      where("uid", "==", user.uid),
      limit(maxItems)
    )),
    getDocs(query(
      collection(db, "dataExportRequests"),
      where("uid", "==", user.uid),
      limit(maxItems)
    )),
    getDocs(query(
      collection(db, "accountDeletionRequests"),
      where("uid", "==", user.uid),
      limit(maxItems)
    ))
  ]);

  return {
    recovery: recoverySnap.docs.map(x => ({ id: x.id, ...x.data() })),
    exports: exportSnap.docs.map(x => ({ id: x.id, ...x.data() })),
    deletions: deletionSnap.docs.map(x => ({ id: x.id, ...x.data() }))
  };
}

// ======================================================
// PART 28 COMPLETED
// ======================================================

// ======================================================
// PART 29 - JANCONNECT GLOBAL SOCIAL NETWORK
// ADVANCED COMMUNICATION SYSTEM
// ======================================================

function cleanJanconnectV29(value, max = 2000) {
  return String(value || "").trim().slice(0, max);
}

// 1. GLOBAL USER DISCOVERY
async function discoverJanconnectUsersV29(searchText, maxItems = 30) {
  requireJanconnectLogin();

  const term = cleanJanconnectV29(searchText, 80).toLowerCase();

  const snap = await getDocs(query(
    collection(db, "users"),
    limit(200)
  ));

  return snap.docs
    .map(item => ({ uid: item.id, ...item.data() }))
    .filter(item => {
      if (!term) return true;

      return String(item.name || "").toLowerCase().includes(term) ||
        String(item.username || "").toLowerCase().includes(term) ||
        String(item.janconnectId || "").toLowerCase().includes(term);
    })
    .slice(0, maxItems)
    .map(item => ({
      uid: item.uid,
      name: item.name || "",
      username: item.username || "",
      photoURL: item.photoURL || "",
      janconnectId: item.janconnectId || ""
    }));
}

// 2. FOLLOW REQUEST
async function sendJanconnectFollowRequestV29(targetUid) {
  const user = requireJanconnectLogin();

  if (!targetUid || targetUid === user.uid) {
    throw new Error("सही User चुनें।");
  }

  const targetSnap = await getDoc(doc(db, "users", targetUid));

  if (!targetSnap.exists()) {
    throw new Error("यह User नहीं मिला।");
  }

  const privateAccount =
    targetSnap.data().isPrivate === true;

  const requestRef = doc(
    db, "users", targetUid,
    "followRequests", user.uid
  );

  if (privateAccount) {
    await setDoc(requestRef, {
      fromUid: user.uid,
      status: "pending",
      createdAt: serverTimestamp()
    });
    return "pending";
  }

  await setDoc(
    doc(db, "users", user.uid, "following", targetUid),
    { uid: targetUid, createdAt: serverTimestamp() }
  );

  await setDoc(
    doc(db, "users", targetUid, "followers", user.uid),
    { uid: user.uid, createdAt: serverTimestamp() }
  );

  return "following";
}

// 3. ACCEPT FOLLOW REQUEST
async function acceptJanconnectFollowRequestV29(requestUid) {
  const user = requireJanconnectLogin();

  const requestRef = doc(
    db, "users", user.uid, "followRequests", requestUid
  );

  const requestSnap = await getDoc(requestRef);

  if (!requestSnap.exists()) {
    throw new Error("Follow Request नहीं मिली।");
  }

  await setDoc(
    doc(db, "users", user.uid, "followers", requestUid),
    { uid: requestUid, createdAt: serverTimestamp() }
  );

  await setDoc(
    doc(db, "users", requestUid, "following", user.uid),
    { uid: user.uid, createdAt: serverTimestamp() }
  );

  await deleteDoc(requestRef);

  return true;
}

// 4. REJECT FOLLOW REQUEST
async function rejectJanconnectFollowRequestV29(requestUid) {
  const user = requireJanconnectLogin();

  await deleteDoc(
    doc(db, "users", user.uid, "followRequests", requestUid)
  );

  return true;
}

// 5. LOAD FOLLOW REQUESTS
async function loadJanconnectFollowRequestsV29(maxItems = 50) {
  const user = requireJanconnectLogin();

  const snap = await getDocs(query(
    collection(db, "users", user.uid, "followRequests"),
    orderBy("createdAt", "desc"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 6. SUGGEST PEOPLE TO FOLLOW
async function suggestJanconnectPeopleV29(maxItems = 20) {
  const user = requireJanconnectLogin();

  const [usersSnap, followingSnap] = await Promise.all([
    getDocs(query(collection(db, "users"), limit(100))),
    getDocs(collection(db, "users", user.uid, "following"))
  ]);

  const followingIds = new Set(
    followingSnap.docs.map(item => item.id)
  );

  return usersSnap.docs
    .filter(item =>
      item.id !== user.uid &&
      !followingIds.has(item.id)
    )
    .slice(0, maxItems)
    .map(item => ({
      uid: item.id,
      name: item.data().name || "",
      username: item.data().username || "",
      photoURL: item.data().photoURL || ""
    }));
}

// 7. SEND FRIEND REQUEST
async function sendJanconnectFriendRequestV29(targetUid) {
  const user = requireJanconnectLogin();

  if (!targetUid || targetUid === user.uid) {
    throw new Error("सही Friend चुनें।");
  }

  const ref = doc(
    db, "users", targetUid, "friendRequests", user.uid
  );

  await setDoc(ref, {
    fromUid: user.uid,
    status: "pending",
    createdAt: serverTimestamp()
  });

  return true;
}

// 8. ACCEPT FRIEND REQUEST
async function acceptJanconnectFriendRequestV29(requestUid) {
  const user = requireJanconnectLogin();

  const requestRef = doc(
    db, "users", user.uid, "friendRequests", requestUid
  );

  const requestSnap = await getDoc(requestRef);

  if (!requestSnap.exists()) {
    throw new Error("Friend Request नहीं मिली।");
  }

  await setDoc(
    doc(db, "users", user.uid, "friends", requestUid),
    { uid: requestUid, createdAt: serverTimestamp() }
  );

  await setDoc(
    doc(db, "users", requestUid, "friends", user.uid),
    { uid: user.uid, createdAt: serverTimestamp() }
  );

  await deleteDoc(requestRef);

  return true;
}

// 9. LOAD MUTUAL FRIENDS
async function loadJanconnectMutualFriendsV29(targetUid) {
  const user = requireJanconnectLogin();

  const [myFriends, theirFriends] = await Promise.all([
    getDocs(collection(db, "users", user.uid, "friends")),
    getDocs(collection(db, "users", targetUid, "friends"))
  ]);

  const theirIds = new Set(theirFriends.docs.map(x => x.id));

  return myFriends.docs
    .filter(item => theirIds.has(item.id))
    .map(item => item.id);
}

// 10. UPDATE ONLINE PRESENCE
async function updateJanconnectPresenceV29(isOnline = true) {
  const user = requireJanconnectLogin();

  await setDoc(
    doc(db, "users", user.uid, "presence", "status"),
    {
      isOnline: isOnline === true,
      lastSeen: serverTimestamp(),
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );

  return true;
}

// 11. LOAD USER PRESENCE
async function loadJanconnectPresenceV29(targetUid) {
  requireJanconnectLogin();

  const snap = await getDoc(
    doc(db, "users", targetUid, "presence", "status")
  );

  if (!snap.exists()) {
    return { isOnline: false, lastSeen: null };
  }

  return snap.data();
}

// 12. TYPING INDICATOR
async function setJanconnectTypingV29(chatId, isTyping) {
  const user = requireJanconnectLogin();

  if (!await canJanconnectAccessChat(chatId)) {
    throw new Error("Chat Access नहीं है।");
  }

  await setDoc(
    doc(db, "chats", chatId, "typing", user.uid),
    {
      uid: user.uid,
      isTyping: isTyping === true,
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );

  return true;
}

// 13. MESSAGE READ RECEIPT
async function markJanconnectMessageReadV29(chatId, messageId) {
  const user = requireJanconnectLogin();

  if (!await canJanconnectAccessChat(chatId)) {
    throw new Error("Chat Access नहीं है।");
  }

  const messageRef = doc(
    db, "chats", chatId, "messages", messageId
  );

  const snap = await getDoc(messageRef);

  if (!snap.exists()) {
    throw new Error("Message नहीं मिला।");
  }

  if (snap.data().senderId === user.uid) {
    return true;
  }

  await setDoc(
    doc(
      db, "chats", chatId,
      "messages", messageId, "readBy", user.uid
    ),
    {
      uid: user.uid,
      readAt: serverTimestamp()
    }
  );

  return true;
}

// 14. MESSAGE REACTION
async function reactJanconnectMessageV29(
  chatId, messageId, emoji
) {
  const user = requireJanconnectLogin();

  if (!await canJanconnectAccessChat(chatId)) {
    throw new Error("Chat Access नहीं है।");
  }

  const allowed = ["👍", "❤️", "😂", "😮", "😢", "🔥"];

  if (!allowed.includes(emoji)) {
    throw new Error("यह Reaction उपलब्ध नहीं है।");
  }

  await setDoc(
    doc(
      db, "chats", chatId,
      "messages", messageId, "reactions", user.uid
    ),
    {
      uid: user.uid,
      emoji,
      createdAt: serverTimestamp()
    }
  );

  return true;
}

// 15. REPLY TO MESSAGE
async function replyJanconnectMessageV29(
  chatId, messageId, replyText
) {
  const user = requireJanconnectLogin();

  if (!await canJanconnectAccessChat(chatId)) {
    throw new Error("Chat Access नहीं है।");
  }

  const original = await getDoc(
    doc(db, "chats", chatId, "messages", messageId)
  );

  if (!original.exists()) {
    throw new Error("Original Message नहीं मिला।");
  }

  const text = cleanJanconnectV29(replyText, 3000);

  if (!text) throw new Error("Reply लिखें।");

  const ref = await addDoc(
    collection(db, "chats", chatId, "messages"),
    {
      senderId: user.uid,
      text,
      messageType: "text",
      replyTo: messageId,
      createdAt: serverTimestamp(),
      isRead: false
    }
  );

  return ref.id;
}

// 16. FORWARD MESSAGE
async function forwardJanconnectMessageV29(
  sourceChatId, messageId, destinationChatId
) {
  const user = requireJanconnectLogin();

  if (
    !await canJanconnectAccessChat(sourceChatId) ||
    !await canJanconnectAccessChat(destinationChatId)
  ) {
    throw new Error("Chat Access नहीं है।");
  }

  const sourceSnap = await getDoc(
    doc(db, "chats", sourceChatId, "messages", messageId)
  );

  if (!sourceSnap.exists()) {
    throw new Error("Message नहीं मिला।");
  }

  const original = sourceSnap.data();

  const ref = await addDoc(
    collection(db, "chats", destinationChatId, "messages"),
    {
      senderId: user.uid,
      text: cleanJanconnectV29(original.text, 3000),
      mediaUrl: cleanJanconnectV29(original.mediaUrl, 1000),
      messageType: original.messageType || "text",
      forwarded: true,
      createdAt: serverTimestamp(),
      isRead: false
    }
  );

  return ref.id;
}

// 17. GROUP MEMBER MANAGEMENT
async function addJanconnectGroupMemberV29(groupId, targetUid) {
  const user = requireJanconnectLogin();

  const groupSnap = await getDoc(doc(db, "groups", groupId));

  if (!groupSnap.exists()) {
    throw new Error("Group नहीं मिला।");
  }

  const memberSnap = await getDoc(
    doc(db, "groups", groupId, "members", user.uid)
  );

  if (!memberSnap.exists()) {
    throw new Error("आप Group Member नहीं हैं।");
  }

  const ref = await setDoc(
    doc(db, "groups", groupId, "members", targetUid),
    {
      uid: targetUid,
      role: "member",
      joinedAt: serverTimestamp()
    }
  );

  return true;
}

// 18. GROUP ROLE UPDATE
async function updateJanconnectGroupRoleV29(
  groupId, targetUid, newRole
) {
  const user = requireJanconnectLogin();

  if (!["admin", "moderator", "member"].includes(newRole)) {
    throw new Error("Group Role सही नहीं है।");
  }

  const myMember = await getDoc(
    doc(db, "groups", groupId, "members", user.uid)
  );

  if (
    !myMember.exists() ||
    myMember.data().role !== "admin"
  ) {
    throw new Error("केवल Group Admin Role बदल सकता है।");
  }

  await updateDoc(
    doc(db, "groups", groupId, "members", targetUid),
    { role: newRole }
  );

  return true;
}

// 19. GROUP INVITATION
async function inviteJanconnectGroupMemberV29(groupId, targetUid) {
  const user = requireJanconnectLogin();

  const memberSnap = await getDoc(
    doc(db, "groups", groupId, "members", user.uid)
  );

  if (!memberSnap.exists()) {
    throw new Error("आप Group Member नहीं हैं।");
  }

  const ref = await addDoc(
    collection(db, "users", targetUid, "groupInvitations"),
    {
      groupId,
      invitedBy: user.uid,
      status: "pending",
      createdAt: serverTimestamp()
    }
  );

  return ref.id;
}

// 20. ACCEPT GROUP INVITATION
async function acceptJanconnectGroupInvitationV29(groupId) {
  const user = requireJanconnectLogin();

  const invitationQuery = query(
    collection(db, "users", user.uid, "groupInvitations"),
    where("groupId", "==", groupId),
    where("status", "==", "pending"),
    limit(1)
  );

  const invitationSnap = await getDocs(invitationQuery);

  if (invitationSnap.empty) {
    throw new Error("Group Invitation नहीं मिली।");
  }

  await setDoc(
    doc(db, "groups", groupId, "members", user.uid),
    {
      uid: user.uid,
      role: "member",
      joinedAt: serverTimestamp()
    }
  );

  await updateDoc(invitationSnap.docs[0].ref, {
    status: "accepted"
  });

  return true;
}

// 21. CREATE COMMUNITY CHANNEL
async function createJanconnectChannelV29(data) {
  const user = requireJanconnectLogin();

  const name = cleanJanconnectV29(data.name, 100);

  if (!name) throw new Error("Channel का नाम लिखें।");

  const ref = await addDoc(collection(db, "channels"), {
    ownerUid: user.uid,
    name,
    description: cleanJanconnectV29(data.description, 1000),
    status: "active",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 22. SEND CHANNEL BROADCAST
async function sendJanconnectChannelBroadcastV29(
  channelId, message
) {
  const user = requireJanconnectLogin();

  const channelSnap = await getDoc(doc(db, "channels", channelId));

  if (
    !channelSnap.exists() ||
    channelSnap.data().ownerUid !== user.uid
  ) {
    throw new Error("केवल Channel Owner Broadcast भेज सकता है।");
  }

  const text = cleanJanconnectV29(message, 3000);

  if (!text) throw new Error("Message लिखें।");

  const ref = await addDoc(
    collection(db, "channels", channelId, "messages"),
    {
      senderUid: user.uid,
      text,
      createdAt: serverTimestamp()
    }
  );

  return ref.id;
}

// 23. AUDIO / VIDEO CALL SIGNALING REQUEST
async function createJanconnectCallV29(targetUid, callType = "audio") {
  const user = requireJanconnectLogin();

  if (!targetUid || targetUid === user.uid) {
    throw new Error("सही Call Recipient चुनें।");
  }

  if (!["audio", "video"].includes(callType)) {
    throw new Error("Call Type सही नहीं है।");
  }

  const ref = await addDoc(collection(db, "calls"), {
    callerUid: user.uid,
    receiverUid: targetUid,
    callType,
    status: "ringing",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 24. ACCEPT CALL
async function acceptJanconnectCallV29(callId) {
  const user = requireJanconnectLogin();

  const ref = doc(db, "calls", callId);
  const snap = await getDoc(ref);

  if (
    !snap.exists() ||
    snap.data().receiverUid !== user.uid ||
    snap.data().status !== "ringing"
  ) {
    throw new Error("Call उपलब्ध नहीं है।");
  }

  await updateDoc(ref, {
    status: "accepted",
    acceptedAt: serverTimestamp()
  });

  return true;
}

// 25. END CALL
async function endJanconnectCallV29(callId) {
  const user = requireJanconnectLogin();

  const ref = doc(db, "calls", callId);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    throw new Error("Call नहीं मिली।");
  }

  const call = snap.data();

  if (
    call.callerUid !== user.uid &&
    call.receiverUid !== user.uid
  ) {
    throw new Error("Call Access नहीं है।");
  }

  await updateDoc(ref, {
    status: "ended",
    endedAt: serverTimestamp()
  });

  return true;
}

// 26. SEARCH CHAT MESSAGES
async function searchJanconnectChatMessagesV29(
  chatId, searchText, maxItems = 30
) {
  const user = requireJanconnectLogin();

  if (!await canJanconnectAccessChat(chatId)) {
    throw new Error("Chat Access नहीं है।");
  }

  const term = cleanJanconnectV29(searchText, 100).toLowerCase();

  if (!term) return [];

  const snap = await getDocs(query(
    collection(db, "chats", chatId, "messages"),
    orderBy("createdAt", "desc"),
    limit(100)
  ));

  return snap.docs
    .map(item => ({ id: item.id, ...item.data() }))
    .filter(item =>
      String(item.text || "").toLowerCase().includes(term)
    )
    .slice(0, maxItems);
}

// 27. ARCHIVE CHAT
async function archiveJanconnectChatV29(chatId) {
  const user = requireJanconnectLogin();

  if (!await canJanconnectAccessChat(chatId)) {
    throw new Error("Chat Access नहीं है।");
  }

  await setDoc(
    doc(db, "users", user.uid, "archivedChats", chatId),
    {
      chatId,
      archivedAt: serverTimestamp()
    }
  );

  return true;
}

// 28. UNARCHIVE CHAT
async function unarchiveJanconnectChatV29(chatId) {
  const user = requireJanconnectLogin();

  await deleteDoc(
    doc(db, "users", user.uid, "archivedChats", chatId)
  );

  return true;
}

// 29. PIN CHAT
async function pinJanconnectChatV29(chatId) {
  const user = requireJanconnectLogin();

  if (!await canJanconnectAccessChat(chatId)) {
    throw new Error("Chat Access नहीं है।");
  }

  await setDoc(
    doc(db, "users", user.uid, "pinnedChats", chatId),
    {
      chatId,
      pinnedAt: serverTimestamp()
    }
  );

  return true;
}

// 30. UNPIN CHAT
async function unpinJanconnectChatV29(chatId) {
  const user = requireJanconnectLogin();

  await deleteDoc(
    doc(db, "users", user.uid, "pinnedChats", chatId)
  );

  return true;
}

// 31. LOAD PINNED CHATS
async function loadJanconnectPinnedChatsV29(maxItems = 50) {
  const user = requireJanconnectLogin();

  const snap = await getDocs(query(
    collection(db, "users", user.uid, "pinnedChats"),
    orderBy("pinnedAt", "desc"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 32. LOAD ARCHIVED CHATS
async function loadJanconnectArchivedChatsV29(maxItems = 50) {
  const user = requireJanconnectLogin();

  const snap = await getDocs(query(
    collection(db, "users", user.uid, "archivedChats"),
    orderBy("archivedAt", "desc"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 33. UNREAD MESSAGE COUNT
async function loadJanconnectUnreadCountV29(chatId) {
  const user = requireJanconnectLogin();

  if (!await canJanconnectAccessChat(chatId)) {
    throw new Error("Chat Access नहीं है।");
  }

  const snap = await getDocs(query(
    collection(db, "chats", chatId, "messages"),
    where("isRead", "==", false),
    limit(200)
  ));

  return snap.docs.filter(
    item => item.data().senderId !== user.uid
  ).length;
}

// 34. LOAD GROUP MEMBERS
async function loadJanconnectGroupMembersV29(
  groupId, maxItems = 100
) {
  const user = requireJanconnectLogin();

  const myMember = await getDoc(
    doc(db, "groups", groupId, "members", user.uid)
  );

  if (!myMember.exists()) {
    throw new Error("आप Group Member नहीं हैं।");
  }

  const snap = await getDocs(query(
    collection(db, "groups", groupId, "members"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    uid: item.id,
    ...item.data()
  }));
}

// ======================================================
// PART 29 COMPLETED
// ======================================================

// ======================================================
// PART 30 - JANCONNECT CREATOR ECONOMY & GLOBAL BUSINESS
// ======================================================

function cleanJanconnectV30(value, max = 2000) {
  return String(value || "").trim().slice(0, max);
}

// 1. CREATOR SUBSCRIPTION PLAN
async function createJanconnectCreatorPlanV30(data) {
  const user = requireJanconnectLogin();
  const title = cleanJanconnectV30(data.title, 100);
  const price = Number(data.price);

  if (!title || !Number.isFinite(price) || price <= 0) {
    throw new Error("Plan का नाम और सही कीमत भरें।");
  }

  const ref = await addDoc(collection(db, "creatorPlans"), {
    creatorUid: user.uid,
    title,
    description: cleanJanconnectV30(data.description, 1000),
    price,
    currency: "INR",
    billingPeriod: ["monthly", "yearly"].includes(data.billingPeriod)
      ? data.billingPeriod : "monthly",
    status: "pending_review",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 2. SUBSCRIBE TO CREATOR
async function subscribeJanconnectCreatorV30(planId) {
  const user = requireJanconnectLogin();

  const planSnap = await getDoc(doc(db, "creatorPlans", planId));

  if (!planSnap.exists() || planSnap.data().status !== "active") {
    throw new Error("Subscription Plan उपलब्ध नहीं है।");
  }

  const plan = planSnap.data();

  if (plan.creatorUid === user.uid) {
    throw new Error("आप अपने ही Plan को Subscribe नहीं कर सकते।");
  }

  const ref = await addDoc(collection(db, "creatorSubscriptions"), {
    subscriberUid: user.uid,
    creatorUid: plan.creatorUid,
    planId,
    amount: Number(plan.price),
    currency: "INR",
    paymentStatus: "not_paid",
    subscriptionStatus: "payment_pending",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 3. PREMIUM MEMBERSHIP REQUEST
async function requestJanconnectPremiumMembershipV30(data) {
  const user = requireJanconnectLogin();

  const plan = cleanJanconnectV30(data.plan, 50);

  if (!plan) throw new Error("Membership Plan चुनें।");

  const ref = await addDoc(collection(db, "premiumMembershipRequests"), {
    uid: user.uid,
    plan,
    paymentStatus: "not_paid",
    status: "pending",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 4. CREATOR SUPPORT / TIP
async function sendJanconnectCreatorTipV30(targetUid, amount, message = "") {
  const user = requireJanconnectLogin();
  const value = Number(amount);

  if (!targetUid || targetUid === user.uid) {
    throw new Error("सही Creator चुनें।");
  }

  if (!Number.isFinite(value) || value <= 0) {
    throw new Error("सही Tip Amount डालें।");
  }

  const ref = await addDoc(collection(db, "creatorTips"), {
    senderUid: user.uid,
    creatorUid: targetUid,
    amount: value,
    currency: "INR",
    message: cleanJanconnectV30(message, 500),
    paymentStatus: "not_paid",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 5. VIRTUAL GIFT CATALOG
async function loadJanconnectVirtualGiftsV30(maxItems = 50) {
  const snap = await getDocs(query(
    collection(db, "virtualGifts"),
    where("status", "==", "active"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 6. SEND VIRTUAL GIFT
async function sendJanconnectVirtualGiftV30(targetUid, giftId) {
  const user = requireJanconnectLogin();

  if (!targetUid || targetUid === user.uid) {
    throw new Error("सही Recipient चुनें।");
  }

  const giftSnap = await getDoc(doc(db, "virtualGifts", giftId));

  if (!giftSnap.exists() || giftSnap.data().status !== "active") {
    throw new Error("Gift उपलब्ध नहीं है।");
  }

  const gift = giftSnap.data();

  const ref = await addDoc(collection(db, "virtualGiftTransactions"), {
    senderUid: user.uid,
    receiverUid: targetUid,
    giftId,
    giftName: cleanJanconnectV30(gift.name, 100),
    amount: Number(gift.price || 0),
    paymentStatus: "not_paid",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 7. CREATOR WALLET SUMMARY
async function loadJanconnectCreatorWalletV30() {
  const user = requireJanconnectLogin();

  const snap = await getDocs(query(
    collection(db, "creatorWalletEntries"),
    where("creatorUid", "==", user.uid),
    limit(200)
  ));

  let totalCredits = 0;
  let totalDebits = 0;

  snap.docs.forEach(item => {
    const entry = item.data();
    const amount = Number(entry.amount || 0);

    if (entry.type === "credit" && entry.status === "verified") {
      totalCredits += amount;
    }

    if (entry.type === "debit" && entry.status === "verified") {
      totalDebits += amount;
    }
  });

  return {
    totalCredits,
    totalDebits,
    balance: totalCredits - totalDebits,
    currency: "INR",
    note: "यह रिकॉर्ड-आधारित सारांश है, वास्तविक बैंक बैलेंस नहीं।"
  };
}

// 8. CREATOR EARNING RECORD
async function createJanconnectEarningRecordV30(data) {
  const user = requireJanconnectLogin();

  const amount = Number(data.amount);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("सही Earning Amount डालें।");
  }

  const ref = await addDoc(collection(db, "creatorEarnings"), {
    creatorUid: user.uid,
    source: cleanJanconnectV30(data.source, 100),
    referenceId: cleanJanconnectV30(data.referenceId, 150),
    amount,
    currency: "INR",
    status: "pending_verification",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 9. AFFILIATE PROGRAM REGISTRATION
async function joinJanconnectAffiliateProgramV30() {
  const user = requireJanconnectLogin();

  const ref = doc(db, "affiliateMembers", user.uid);
  const existing = await getDoc(ref);

  if (existing.exists()) {
    throw new Error("आप Affiliate Program में पहले से शामिल हैं।");
  }

  await setDoc(ref, {
    uid: user.uid,
    status: "pending_review",
    createdAt: serverTimestamp()
  });

  return true;
}

// 10. CREATE AFFILIATE CAMPAIGN
async function createJanconnectAffiliateCampaignV30(data) {
  const user = requireJanconnectLogin();

  const title = cleanJanconnectV30(data.title, 150);
  const commission = Number(data.commissionPercent);

  if (
    !title ||
    !Number.isFinite(commission) ||
    commission <= 0 ||
    commission > 100
  ) {
    throw new Error("Campaign और सही Commission जरूरी है।");
  }

  const ref = await addDoc(collection(db, "affiliateCampaigns"), {
    ownerUid: user.uid,
    title,
    description: cleanJanconnectV30(data.description, 2000),
    commissionPercent: commission,
    status: "pending_review",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 11. BRAND COLLABORATION REQUEST
async function requestJanconnectBrandCollaborationV30(data) {
  const user = requireJanconnectLogin();

  const brandName = cleanJanconnectV30(data.brandName, 150);

  if (!brandName) throw new Error("Brand का नाम जरूरी है।");

  const ref = await addDoc(collection(db, "brandCollaborationRequests"), {
    creatorUid: user.uid,
    brandName,
    description: cleanJanconnectV30(data.description, 2000),
    budget: Math.max(0, Number(data.budget) || 0),
    currency: "INR",
    status: "pending",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 12. INFLUENCER CAMPAIGN
async function createJanconnectInfluencerCampaignV30(data) {
  const user = requireJanconnectLogin();

  const title = cleanJanconnectV30(data.title, 150);
  const budget = Number(data.budget);

  if (!title || !Number.isFinite(budget) || budget < 0) {
    throw new Error("Campaign और सही Budget भरें।");
  }

  const ref = await addDoc(collection(db, "influencerCampaigns"), {
    organizerUid: user.uid,
    title,
    description: cleanJanconnectV30(data.description, 2000),
    budget,
    currency: "INR",
    status: "pending_review",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 13. APPLY TO INFLUENCER CAMPAIGN
async function applyJanconnectInfluencerCampaignV30(campaignId) {
  const user = requireJanconnectLogin();

  const campaignSnap = await getDoc(
    doc(db, "influencerCampaigns", campaignId)
  );

  if (
    !campaignSnap.exists() ||
    campaignSnap.data().status !== "active"
  ) {
    throw new Error("Campaign उपलब्ध नहीं है।");
  }

  const ref = await setDoc(
    doc(db, "influencerCampaigns", campaignId, "applications", user.uid),
    {
      creatorUid: user.uid,
      status: "pending",
      createdAt: serverTimestamp()
    }
  );

  return true;
}

// 14. SPONSORED CONTENT REQUEST
async function requestJanconnectSponsoredContentV30(data) {
  const user = requireJanconnectLogin();

  const postId = cleanJanconnectV30(data.postId, 150);

  if (!postId) throw new Error("Post ID जरूरी है।");

  const ref = await addDoc(collection(db, "sponsoredContentRequests"), {
    creatorUid: user.uid,
    postId,
    brandName: cleanJanconnectV30(data.brandName, 150),
    proposedAmount: Math.max(0, Number(data.amount) || 0),
    currency: "INR",
    status: "pending",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 15. ADVERTISEMENT REQUEST
async function createJanconnectAdvertisementV30(data) {
  const user = requireJanconnectLogin();

  const title = cleanJanconnectV30(data.title, 150);
  const budget = Number(data.budget);

  if (!title || !Number.isFinite(budget) || budget <= 0) {
    throw new Error("Ad Title और सही Budget जरूरी है।");
  }

  const ref = await addDoc(collection(db, "advertisementRequests"), {
    advertiserUid: user.uid,
    title,
    description: cleanJanconnectV30(data.description, 2000),
    destinationUrl: cleanJanconnectV30(data.destinationUrl, 1000),
    budget,
    currency: "INR",
    paymentStatus: "not_paid",
    status: "pending_review",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 16. BUSINESS PROMOTION REQUEST
async function requestJanconnectBusinessPromotionV30(data) {
  const user = requireJanconnectLogin();

  const businessName = cleanJanconnectV30(data.businessName, 150);

  if (!businessName) throw new Error("Business Name जरूरी है।");

  const ref = await addDoc(collection(db, "businessPromotionRequests"), {
    ownerUid: user.uid,
    businessName,
    promotionType: cleanJanconnectV30(data.promotionType, 100),
    description: cleanJanconnectV30(data.description, 1500),
    budget: Math.max(0, Number(data.budget) || 0),
    status: "pending",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 17. PRODUCT AFFILIATE LINK
async function createJanconnectAffiliateProductLinkV30(data) {
  const user = requireJanconnectLogin();

  const title = cleanJanconnectV30(data.title, 150);
  const url = cleanJanconnectV30(data.productUrl, 1000);

  if (!title || !url.startsWith("https://")) {
    throw new Error("Product Name और HTTPS Link जरूरी है।");
  }

  const ref = await addDoc(collection(db, "affiliateProductLinks"), {
    ownerUid: user.uid,
    title,
    productUrl: url,
    description: cleanJanconnectV30(data.description, 1000),
    status: "pending_review",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 18. CREATOR STOREFRONT
async function saveJanconnectCreatorStorefrontV30(data) {
  const user = requireJanconnectLogin();

  await setDoc(
    doc(db, "creatorStorefronts", user.uid),
    {
      creatorUid: user.uid,
      storeName: cleanJanconnectV30(data.storeName, 150),
      description: cleanJanconnectV30(data.description, 2000),
      bannerUrl: cleanJanconnectV30(data.bannerUrl, 1000),
      status: "pending_review",
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );

  return true;
}

// 19. DIGITAL PRODUCT LISTING
async function createJanconnectDigitalProductV30(data) {
  const user = requireJanconnectLogin();

  const title = cleanJanconnectV30(data.title, 150);
  const price = Number(data.price);

  if (!title || !Number.isFinite(price) || price < 0) {
    throw new Error("Product का नाम और सही कीमत जरूरी है।");
  }

  const ref = await addDoc(collection(db, "digitalProducts"), {
    sellerUid: user.uid,
    title,
    description: cleanJanconnectV30(data.description, 2000),
    price,
    currency: "INR",
    deliveryType: cleanJanconnectV30(data.deliveryType, 50),
    status: "pending_review",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 20. DIGITAL PRODUCT PURCHASE REQUEST
async function requestJanconnectDigitalProductPurchaseV30(productId) {
  const user = requireJanconnectLogin();

  const productSnap = await getDoc(
    doc(db, "digitalProducts", productId)
  );

  if (
    !productSnap.exists() ||
    productSnap.data().status !== "active"
  ) {
    throw new Error("Digital Product उपलब्ध नहीं है।");
  }

  const product = productSnap.data();

  if (product.sellerUid === user.uid) {
    throw new Error("आप अपना Product नहीं खरीद सकते।");
  }

  const ref = await addDoc(collection(db, "digitalProductOrders"), {
    buyerUid: user.uid,
    sellerUid: product.sellerUid,
    productId,
    amount: Number(product.price || 0),
    currency: "INR",
    paymentStatus: "not_paid",
    orderStatus: "payment_pending",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 21. PAID EVENT TICKET REQUEST
async function requestJanconnectPaidEventTicketV30(eventId, quantity = 1) {
  const user = requireJanconnectLogin();

  const eventSnap = await getDoc(
    doc(db, "communityEvents", eventId)
  );

  if (
    !eventSnap.exists() ||
    eventSnap.data().status !== "active"
  ) {
    throw new Error("Event उपलब्ध नहीं है।");
  }

  const count = Math.max(1, Math.min(10, Number(quantity) || 1));
  const price = Number(eventSnap.data().ticketPrice || 0);

  const ref = await addDoc(collection(db, "eventTicketOrders"), {
    buyerUid: user.uid,
    eventId,
    quantity: count,
    unitPrice: price,
    totalAmount: price * count,
    currency: "INR",
    paymentStatus: "not_paid",
    status: "pending",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 22. PREMIUM COMMUNITY ACCESS REQUEST
async function requestJanconnectPremiumCommunityAccessV30(communityId) {
  const user = requireJanconnectLogin();

  const ref = await addDoc(
    collection(db, "premiumCommunityRequests"),
    {
      uid: user.uid,
      communityId,
      paymentStatus: "not_paid",
      status: "pending",
      createdAt: serverTimestamp()
    }
  );

  return ref.id;
}

// 23. CREATOR PERFORMANCE RANKING
async function loadJanconnectCreatorRankingV30(maxItems = 30) {
  const snap = await getDocs(query(
    collection(db, "creatorProfiles"),
    orderBy("totalViews", "desc"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 24. REFERRAL REWARD REQUEST
async function requestJanconnectReferralRewardV30(referralCode) {
  const user = requireJanconnectLogin();

  const code = cleanJanconnectV30(referralCode, 100);

  if (!code) throw new Error("Referral Code जरूरी है।");

  const ref = await addDoc(collection(db, "referralRewardRequests"), {
    uid: user.uid,
    referralCode: code,
    status: "pending_verification",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 25. GLOBAL BUSINESS ANALYTICS
async function loadJanconnectBusinessAnalyticsV30() {
  const user = requireJanconnectLogin();

  const [adsSnap, productsSnap, promotionsSnap, ordersSnap] =
    await Promise.all([
      getDocs(query(
        collection(db, "advertisementRequests"),
        where("advertiserUid", "==", user.uid),
        limit(100)
      )),
      getDocs(query(
        collection(db, "digitalProducts"),
        where("sellerUid", "==", user.uid),
        limit(100)
      )),
      getDocs(query(
        collection(db, "businessPromotionRequests"),
        where("ownerUid", "==", user.uid),
        limit(100)
      )),
      getDocs(query(
        collection(db, "digitalProductOrders"),
        where("sellerUid", "==", user.uid),
        limit(100)
      ))
    ]);

  return {
    advertisements: adsSnap.size,
    digitalProducts: productsSnap.size,
    promotions: promotionsSnap.size,
    orders: ordersSnap.size,
    verifiedRevenue: 0,
    note: "वास्तविक Revenue Payment Verification के बाद ही दिखेगा।"
  };
}

// 26. LOAD MY CREATOR EARNINGS
async function loadJanconnectMyEarningsV30(maxItems = 50) {
  const user = requireJanconnectLogin();

  const snap = await getDocs(query(
    collection(db, "creatorEarnings"),
    where("creatorUid", "==", user.uid),
    orderBy("createdAt", "desc"),
    limit(maxItems)
  ));

  return snap.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// 27. REQUEST CREATOR WITHDRAWAL
async function requestJanconnectCreatorWithdrawalV30(amount) {
  const user = requireJanconnectLogin();
  const value = Number(amount);

  if (!Number.isFinite(value) || value <= 0) {
    throw new Error("सही Withdrawal Amount डालें।");
  }

  const ref = await addDoc(collection(db, "creatorWithdrawalRequests"), {
    creatorUid: user.uid,
    amount: value,
    currency: "INR",
    status: "pending_verification",
    createdAt: serverTimestamp()
  });

  return ref.id;
}

// 28. LOAD MY BUSINESS REQUESTS
async function loadJanconnectMyBusinessRequestsV30(maxItems = 50) {
  const user = requireJanconnectLogin();

  const [collabs, campaigns, ads, promotions] = await Promise.all([
    getDocs(query(
      collection(db, "brandCollaborationRequests"),
      where("creatorUid", "==", user.uid),
      limit(maxItems)
    )),
    getDocs(query(
      collection(db, "influencerCampaigns"),
      where("organizerUid", "==", user.uid),
      limit(maxItems)
    )),
    getDocs(query(
      collection(db, "advertisementRequests"),
      where("advertiserUid", "==", user.uid),
      limit(maxItems)
    )),
    getDocs(query(
      collection(db, "businessPromotionRequests"),
      where("ownerUid", "==", user.uid),
      limit(maxItems)
    ))
  ]);

  return {
    collaborations: collabs.docs.map(x => ({ id: x.id, ...x.data() })),
    campaigns: campaigns.docs.map(x => ({ id: x.id, ...x.data() })),
    advertisements: ads.docs.map(x => ({ id: x.id, ...x.data() })),
    promotions: promotions.docs.map(x => ({ id: x.id, ...x.data() }))
  };
}

// ======================================================
// PART 30 COMPLETED
// ======================================================
