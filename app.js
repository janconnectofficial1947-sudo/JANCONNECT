// ======================================
// JANCONNECT - MAIN APPLICATION
// ======================================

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
  runTransaction
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ======================================
// FIREBASE CONFIGURATION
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

// ======================================
// SUPABASE CONFIGURATION
// ======================================

const SUPABASE_URL =
  "https://ghtwavuotzivqyoskmcd.supabase.co";

const SUPABASE_KEY = "sb_publishable_tmXVOovUM6gHGLyLvZFsvw_8P9IB98F";

const SUPABASE_BUCKET = "janconnect-media";

// ======================================
// INITIALIZE SERVICES
// ======================================

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY,
  {
    accessToken: async () => {
      const user = auth.currentUser;
      if (!user) return null;
      return await user.getIdToken();
    }
  }
);

// ======================================
// GLOBAL VARIABLES
// ======================================

let currentUser = null;
let currentProfile = null;
let followingIds = new Set();
let stopFeed = null;
let stopUser = null;
let currentFeed = "following";

// ======================================
// COMMON FUNCTIONS
// ======================================

const $ = (selector, root = document) =>
  root.querySelector(selector);

const $$ = (selector, root = document) =>
  [...root.querySelectorAll(selector)];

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

function initials(name) {
  return String(name || "J")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0] || "")
    .join("")
    .toUpperCase();
}

function toast(message) {
  const element = $("#toast");

  if (!element) {
    alert(message);
    return;
  }

  element.textContent = message;
  element.classList.add("show");

  clearTimeout(toast.timer);

  toast.timer = setTimeout(() => {
    element.classList.remove("show");
  }, 3000);
}

function formatTime(value) {
  const date = value?.toDate
    ? value.toDate()
    : value
      ? new Date(value)
      : new Date();

  return date.toLocaleString();
}
// ======================================
// AUTHENTICATION SYSTEM
// ======================================

function showAuth(show = true, mode = "login") {
  const modal = $("#modal");

  if (!modal) return;

  modal.classList.toggle("hidden", !show);
  modal.style.display = show ? "flex" : "none";

  const signup = mode === "signup";

  if ($("#authTitle")) {
    $("#authTitle").textContent =
      signup ? "JANCONNECT से जुड़ें" : "वापसी पर स्वागत है";
  }

  if ($("#authSubtitle")) {
    $("#authSubtitle").textContent =
      signup ? "अपना नया अकाउंट बनाएं" : "अपने अकाउंट में लॉगिन करें";
  }

  if ($("#nameField")) {
    $("#nameField").hidden = !signup;
  }

  if ($("#usernameField")) {
    $("#usernameField").hidden = !signup;
  }

  if ($("#authSubmit")) {
    $("#authSubmit").textContent =
      signup ? "अकाउंट बनाएं" : "लॉगिन करें";
  }

  if ($("#authSwitch")) {
    $("#authSwitch").textContent =
      signup ? "लॉगिन करें" : "साइन अप करें";
  }

  modal.dataset.mode = mode;
}

// ======================================
// USER REGISTRATION
// ======================================

async function registerUser(event) {
  event.preventDefault();

  const name = $("#authName")?.value.trim();
  const username = $("#authUsername")?.value.trim().toLowerCase();
  const email = $("#authEmail")?.value.trim();
  const password = $("#authPassword")?.value;

  if (!name || !username || !email || !password) {
    return toast("सभी जानकारी भरें।");
  }

  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    return toast("Username 3 से 20 अक्षर का होना चाहिए।");
  }

  try {
    const credential =
      await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

    await updateProfile(credential.user, {
      displayName: name
    });

    const userId = credential.user.uid;

    const userRef = doc(db, "users", userId);
    const usernameRef = doc(db, "usernames", username);

    await runTransaction(db, async transaction => {
      const existing = await transaction.get(usernameRef);

      if (existing.exists()) {
        throw new Error("यह Username पहले से मौजूद है।");
      }

      transaction.set(usernameRef, {
        uid: userId
      });

      transaction.set(userRef, {
        uid: userId,
        displayName: name,
        username: username,
        janconnectId:
          "JC-" + userId.replace(/-/g, "").slice(0, 12).toUpperCase(),
        photoURL: "",
        coverURL: "",
        bio: "",
        createdAt: serverTimestamp()
      });
    });

    toast("JANCONNECT अकाउंट बन गया!");

  } catch (error) {
    toast(error.message);
  }
}

