import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut, updateProfile
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  getFirestore, doc, setDoc, collection, addDoc, query,
  orderBy, onSnapshot, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDPFNQyCJkJOazFgy27SukqXXQCMZl8GXE",
  authDomain: "janconnect-b4c8a.firebaseapp.com",
  projectId: "janconnect-b4c8a",
  storageBucket: "janconnect-b4c8a.firebasestorage.app",
  messagingSenderId: "648824492206",
  appId: "1:648824492206:web:7b275d042ebf9fde4a9d3f",
  measurementId: "G-83NYBZWFZ8"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = (s)=>document.querySelector(s);
const $$ = (s)=>[...document.querySelectorAll(s)];
let currentUser = null;
let posts = [];
let unsubscribeFeed = null;
let authMode = "login";
const people=[["अमित शर्मा","AS","फोटोग्राफी"],["रवि कुमार","RK","यात्रा प्रेमी"],["पूजा कुमारी","PK","कंटेंट क्रिएटर"],["नेहा कुमारी","NK","डिजाइनर"]];

function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2800)}
function initials(name="JANCONNECT"){return name.trim().split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase()||"JC"}
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function showAuth(show=true){$("#modal").classList.toggle("show",show)}
function setAuthMode(mode){
  authMode=mode;
  const signup=mode==="signup";
  $("#authTitle").textContent=signup?"JANCONNECT पर नया अकाउंट बनाएं":"JANCONNECT में आपका स्वागत है";
  $("#authSubtitle").textContent=signup?"अपनी पहचान बनाएं और समुदाय से जुड़ें।":"अपने JANCONNECT अकाउंट में लॉगिन करें।";
  $("#nameField").style.display=signup?"block":"none";
  $("#authName").required=signup;
  $("#authPassword").autocomplete=signup?"new-password":"current-password";
  $("#authSubmit").textContent=signup?"अकाउंट बनाएं →":"लॉगिन करें →";
  $("#authSwitch").textContent=signup?"पहले से अकाउंट है? लॉगिन करें":"नया अकाउंट बनाना है? साइन अप करें";
}
function updateUser(){
  if(!currentUser)return;
  const name=currentUser.displayName||currentUser.email?.split("@")[0]||"JANCONNECT यूजर";
  $("#sideName").textContent=name;
  $("#createName").textContent=name;
  $("#profileName").innerHTML=escapeHtml(name)+' <span class="verified">✓</span>';
  $("#welcomeName").textContent=name.split(/[ _.-]/)[0];
  $("#topAvatar").textContent=initials(name);
  $$(".side-user .avatar,.composer .avatar,.post-author .avatar,.profile-avatar").forEach(x=>x.textContent=initials(name));
  $("#logoutBtn").textContent="लॉग आउट";
}
function showPage(page){
  $$(".page").forEach(p=>p.classList.remove("active"));
  const target=$("#"+page+"Page"); if(target)target.classList.add("active");
  $$("[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  window.scrollTo({top:0,behavior:"smooth"});
  if(page==="profile")renderProfile();
}
$$("[data-page]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
$$("[data-goto]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.goto)));

function formatTime(ts){
  if(!ts)return "अभी-अभी";
  const d=ts.toDate?ts.toDate():new Date(ts);
  const mins=Math.max(0,Math.floor((Date.now()-d.getTime())/60000));
  if(mins<1)return "अभी-अभी"; if(mins<60)return `${mins} मिनट पहले`;
  const hours=Math.floor(mins/60); if(hours<24)return `${hours} घंटे पहले`;
  return d.toLocaleDateString("hi-IN");
}
function postCard(p){
  const name=escapeHtml(p.authorName||"JANCONNECT यूजर");
  return `<article class="card post-card">
    <div class="post-head"><div class="avatar">${escapeHtml(initials(p.authorName||"JC"))}</div>
    <div><b>${name}</b><small>${escapeHtml(formatTime(p.createdAt))} · 🌐 सार्वजनिक</small></div><button class="post-menu" type="button">•••</button></div>
    <p class="post-text">${escapeHtml(p.text)}</p>
    <div class="post-actions"><button class="like-btn" type="button" data-id="${escapeHtml(p.id)}">♡ पसंद</button><button class="comment-btn" type="button">▢ टिप्पणी</button><button class="share-btn" type="button" data-id="${escapeHtml(p.id)}">↗ साझा करें</button></div>
  </article>`;
}
function renderPosts(target="#feed",list=posts){
  const el=$(target); if(!el)return;
  el.innerHTML=list.length?list.map(postCard).join(""):'<div class="card post-card"><p class="muted">अभी कोई वास्तविक पोस्ट नहीं है। पहली पोस्ट आप बनाएं!</p></div>';
  $$(".comment-btn").forEach(b=>b.onclick=()=>toast("टिप्पणी सुविधा अगले अपडेट में जोड़ी जाएगी।"));
  $$(".like-btn").forEach(b=>b.onclick=()=>toast("लाइक सुविधा अगले अपडेट में जोड़ी जाएगी।"));
  $$(".share-btn").forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(location.href);toast("वेबसाइट लिंक कॉपी हो गया।")}catch{toast("अपना वेबसाइट लिंक दोस्तों के साथ साझा करें।")}});
}
function renderProfile(){
  if(!currentUser)return;
  const mine=posts.filter(p=>p.authorId===currentUser.uid);
  renderPosts("#profileFeed",mine);
  $("#postCount").textContent=String(mine.length);
}
function subscribeFeed(){
  if(unsubscribeFeed)unsubscribeFeed();
  const q=query(collection(db,"posts"),orderBy("createdAt","desc"));
  unsubscribeFeed=onSnapshot(q,snap=>{
    posts=snap.docs.map(d=>({id:d.id,...d.data()}));
    renderPosts("#feed",posts);renderProfile();
  },err=>{
    console.error(err);toast("पोस्ट लोड नहीं हुईं। Firestore Rules जांचें।");
  });
}
function personRow(p,action="जुड़ें"){return `<div class="friend-row"><div class="avatar">${p[1]}</div><div><b>${p[0]}</b><small>${p[2]}</small></div><button type="button">${action}</button></div>`}
$("#friendsList").innerHTML=[people[0],people[1],people[2]].map(p=>personRow(p,"मैसेज")).join("");
$("#friendSuggestions").innerHTML=people.slice(1).map(p=>personRow(p)).join("");
$("#suggestedPeople").innerHTML=people.map(p=>`<div class="card suggestion"><div class="avatar">${p[1]}</div><b>${p[0]}</b><small>${p[2]}</small><button class="connect-btn" type="button">＋ जुड़ें</button></div>`).join("");
$$(".connect-btn,.friend-row button,.follow").forEach(b=>b.addEventListener("click",()=>toast("दोस्तों की वास्तविक सुविधा अगले अपडेट में जोड़ी जाएगी।")));
$("#postImage").disabled=true;
$("#postImage").title="फोटो अपलोड Firebase Storage जोड़ने के बाद उपलब्ध होगा";
$("#postImage").addEventListener("change",e=>{const f=e.target.files[0];$("#fileName").textContent=f?f.name:"अभी कोई फोटो नहीं चुनी";});
$("#postForm").addEventListener("submit",async e=>{
  e.preventDefault();
  if(!currentUser){showAuth(true);return}
  const text=$("#postText").value.trim(); if(!text)return;
  const btn=$("#postForm button[type=submit]");btn.disabled=true;btn.textContent="प्रकाशित हो रही है...";
  try{
    await addDoc(collection(db,"posts"),{authorId:currentUser.uid,authorName:currentUser.displayName||currentUser.email.split("@")[0],text,createdAt:serverTimestamp()});
    $("#postForm").reset();$("#imagePreview").innerHTML="";$("#fileName").textContent="अभी कोई फोटो नहीं चुनी";showPage("home");toast("आपकी पोस्ट ऑनलाइन प्रकाशित हो गई!");
  }catch(err){console.error(err);toast("पोस्ट सेव नहीं हुई। Firestore Database और Rules जांचें।")}
  finally{btn.disabled=false;btn.textContent="पोस्ट प्रकाशित करें →"}
});
$("#editProfile").onclick=async()=>{
  if(!currentUser)return;
  const n=prompt("अपना नाम बदलें:",currentUser.displayName||"");
  if(n&&n.trim())try{await updateProfile(currentUser,{displayName:n.trim()});await setDoc(doc(db,"users",currentUser.uid),{displayName:n.trim(),email:currentUser.email,updatedAt:serverTimestamp()},{merge:true});updateUser();toast("प्रोफाइल नाम अपडेट हुआ।")}catch(e){toast("नाम अपडेट नहीं हुआ।")}
};
$("#logoutBtn").onclick=async()=>{try{await signOut(auth)}catch(e){toast("लॉग आउट नहीं हो पाया।")}};
$("#closeModal").onclick=()=>{if(currentUser)showAuth(false)};
$("#authSwitch").onclick=()=>setAuthMode(authMode==="login"?"signup":"login");
$("#authForm").onsubmit=async e=>{
  e.preventDefault();
  const email=$("#authEmail").value.trim(),password=$("#authPassword").value;
  const name=$("#authName").value.trim();
  const btn=$("#authSubmit");btn.disabled=true;
  try{
    if(authMode==="signup"){
      if(name.length<2)throw new Error("कृपया अपना पूरा नाम लिखें।");
      const cred=await createUserWithEmailAndPassword(auth,email,password);
      await updateProfile(cred.user,{displayName:name});
      await setDoc(doc(db,"users",cred.user.uid),{uid:cred.user.uid,displayName:name,email:cred.user.email,createdAt:serverTimestamp()});
      toast("JANCONNECT अकाउंट बन गया!");
    }else{
      await signInWithEmailAndPassword(auth,email,password);
      toast("JANCONNECT में आपका स्वागत है!");
    }
    showAuth(false);$("#authForm").reset();setAuthMode("login");
  }catch(err){
    console.error(err);
    const code=err.code||"";
    const msg=code==="auth/email-already-in-use"?"यह ईमेल पहले से रजिस्टर्ड है। लॉगिन करें।":
      code==="auth/invalid-email"?"ईमेल सही लिखें।":
      code==="auth/weak-password"?"पासवर्ड कम से कम 6 अक्षर का रखें।":
      code==="auth/invalid-credential"?"ईमेल या पासवर्ड सही नहीं है।":
      code==="auth/operation-not-allowed"?"Firebase में Email/Password Login चालू करें।":
      err.message||"अकाउंट प्रक्रिया पूरी नहीं हुई।";
    toast(msg);
  }finally{btn.disabled=false}
};
$("#notifications").onclick=()=>toast("अभी कोई नई सूचना नहीं है।");
$("#globalSearch").addEventListener("keydown",e=>{if(e.key==="Enter"){showPage("explore");toast("लोगों की खोज अगला अपडेट है।")}});
setAuthMode("login");
onAuthStateChanged(auth,user=>{
  currentUser=user;
  if(user){updateUser();showAuth(false);subscribeFeed();}
  else{if(unsubscribeFeed)unsubscribeFeed();posts=[];renderPosts();showAuth(true);}
});