// ======================================
// USER LOGIN
// ======================================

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

    toast("Login सफल रहा!");

  } catch (error) {
    toast(error.message);
  }
}

// ======================================
// USER LOGOUT
// ======================================

async function logoutUser() {
  try {
    await signOut(auth);
    toast("आप Logout हो गए हैं।");
  } catch (error) {
    toast(error.message);
  }
}
// ======================================
// USER PROFILE SYSTEM
// ======================================

async function loadUserProfile(user) {
  const userRef = doc(db, "users", user.uid);
  const snapshot = await getDoc(userRef);

  if (snapshot.exists()) {
    return snapshot.data();
  }

  const name =
    user.displayName ||
    user.email?.split("@")[0] ||
    "JANCONNECT User";

  const profile = {
    uid: user.uid,
    displayName: name,
    username: "user" + user.uid.slice(-6),
    janconnectId:
      "JC-" +
      user.uid.replace(/-/g, "").slice(0, 12).toUpperCase(),
    photoURL: user.photoURL || "",
    coverURL: "",
    bio: "",
    createdAt: serverTimestamp()
  };

  await setDoc(userRef, profile);

  return profile;
}

// ======================================
// UPDATE PROFILE INFORMATION
// ======================================

function updateUserUI(profile) {
  if (!profile) return;

  const name = profile.displayName || "JANCONNECT User";
  const username = profile.username || "";
  const photo = profile.photoURL || "";

  [
    "#sideName",
    "#createName",
    "#profileName",
    "#welcomeName"
  ].forEach(selector => {
    const element = $(selector);

    if (element) {
      element.textContent = name;
    }
  });

  if ($("#profileUsername")) {
    $("#profileUsername").textContent =
      username ? "@" + username : "";
  }

  if ($("#janconnectId")) {
    $("#janconnectId").textContent =
      profile.janconnectId || "";
  }

  [
    "#topAvatar",
    ".side-user .avatar",
    ".composer .avatar",
    ".create-author .avatar",
    ".profile-avatar"
  ].forEach(selector => {
    $$(selector).forEach(element => {
      let image = element.querySelector("img.avatar-image");

      if (photo) {
        if (!image) {
          image = document.createElement("img");
          image.className = "avatar-image";
          image.alt = "";
          element.prepend(image);
        }

        image.src = photo;
      } else {
        image?.remove();

        const textNode = [...element.childNodes].find(
          node => node.nodeType === Node.TEXT_NODE
        );

        if (textNode) {
          textNode.textContent = initials(name);
        } else {
          element.insertBefore(
            document.createTextNode(initials(name)),
            element.firstChild
          );
        }
      }
    });
  });

  if ($("#profileCover") && profile.coverURL) {
    $("#profileCover").style.backgroundImage =
      `url("${profile.coverURL}")`;
  }
}

// ======================================
// PAGE NAVIGATION
// ======================================

function showPage(page) {
  $$(".page").forEach(element => {
    element.classList.toggle(
      "active",
      element.id === page ||
      element.dataset.page === page
    );
  });

  $$("[data-goto]").forEach(element => {
    element.classList.toggle(
      "active",
      element.dataset.goto === page
    );
  });

  document.body.dataset.page = page;
}

// ======================================
// FOLLOWING SYSTEM
// ======================================

async function loadFollowingUsers() {
  followingIds = new Set();

  if (!currentUser) return;

  const snapshot = await getDocs(
    collection(db, "users", currentUser.uid, "following")
  );

  snapshot.forEach(document => {
    followingIds.add(document.id);
  });
}

async function toggleFollow(userId) {
  if (!currentUser || userId === currentUser.uid) return;

  const followingRef = doc(
    db,
    "users",
    currentUser.uid,
    "following",
    userId
  );

  const followerRef = doc(
    db,
    "users",
    userId,
    "followers",
    currentUser.uid
  );

  try {
    const snapshot = await getDoc(followingRef);

    if (snapshot.exists()) {
      await deleteDoc(followingRef);
      await deleteDoc(followerRef);

      toast("Unfollow कर दिया गया।");
    } else {
      await setDoc(followingRef, {
        createdAt: serverTimestamp()
      });

      await setDoc(followerRef, {
        createdAt: serverTimestamp()
      });

      toast("अब आप Follow कर रहे हैं।");
    }

    await loadFollowingUsers();

  } catch (error) {
    toast("Follow नहीं हो सका: " + error.message);
  }
}
// ======================================
// JANCONNECT HOME FEED
// ======================================

function createPostCard(post, postId) {
  const name = escapeHTML(
    post.authorName || "JANCONNECT User"
  );

  const text = escapeHTML(post.text || "");

  const media = post.mediaURL
    ? (
        post.mediaType === "video"
          ? `<video src="${escapeHTML(post.mediaURL)}" controls playsinline></video>`
          : `<img src="${escapeHTML(post.mediaURL)}" alt="Post image" loading="lazy">`
      )
    : "";

  const liked = (post.likes || []).includes(
    currentUser?.uid
  );

  return `
    <article class="post-card"
      data-post-id="${escapeHTML(postId)}"
      data-author-id="${escapeHTML(post.authorId || "")}">

      <div class="post-head">
        <div class="avatar">
          ${escapeHTML(initials(name))}
        </div>

        <div class="post-author">
          <strong>${name}</strong>
          <small>${formatTime(post.createdAt)}</small>
        </div>
      </div>

      ${text ? `<p class="post-text">${text}</p>` : ""}

      ${media}

      <div class="post-stats">
        <span>${post.likeCount || 0} पसंद</span>
        <span>${post.commentCount || 0} टिप्पणियाँ</span>
      </div>

      <div class="post-actions">
        <button data-action="like">
          ${liked ? "♥ पसंद" : "♡ पसंद"}
        </button>

        <button data-action="comment">
          टिप्पणी
        </button>

        <button data-action="share">
          शेयर
        </button>

        ${
          post.authorId === currentUser?.uid
            ? `<button data-action="delete">हटाएं</button>`
            : ""
        }
      </div>

      <div class="comment-area" hidden>
        <form class="comment-form">
          <input
            name="comment"
            placeholder="टिप्पणी लिखें..."
            required
          >
          <button type="submit">भेजें</button>
        </form>
      </div>

    </article>
  `;
}

// ======================================
// LOAD HOME FEED
// ======================================

function loadHomeFeed() {
  if (stopFeed) {
    stopFeed();
  }

  const host = currentFeed === "following"
    ? $("#followingFeed")
    : $("#recommendedFeed");

  if (!host) return;

  const postsQuery = query(
    collection(db, "posts"),
    orderBy("createdAt", "desc")
  );

  stopFeed = onSnapshot(
    postsQuery,
    async snapshot => {
      await loadFollowingUsers();

      const posts = snapshot.docs.filter(document => {
        const post = document.data();

        if (currentFeed === "following") {
          return (
            post.authorId === currentUser.uid ||
            followingIds.has(post.authorId)
          );
        }

        return (
          post.authorId !== currentUser.uid &&
          !followingIds.has(post.authorId)
        );
      });

      host.innerHTML = posts.length
        ? posts.map(document =>
            createPostCard(document.data(), document.id)
          ).join("")
        : `<p class="empty-state">
            अभी कोई पोस्ट नहीं है। पहली पोस्ट आप करें!
          </p>`;

      if ($("#postCount")) {
        const ownPosts = snapshot.docs.filter(
          document =>
            document.data().authorId === currentUser.uid
        );

        $("#postCount").textContent = ownPosts.length;
      }
    },
    error => {
      toast("Feed लोड नहीं हुई: " + error.message);
    }
  );
}

// ======================================
// SWITCH FEED
// ======================================

function switchFeed(feed) {
  currentFeed = feed;

  $$(".feed-tab").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.feed === feed
    );
  });

  loadHomeFeed();
}
// ======================================
// PHOTO AND VIDEO UPLOAD
// ======================================

async function uploadMedia(file, folder = "posts") {
  if (!file) return "";

  if (
    SUPABASE_KEY.startsWith("APNI_") ||
    !supabase
  ) {
    throw new Error("Supabase Publishable Key सेट करें।");
  }

  if (file.size > 50 * 1024 * 1024) {
    throw new Error("फाइल 50 MB से बड़ी है।");
  }

  const safeName = file.name.replace(
    /[^a-zA-Z0-9._-]/g,
    "_"
  );

  const path =
    `${folder}/${currentUser.uid}/${Date.now()}-${safeName}`;

  const { error } = await supabase
    .storage
    .from(SUPABASE_BUCKET)
    .upload(path, file, {
      upsert: false,
      contentType: file.type
    });

  if (error) throw error;

  const result = supabase
    .storage
    .from(SUPABASE_BUCKET)
    .getPublicUrl(path);

  return result.data.publicUrl;
}

// ======================================
// CREATE NEW POST
// ======================================

async function publishPost(event) {
  event.preventDefault();

  const text = $("#postText")?.value.trim() || "";
  const file = $("#postImage")?.files?.[0];

  if (!text && !file) {
    return toast("पोस्ट में टेक्स्ट या फोटो जोड़ें।");
  }

  const button = $("#postForm button[type='submit']");

  if (button) button.disabled = true;

  try {
    let mediaURL = "";
    let mediaType = "";

    if (file) {
      mediaURL = await uploadMedia(file);

      mediaType = file.type.startsWith("video/")
        ? "video"
        : "image";
    }

    await addDoc(collection(db, "posts"), {
      authorId: currentUser.uid,
      authorName: currentProfile.displayName,
      authorUsername: currentProfile.username,
      authorPhoto: currentProfile.photoURL || "",
      text: text,
      mediaURL: mediaURL,
      mediaType: mediaType,
      likes: [],
      likeCount: 0,
      commentCount: 0,
      createdAt: serverTimestamp()
    });

    $("#postForm")?.reset();

    if ($("#imagePreview")) {
      $("#imagePreview").innerHTML = "";
    }

    if ($("#fileName")) {
      $("#fileName").textContent = "";
    }

    toast("आपकी पोस्ट प्रकाशित हो गई!");

    showPage("home");

  } catch (error) {
    toast("पोस्ट नहीं हो सकी: " + error.message);
  } finally {
    if (button) button.disabled = false;
  }
}

// ======================================
// MEDIA PREVIEW
// ======================================

function previewPostMedia(event) {
  const file = event.target.files?.[0];

  if (!file) return;

  if ($("#fileName")) {
    $("#fileName").textContent = file.name;
  }

  const preview = $("#imagePreview");

  if (!preview) return;

  if (file.type.startsWith("image/")) {
    const url = URL.createObjectURL(file);

    preview.innerHTML = `
      <img
        src="${url}"
        alt="Post preview"
        style="max-width:100%;border-radius:12px;"
      >
    `;
  } else if (file.type.startsWith("video/")) {
    const url = URL.createObjectURL(file);

    preview.innerHTML = `
      <video
        src="${url}"
        controls
        style="max-width:100%;border-radius:12px;"
      ></video>
    `;
  } else {
    preview.innerHTML = "";
    toast("केवल फोटो या वीडियो चुनें।");
  }
}
// ======================================
// POST INTERACTIONS
// ======================================

function bindPostActions(host) {

  if (!host || host.dataset.actionsBound === "true") return;

  host.dataset.actionsBound = "true";

  host.addEventListener("click", async event => {

    const button = event.target.closest("[data-action]");

    if (!button) return;

    const card = button.closest("[data-post-id]");

    if (!card) return;

    const postId = card.dataset.postId;
    const action = button.dataset.action;

    const postRef = doc(db, "posts", postId);

    try {

      // LIKE SYSTEM
      if (action === "like") {

        const snapshot = await getDoc(postRef);

        if (!snapshot.exists()) return;

        const likes = snapshot.data().likes || [];

        const nextLikes = likes.includes(currentUser.uid)
          ? likes.filter(id => id !== currentUser.uid)
          : [...likes, currentUser.uid];

        await updateDoc(postRef, {
          likes: nextLikes,
          likeCount: nextLikes.length
        });
      }

      // COMMENT BOX
      else if (action === "comment") {

        const area = $(".comment-area", card);

        if (area) {
          area.hidden = !area.hidden;
        }
      }

      // SHARE POST
      else if (action === "share") {

        const link =
          location.origin +
          location.pathname +
          "#post-" + postId;

        if (navigator.share) {
          await navigator.share({
            title: "JANCONNECT",
            text: "यह पोस्ट JANCONNECT पर देखें",
            url: link
          });
        } else if (navigator.clipboard) {
          await navigator.clipboard.writeText(link);
          toast("पोस्ट लिंक कॉपी हो गया!");
        } else {
          prompt("पोस्ट लिंक कॉपी करें:", link);
        }
      }

      // DELETE OWN POST
      else if (action === "delete") {

        if (card.dataset.authorId !== currentUser.uid) {
          return toast("आप यह पोस्ट नहीं हटा सकते।");
        }

        if (confirm("क्या आप यह पोस्ट हटाना चाहते हैं?")) {

          await deleteDoc(postRef);

          toast("पोस्ट हटा दी गई!");
        }
      }

    } catch (error) {

      toast("कार्रवाई पूरी नहीं हुई: " + error.message);

    }

  });

  // ======================================
  // COMMENT SUBMISSION
  // ======================================

  host.addEventListener("submit", async event => {

    if (!event.target.matches(".comment-form")) return;

    event.preventDefault();

    const form = event.target;

    const card = form.closest("[data-post-id]");

    const input = $('input[name="comment"]', form);

    const message = input?.value.trim();

    if (!message || !card) return;

    try {

      const postId = card.dataset.postId;

      await addDoc(
        collection(db, "posts", postId, "comments"),
        {
          userId: currentUser.uid,
          userName: currentProfile.displayName,
          text: message,
          createdAt: serverTimestamp()
        }
      );

      const postRef = doc(db, "posts", postId);

      const snapshot = await getDoc(postRef);

      await updateDoc(postRef, {
        commentCount:
          (snapshot.data()?.commentCount || 0) + 1
      });

      input.value = "";

      toast("टिप्पणी भेज दी गई!");

    } catch (error) {

      toast("टिप्पणी नहीं भेजी गई: " + error.message);

    }

  });

}
// ======================================
// EXPLORE AND USER SEARCH
// ======================================

async function searchUsers() {
  const searchInput = $("#globalSearch");
  const term = searchInput?.value.trim().toLowerCase();

  if (!term) {
    return toast("किसी Username को लिखें।");
  }

  try {
    const usersQuery = query(
      collection(db, "users"),
      where("username", ">=", term),
      where("username", "<=", term + "\uf8ff")
    );

    const snapshot = await getDocs(usersQuery);

    const host = $("#suggestedPeople") || $("#friendSuggestions");

    if (!host) return;

    const users = snapshot.docs.filter(
      item => item.id !== currentUser.uid
    );

    host.innerHTML = users.map(item => {
      const person = item.data();

      return `
        <div class="person-row">
          <div class="avatar">
            ${escapeHTML(initials(person.displayName))}
          </div>

          <div>
            <strong>${escapeHTML(person.displayName)}</strong>
            <small>@${escapeHTML(person.username || "")}</small>
          </div>

          <button data-follow="${escapeHTML(item.id)}">
            Follow
          </button>
        </div>
      `;
    }).join("") || "<p>कोई यूज़र नहीं मिला।</p>";

  } catch (error) {
    toast("Search में समस्या: " + error.message);
  }
}

// ======================================
// FOLLOW BUTTONS
// ======================================

function bindPeopleActions() {
  const hosts = [
    $("#suggestedPeople"),
    $("#friendSuggestions")
  ].filter(Boolean);

  hosts.forEach(host => {
    if (host.dataset.followBound === "true") return;

    host.dataset.followBound = "true";

    host.addEventListener("click", event => {
      const button = event.target.closest("[data-follow]");

      if (!button) return;

      toggleFollow(button.dataset.follow);
    });
  });
}

// ======================================
// LOAD FRIEND SUGGESTIONS
// ======================================

async function loadSuggestedPeople() {
  if (!currentUser) return;

  const host = $("#suggestedPeople") || $("#friendSuggestions");

  if (!host) return;

  try {
    const snapshot = await getDocs(
      query(collection(db, "users"))
    );

    const people = snapshot.docs.filter(
      item => item.id !== currentUser.uid
    ).slice(0, 12);

    host.innerHTML = people.map(item => {
      const person = item.data();

      return `
        <div class="person-row">
          <div class="avatar">
            ${escapeHTML(initials(person.displayName))}
          </div>

          <div>
            <strong>${escapeHTML(person.displayName)}</strong>
            <small>@${escapeHTML(person.username || "")}</small>
          </div>

          <button data-follow="${escapeHTML(item.id)}">
            Follow
          </button>
        </div>
      `;
    }).join("");

    bindPeopleActions();

  } catch (error) {
    console.error("People loading error:", error);
  }
}

// ======================================
// PROFILE PHOTO AND COVER PHOTO
// ======================================

async function changeProfileImage(input, field) {
  const file = input.files?.[0];

  if (!file) return;

  try {
    const imageURL = await uploadMedia(file, "profiles");

    await updateDoc(
      doc(db, "users", currentUser.uid),
      { [field]: imageURL }
    );

    currentProfile[field] = imageURL;

    if (field === "photoURL") {
      await updateProfile(currentUser, {
        photoURL: imageURL
      });
    }

    updateUserUI(currentProfile);

    toast("प्रोफाइल फोटो अपडेट हो गई!");

  } catch (error) {
    toast("फोटो अपडेट नहीं हुई: " + error.message);
  }
}
// ======================================
// JANCONNECT - CONNECT ALL FEATURES
// ======================================

// AUTH FORM
$("#authForm")?.addEventListener("submit", async event => {
  try {
    if ($("#modal")?.dataset.mode === "signup") {
      await registerUser(event);
    } else {
      await loginUser(event);
    }
  } catch (error) {
    event.preventDefault();
    toast(error.message);
  }
});

// LOGIN / SIGNUP SWITCH
$("#authSwitch")?.addEventListener("click", () => {
  const mode = $("#modal")?.dataset.mode;

  showAuth(true, mode === "signup" ? "login" : "signup");
});

// LOGOUT
$("#logoutBtn")?.addEventListener("click", logoutUser);

// POST CREATION
$("#postForm")?.addEventListener("submit", publishPost);

// PHOTO / VIDEO PREVIEW
$("#postImage")?.addEventListener("change", previewPostMedia);

// PROFILE PHOTO
$("#profilePhoto")?.addEventListener("change", event => {
  changeProfileImage(event.target, "photoURL");
});

// COVER PHOTO
$("#coverPhoto")?.addEventListener("change", event => {
  changeProfileImage(event.target, "coverURL");
});

// SEARCH
$("#globalSearch")?.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    searchUsers();
  }
});

// NAVIGATION
$$("[data-goto]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.goto);
  });
});

// FEED TABS
$$(".feed-tab").forEach(button => {
  button.addEventListener("click", () => {
    const feed = button.dataset.feed ||
      (button.textContent.toLowerCase().includes("following")
        ? "following"
        : "recommended");

    switchFeed(feed);
  });
});

// POST ACTIONS
[
  $("#followingFeed"),
  $("#recommendedFeed")
].filter(Boolean).forEach(host => {
  bindPostActions(host);
});

// ======================================
// AUTHENTICATION STATE
// ======================================

onAuthStateChanged(auth, async user => {

  currentUser = user;

  if (!user) {
    if (stopFeed) stopFeed();
    if (stopUser) stopUser();

    currentProfile = null;

    showAuth(true, "login");

    return;
  }

  try {

    currentProfile = await loadUserProfile(user);

    updateUserUI(currentProfile);

    showAuth(false);

    await loadFollowingUsers();

    loadHomeFeed();

    loadSuggestedPeople();

    if (stopUser) {
      stopUser();
    }

    stopUser = onSnapshot(
      doc(db, "users", user.uid),
      snapshot => {
        if (snapshot.exists()) {
          currentProfile = snapshot.data();
          updateUserUI(currentProfile);
        }
      }
    );

    showPage("home");

    toast("JANCONNECT में आपका स्वागत है!");

  } catch (error) {

    console.error(error);

    toast("अकाउंट लोड नहीं हुआ: " + error.message);

  }

});

// ======================================
// APPLICATION READY
// ======================================

console.log("JANCONNECT Application Initialized");
