import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut, updateProfile, deleteUser
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  getFirestore, doc, setDoc, collection, addDoc, query,
orderBy, onSnapshot, serverTimestamp, getDoc, getDocs,
deleteDoc, where, writeBatch, runTransaction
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

const supabase = createClient("https://ghtwavuotzivqyoskmcd.supabase.co", "sb_publishable_tmXVOovUM6gHGLyLvZFsvw_8P9IB98F", {
  accessToken: async () => (await auth.currentUser?.getIdToken(false)) ?? null
});
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = (s)=>document.querySelector(s);
const $$ = (s)=>[...document.querySelectorAll(s)];
let currentUser = null;
let posts = [];
let unsubscribeFeed = null;
let authMode = "login";

function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2800)}
function initials(name="JANCONNECT"){return name.trim().split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase()||"JC"}
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function showAuth(show=true){$("#modal").classList.toggle("show",show)}
function validateUsername(username){
  return /^[a-z0-9_]{3,20}$/.test(username);
}
function createJanconnectId(uid){
  return "JC-"+uid.replace(/-/g,"").toUpperCase();
}

function setAuthMode(mode){
  authMode=mode;
  const signup=mode==="signup";
  $("#authTitle").textContent=signup?"JANCONNECT पर नया अकाउंट बनाएं":"JANCONNECT में आपका स्वागत है";
  $("#authSubtitle").textContent=signup?"अपनी पहचान बनाएं और समुदाय से जुड़ें।":"अपने JANCONNECT अकाउंट में लॉगिन करें।";
  $("#nameField").style.display=signup?"block":"none";
  $("#usernameField").style.display=signup?"block":"none";
$("#authUsername").required=signup;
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
  $$(".side-user .avatar,.composer .avatar,.post-author .avatar,.profile-avatar").forEach(x=>{if(currentUser.photoURL){x.textContent="";x.style.backgroundImage=`url("${currentUser.photoURL}")`;x.style.backgroundSize="cover";x.style.backgroundPosition="center";}else{x.textContent=initials(name)}});
  $("#logoutBtn").textContent="लॉग आउट";
  
  getDoc(doc(db,"users",currentUser.uid)).then(snap=>{
    const data=snap.data()||{};

    $("#profileUsername").textContent=
      data.username ? "@"+data.username : "@username";

    $("#janconnectId").textContent=
      data.janconnectId
        ? "JANCONNECT ID: "+data.janconnectId
        : "JANCONNECT ID: अभी उपलब्ध नहीं";

    const cover=data.coverPhotoURL;

    if(cover){
      $("#profileCover").style.backgroundImage=
        `linear-gradient(#0002,#0002),url("${cover}")`;
      $("#profileCover").style.backgroundSize="cover";
      $("#profileCover").style.backgroundPosition="center";
    }
  }).catch(err=>console.error("Profile data load error:",err));
  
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
$("#topAvatar").addEventListener("click",()=>{
  showPage("profile");
});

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
    ${p.text?`<p class="post-text">${escapeHtml(p.text)}</p>`:""}
    ${p.mediaUrl?(p.mediaType==="video"?`<video class="post-media" controls playsinline preload="metadata" src="${escapeHtml(p.mediaUrl)}"></video>`:`<img class="post-media" loading="lazy" src="${escapeHtml(p.mediaUrl)}" alt="पोस्ट फोटो">`):""}
    <div class="post-actions"><button class="like-btn" type="button" data-id="${escapeHtml(p.id)}">♡ पसंद <span class="like-count">…</span></button><button class="comment-btn" type="button" data-id="${escapeHtml(p.id)}">▢ टिप्पणी <span class="comment-count">…</span></button><button class="share-btn" type="button" data-id="${escapeHtml(p.id)}">↗ साझा करें</button></div>
  </article>`;
}
async function refreshPostCounts(card, postId){
  try{
    const [likesSnap,commentsSnap,ownLike]=await Promise.all([
      getDocs(collection(db,"posts",postId,"likes")),
      getDocs(collection(db,"posts",postId,"comments")),
      currentUser?getDoc(doc(db,"posts",postId,"likes",currentUser.uid)):Promise.resolve(null)
    ]);
    const likeCount=card.querySelector(".like-count"),commentCount=card.querySelector(".comment-count"),likeBtn=card.querySelector(".like-btn");
    if(likeCount)likeCount.textContent=String(likesSnap.size);
    if(commentCount)commentCount.textContent=String(commentsSnap.size);
    if(likeBtn&&ownLike?.exists())likeBtn.classList.add("liked");
  }catch(err){console.error("Post count load failed",err);}
}
function renderPosts(target="#feed",list=posts){
  const el=$(target); if(!el)return;
  el.innerHTML=list.length?list.map(postCard).join(""):'<div class="card post-card"><p class="muted">अभी कोई वास्तविक पोस्ट नहीं है। पहली पोस्ट आप बनाएं!</p></div>';
  el.querySelectorAll(".post-card .like-btn").forEach(b=>b.onclick=async()=>{
    if(!currentUser){showAuth(true);return}
    const card=b.closest(".post-card"),ref=doc(db,"posts",b.dataset.id,"likes",currentUser.uid);
    b.disabled=true;
    try{
      const snap=await getDoc(ref);
      if(snap.exists())await deleteDoc(ref);else await setDoc(ref,{uid:currentUser.uid,createdAt:serverTimestamp()});
      await refreshPostCounts(card,b.dataset.id);
    }catch(e){console.error(e);toast("लाइक नहीं हो पाया। Firestore Rules जांचें।")}
    finally{b.disabled=false}
  });
  
el.querySelectorAll(".post-card .comment-btn").forEach(b=>b.onclick=()=>{
  if(!currentUser){showAuth(true);return;}

  const card=b.closest(".post-card");
  const postId=b.dataset.id;

  let panel=card.querySelector(".comments-panel");

  if(panel){
    panel.remove();
    return;
  }

  panel=document.createElement("div");
  panel.className="comments-panel";
  panel.style.cssText="padding:14px;border-top:1px solid #ddd;margin-top:10px;";
  panel.innerHTML=`
    <h3>सभी टिप्पणियाँ</h3>
    <div class="comments-list">लोड हो रही हैं...</div>
    <form class="comment-form" style="display:flex;gap:8px;margin-top:12px;">
      <input class="comment-input" placeholder="अपनी टिप्पणी लिखें..." required
        style="flex:1;min-width:0;padding:10px;border:1px solid #ccc;border-radius:20px;">
      <button type="submit" style="padding:8px 14px;border:0;border-radius:20px;">
        भेजें
      </button>
    </form>
  `;

  card.appendChild(panel);

  const list=panel.querySelector(".comments-list");
  const commentQuery=query(
    collection(db,"posts",postId,"comments"),
    orderBy("createdAt","asc")
  );

  const stop=onSnapshot(commentQuery,snap=>{
    if(snap.empty){
      list.innerHTML="<p>अभी कोई टिप्पणी नहीं है।</p>";
      return;
    }

    list.innerHTML=snap.docs.map(d=>{
      const c=d.data();
      return `<div style="padding:9px 0;border-bottom:1px solid #eee;">
        <b>${escapeHtml(c.authorName||"JANCONNECT यूजर")}</b>
        <p>${escapeHtml(c.text||"")}</p>
        <small>${escapeHtml(formatTime(c.createdAt))}</small>
      </div>`;
    }).join("");
  },err=>{
    console.error(err);
    list.textContent="टिप्पणियाँ लोड नहीं हो पाईं।";
  });

  panel.querySelector(".comment-form").onsubmit=async e=>{
    e.preventDefault();
    const input=panel.querySelector(".comment-input");
    const message=input.value.trim();
    if(!message)return;

    const send=panel.querySelector("button");
    send.disabled=true;

    try{
      await addDoc(collection(db,"posts",postId,"comments"),{
        uid:currentUser.uid,
        authorName:currentUser.displayName||currentUser.email,
        text:message,
        createdAt:serverTimestamp()
      });
      input.value="";
      toast("टिप्पणी प्रकाशित हो गई।");
      await refreshPostCounts(card,postId);
    }catch(err){
      console.error(err);
      toast("टिप्पणी नहीं जुड़ पाई।");
    }finally{
      send.disabled=false;
    }
  };

  panel.addEventListener("remove",stop);
});

el.querySelectorAll(".post-card .share-btn").forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(location.href);toast("वेबसाइट लिंक कॉपी हो गया।")}catch{toast("अपना वेबसाइट लिंक दोस्तों के साथ साझा करें।")}});
  el.querySelectorAll(".post-card").forEach(card=>{const b=card.querySelector(".like-btn");if(b)refreshPostCounts(card,b.dataset.id)});
}
function renderProfile(){
  if(!currentUser)return;
  const mine=posts.filter(p=>p.authorId===currentUser.uid);
  renderPosts("#profileFeed",mine);
  $("#postCount").textContent=String(mine.length);
}
let activeFeed = "following";

function setActiveFeed(type){
  activeFeed = type;

  $$(".feed-tab").forEach(btn=>{
    btn.classList.toggle("active",btn.dataset.feed===type);
  });

  $("#followingFeed").style.display =
    type==="following" ? "" : "none";

  $("#recommendedFeed").style.display =
    type==="recommended" ? "" : "none";
}

$$(".feed-tab").forEach(btn=>{
  btn.addEventListener("click",()=>{
    setActiveFeed(btn.dataset.feed);
  });
});

async function subscribeFeed(){
  if(unsubscribeFeed)unsubscribeFeed();

  try{
    const uid=currentUser.uid;

    const followsSnap=await getDocs(query(
      collection(db,"follows"),
      where("followerId","==",uid)
    ));

    const followingIds=new Set([
      uid,
      ...followsSnap.docs.map(d=>d.data().followingId)
    ]);

    const q=query(
      collection(db,"posts"),
      orderBy("createdAt","desc")
    );

    unsubscribeFeed=onSnapshot(q,snap=>{
      posts=snap.docs.map(d=>({
        id:d.id,
        ...d.data()
      }));

      const followingPosts=posts.filter(p=>
        followingIds.has(p.authorId)
      );

      const recommendedPosts=posts.filter(p=>
        !followingIds.has(p.authorId)
      );

      renderPosts("#followingFeed",followingPosts);
      renderPosts("#recommendedFeed",recommendedPosts);

      renderProfile();

    },err=>{
      console.error(err);
      toast("पोस्ट लोड नहीं हुईं। Firestore Rules जांचें।");
    });

  }catch(err){
    console.error(err);
    toast("फीड लोड नहीं हुई।");
  }
}
async function loadPeople(){
  if(!currentUser)return;

  try{
    const uid=currentUser.uid;

    const [usersSnap,sentSnap,receivedSnap,friendsSentSnap,friendsReceivedSnap,followsSnap]=await Promise.all([
  getDocs(collection(db,"users")),
  getDocs(query(collection(db,"friendRequests"),where("senderId","==",uid))),
  getDocs(query(collection(db,"friendRequests"),where("receiverId","==",uid))),
  getDocs(query(collection(db,"friendships"),where("senderId","==",uid))),
  getDocs(query(collection(db,"friendships"),where("receiverId","==",uid))),
  getDocs(query(collection(db,"follows"),where("followerId","==",uid)))
]);

    const users=usersSnap.docs.map(d=>({uid:d.id,...d.data()}))
      .filter(u=>u.uid!==uid);

    const sent=sentSnap.docs.map(d=>({id:d.id,...d.data()}));
    const received=receivedSnap.docs.map(d=>({id:d.id,...d.data()}));
    const friendships=[...friendsSentSnap.docs,...friendsReceivedSnap.docs]
      .map(d=>({id:d.id,...d.data()}));

    const friendIds=new Set(friendships.map(f=>
      f.senderId===uid?f.receiverId:f.senderId
    ));
   
    const followingIds=new Set(
  followsSnap.docs.map(d=>d.data().followingId)
);

    const pendingSent=new Set(sent.filter(r=>r.status==="pending").map(r=>r.receiverId));
    const pendingReceived=new Set(received.filter(r=>r.status==="pending").map(r=>r.senderId));

    const avatar=(u)=>{
      const name=escapeHtml(u.displayName||"JANCONNECT यूजर");
      return u.photoURL
        ? `<div class="avatar"><img src="${escapeHtml(u.photoURL)}" alt="${name}" style="width:100%;height:100%;object-fit:cover;border-radius:50%"></div>`
        : `<div class="avatar">${escapeHtml(initials(u.displayName||"JC"))}</div>`;
    };

    $("#suggestedPeople").innerHTML=users.map(u=>{
      let button="＋ जुड़ें";
      let action="send";

      if(friendIds.has(u.uid)){
        button="दोस्त हैं";
        action="none";
      }else if(pendingSent.has(u.uid)){
        button="रिक्वेस्ट भेजी";
        action="none";
      }else if(pendingReceived.has(u.uid)){
        button="रिक्वेस्ट आई है";
        action="none";
      }

      return `<div class="card suggestion">
        ${avatar(u)}
        <b>${escapeHtml(u.displayName||"JANCONNECT यूजर")}</b>
        <small>JANCONNECT सदस्य</small>
        <button class="connect-btn" data-action="${action}" data-uid="${escapeHtml(u.uid)}" type="button">${button}</button>

<button class="follow-btn" data-follow-uid="${escapeHtml(u.uid)}" type="button">
  ${followingIds.has(u.uid)?"Following":"＋ Follow"}
</button>
         </div>`;
    }).join("")||"<p>अभी कोई दूसरा रजिस्टर्ड यूजर नहीं है।</p>";

    const incoming=received.filter(r=>r.status==="pending");
    $("#friendSuggestions").innerHTML=incoming.map(r=>{
      const person=usersSnap.docs.find(d=>d.id===r.senderId);
      const u=person?{uid:person.id,...person.data()}:{displayName:r.senderName||"JANCONNECT यूजर"};
      return `<div class="friend-row">
        ${avatar(u)}
        <div><b>${escapeHtml(u.displayName||"JANCONNECT यूजर")}</b><small>फ्रेंड रिक्वेस्ट</small></div>
        <button data-action="accept" data-id="${escapeHtml(r.id)}" type="button">स्वीकार करें</button>
        <button data-action="reject" data-id="${escapeHtml(r.id)}" type="button">अस्वीकार</button>
      </div>`;
    }).join("")||"<p>अभी कोई नई फ्रेंड रिक्वेस्ट नहीं है।</p>";

    const friends=friendships.map(f=>{
      const friendId=f.senderId===uid?f.receiverId:f.senderId;
      const person=usersSnap.docs.find(d=>d.id===friendId);
      return person?{uid:person.id,...person.data()}:{uid:friendId,displayName:"JANCONNECT यूजर"};
    });

    $("#friendsList").innerHTML=friends.map(u=>`
  <div class="friend-row">
    ${avatar(u)}
    <div>
      <b>${escapeHtml(u.displayName||"JANCONNECT यूजर")}</b>
      <small>आपके दोस्त</small>
    </div>
    <button type="button"
      class="open-chat"
      data-uid="${escapeHtml(u.uid)}"
      data-name="${escapeHtml(u.displayName||"JANCONNECT यूजर")}">
      मैसेज करें
    </button>
  </div>
`).join("")||"<p>अभी आपके कोई दोस्त नहीं हैं।</p>";

  }catch(err){
    console.error("Friend system error:",err);
    toast("यूजर सूची लोड नहीं हुई। कृपया दोबारा कोशिश करें।");
  }
}

async function handleFriendAction(action,id){
  if(!currentUser)return;

  try{
    if(action==="send"){
      const receiverId=id;
      const users=await getDocs(collection(db,"users"));
      const receiver=users.docs.find(d=>d.id===receiverId);
      const senderName=currentUser.displayName||"JANCONNECT यूजर";
      const receiverName=receiver?.data().displayName||"JANCONNECT यूजर";

      await addDoc(collection(db,"friendRequests"),{
        senderId:currentUser.uid,
        senderName,
        receiverId,
        receiverName,
        status:"pending",
        createdAt:serverTimestamp()
      });

      toast("फ्रेंड रिक्वेस्ट भेज दी गई!");
    }

    if(action==="accept"){
      const requests=await getDoc(doc(db,"friendRequests",id));
      if(!requests.exists())throw new Error("रिक्वेस्ट नहीं मिली।");

      const request=requests.data();
      const batch=writeBatch(db);

      batch.update(doc(db,"friendRequests",id),{
        status:"accepted",
        updatedAt:serverTimestamp()
      });

      batch.set(doc(db,"friendships",id),{
        senderId:request.senderId,
        receiverId:request.receiverId,
        createdAt:serverTimestamp()
      });

      await batch.commit();
      toast("फ्रेंड रिक्वेस्ट स्वीकार हो गई!");
    }

    if(action==="reject"){
      await setDoc(doc(db,"friendRequests",id),{
        status:"rejected",
        updatedAt:serverTimestamp()
      },{merge:true});

      toast("फ्रेंड रिक्वेस्ट अस्वीकार कर दी गई।");
    }

    await loadPeople();

  }catch(err){
    console.error(err);
    toast(err.message||"यह काम पूरा नहीं हो पाया।");
  }
}

$("#suggestedPeople").addEventListener("click",async e=>{
  const followBtn=e.target.closest(".follow-btn");

  if(followBtn){
    if(!currentUser){
      showAuth(true);
      return;
    }

    const targetId=followBtn.dataset.followUid;
    const followId=currentUser.uid+"_"+targetId;
    const followRef=doc(db,"follows",followId);

    followBtn.disabled=true;

    try{
      const snap=await getDoc(followRef);

      if(snap.exists()){
        await deleteDoc(followRef);
        toast("अब आप इस यूजर को Follow नहीं कर रहे हैं।");
      }else{
        await setDoc(followRef,{
          followerId:currentUser.uid,
          followingId:targetId,
          createdAt:serverTimestamp()
        });
        toast("यूजर को Follow कर लिया!");
      }

      await loadPeople();
    }catch(err){
      console.error(err);
      toast("Follow अपडेट नहीं हो पाया।");
    }finally{
      followBtn.disabled=false;
    }

    return;
  }

  const btn=e.target.closest("button[data-action]");

  if(btn&&btn.dataset.action!=="none"){
    handleFriendAction(btn.dataset.action,btn.dataset.uid);
  }
});

$("#friendSuggestions").addEventListener("click",e=>{
  const btn=e.target.closest("button[data-action]");
  if(btn){
    handleFriendAction(btn.dataset.action,btn.dataset.id);
  }
});
let activeChatId = null;
let activeChatFriend = null;
let unsubscribeChat = null;

$("#friendsList").addEventListener("click",async e=>{
  const btn=e.target.closest(".open-chat");
  if(!btn)return;

  if(!currentUser)return;

  try{
    const friendId=btn.dataset.uid;
    const friendName=btn.dataset.name;

    const participants=[currentUser.uid,friendId].sort();
    const conversationId=participants.join("_");

    const conversationRef=doc(db,"conversations",conversationId);
    const conversationSnap=await getDoc(conversationRef);

    if(!conversationSnap.exists()){
      await setDoc(conversationRef,{
        participantIds:participants,
        createdAt:serverTimestamp()
      });
    }

    activeChatId=conversationId;
    activeChatFriend=friendId;

    $("#chatTitle").textContent=friendName+" से बातचीत";
    $("#chatBox").style.display="block";
    showPage("friends");

    if(unsubscribeChat)unsubscribeChat();

    const messagesQuery=query(
      collection(db,"conversations",conversationId,"messages"),
      orderBy("createdAt","asc")
    );

    unsubscribeChat=onSnapshot(messagesQuery,snapshot=>{
      const messages=snapshot.docs.map(d=>d.data());

      $("#chatMessages").innerHTML=messages.map(m=>{
        const mine=m.senderId===currentUser.uid;
        const time=m.createdAt?.toDate
          ? m.createdAt.toDate().toLocaleString("hi-IN")
          : "";

        
const mediaHtml = m.mediaUrl
  ? (m.mediaType === "video"
      ? `<video src="${escapeHtml(m.mediaUrl)}" controls style="display:block;max-width:100%;max-height:250px;border-radius:10px;margin-top:8px;"></video>`
      : `<img src="${escapeHtml(m.mediaUrl)}" alt="फोटो" style="display:block;max-width:100%;max-height:250px;border-radius:10px;margin-top:8px;">`)
  : "";

return `<div style="text-align:${mine?"right":"left"};margin:10px 0;">
  <div style="display:inline-block;background:${mine?"#d9fdd3":"#eeeeee"};color:#222;padding:10px 14px;border-radius:12px;max-width:80%;overflow-wrap:anywhere;">
    ${escapeHtml(m.text)}
    ${mediaHtml}
    <small style="display:block;font-size:10px;margin-top:5px;">${escapeHtml(time)}</small>
  </div>
</div>`;
        
      }).join("")||"<p class='muted'>अभी कोई मैसेज नहीं है। बातचीत शुरू करें।</p>";

      $("#chatMessages").scrollTop=$("#chatMessages").scrollHeight;
    },err=>{
      console.error(err);
      toast("चैट लोड नहीं हुई।");
    });

  }catch(err){
    console.error(err);
    toast("चैट खोलने में समस्या हुई।");
  }
});


$("#chatMediaBtn").addEventListener("click",()=>{
  $("#chatMediaInput").click();
});

$("#chatForm").addEventListener("submit",async e=>{
  e.preventDefault();
  if(!currentUser||!activeChatId)return;

  const text=$("#chatInput").value.trim();
  const file=$("#chatMediaInput").files[0];

  if(!text&&!file)return;

  const btn=$("#chatForm button[type=submit]");
  btn.disabled=true;

  try{
    let media=null;

    if(file){
      media=await uploadMedia(file,"chat");
    }

    await addDoc(collection(db,"conversations",activeChatId,"messages"),{
      senderId:currentUser.uid,
      text:text||"📎 मीडिया",
      mediaUrl:media?.url||null,
      mediaType:media?.type||null,
      createdAt:serverTimestamp()
    });

    $("#chatInput").value="";
    $("#chatMediaInput").value="";
    toast("मैसेज भेज दिया गया!");
  }catch(err){
    console.error(err);
    toast(err.message||"मैसेज नहीं भेजा गया।");
  }finally{
    btn.disabled=false;
  }
});


$("#closeChat").onclick=()=>{
  $("#chatBox").style.display="none";
  activeChatId=null;
  activeChatFriend=null;

  if(unsubscribeChat){
    unsubscribeChat();
    unsubscribeChat=null;
  }
};
async function uploadMedia(file,folder){
  if(!currentUser)throw new Error("पहले लॉगिन करें।");
  if(!file) return null;
  const allowed=file.type.startsWith("image/")||file.type.startsWith("video/");
  if(!allowed)throw new Error("केवल फोटो या वीडियो चुनें।");
  const max=file.type.startsWith("video/")?50:15;
  if(file.size>max*1024*1024)throw new Error(`फाइल ${max} MB से छोटी होनी चाहिए।`);
  const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
  const path=`${currentUser.uid}/${folder}/${Date.now()}_${safeName}`;
  const {error}=await supabase.storage.from("janconnect-media").upload(path,file,{upsert:false,contentType:file.type});
  if(error)throw error;
  const {data}=supabase.storage.from("janconnect-media").getPublicUrl(path);
  return {url:data.publicUrl,type:file.type.startsWith("video/")?"video":"image"};
}
$("#postImage").addEventListener("change",e=>{const f=e.target.files[0];$("#fileName").textContent=f?f.name:"अभी कोई फोटो या वीडियो नहीं चुना";$("#imagePreview").innerHTML="";if(f){const url=URL.createObjectURL(f);$("#imagePreview").innerHTML=f.type.startsWith("video/")?`<video controls playsinline src="${url}" class="post-media"></video>`:`<img src="${url}" class="post-media" alt="चुनी गई फोटो">`;}});

// PROFILE PHOTO UPLOAD
$("#profilePhoto").addEventListener("change",async e=>{
  const f=e.target.files[0];
  if(!f)return;

  if(!currentUser){
    toast("पहले लॉगिन करें।");
    e.target.value="";
    return;
  }

  try{
    if(!f.type.startsWith("image/")){
      throw new Error("कृपया केवल फोटो चुनें।");
    }

    const media=await uploadMedia(f,"profile");

    await updateProfile(currentUser,{
      photoURL:media.url
    });

    await setDoc(doc(db,"users",currentUser.uid),{
      photoURL:media.url,
      updatedAt:serverTimestamp()
    },{merge:true});

    $$(".profile-avatar,.side-user .avatar,.composer .avatar,.post-author .avatar").forEach(x=>{
      x.textContent="";
      x.style.backgroundImage=`url("${media.url}")`;
      x.style.backgroundSize="cover";
      x.style.backgroundPosition="center";
    });

    $("#topAvatar").style.backgroundImage=`url("${media.url}")`;
    $("#topAvatar").style.backgroundSize="cover";

    toast("प्रोफाइल फोटो अपडेट हो गई!");
  }catch(err){
    console.error(err);
    toast(err.message||"फोटो अपलोड नहीं हुई।");
  }finally{
    e.target.value="";
  }
});

// COVER PHOTO UPLOAD
$("#coverPhoto").addEventListener("change",async e=>{
  const f=e.target.files[0];
  if(!f)return;

  if(!currentUser){
    toast("पहले लॉगिन करें।");
    e.target.value="";
    return;
  }

  try{
    if(!f.type.startsWith("image/")){
      throw new Error("कृपया केवल फोटो चुनें।");
    }

    const media=await uploadMedia(f,"cover");

    await setDoc(doc(db,"users",currentUser.uid),{
      coverPhotoURL:media.url,
      updatedAt:serverTimestamp()
    },{merge:true});

    $("#profileCover").style.backgroundImage=
      `linear-gradient(#0002,#0002),url("${media.url}")`;

    $("#profileCover").style.backgroundSize="cover";
    $("#profileCover").style.backgroundPosition="center";

    toast("कवर फोटो अपडेट हो गई!");
  }catch(err){
    console.error(err);
    toast(err.message||"कवर फोटो अपलोड नहीं हुई।");
  }finally{
    e.target.value="";
  }
});

  const f=e.target.files[0];if(!f)return;try{const media=await uploadMedia(f,"profile");await updateProfile(currentUser,{photoURL:media.url});await setDoc(doc(db,"users",currentUser.uid),{photoURL:media.url,updatedAt:serverTimestamp()},{merge:true});$$(".profile-avatar,.side-user .avatar,.composer .avatar,.post-author .avatar").forEach(x=>{x.textContent="";x.style.backgroundImage=`url("${media.url}")`;x.style.backgroundSize="cover";x.style.backgroundPosition="center"});toast("प्रोफाइल फोटो अपडेट हो गई।")}catch(err){console.error(err);toast(err.message||"फोटो अपलोड नहीं हुई।")}finally{e.target.value=""}});
$("#postForm").addEventListener("submit",async e=>{
  e.preventDefault();
  if(!currentUser){showAuth(true);return}
  const text=$("#postText").value.trim(); const file=$("#postImage").files[0]; if(!text&&!file){toast("पोस्ट में टेक्स्ट या फोटो/वीडियो जोड़ें।");return}
  const btn=$("#postForm button[type=submit]");btn.disabled=true;btn.textContent="प्रकाशित हो रही है...";
  try{
    const media= file ? await uploadMedia(file,"posts") : null;
    await addDoc(collection(db,"posts"),{authorId:currentUser.uid,authorName:currentUser.displayName||currentUser.email.split("@")[0],text,mediaUrl:media?.url||"",mediaType:media?.type||"",createdAt:serverTimestamp()});
    $("#postForm").reset();$("#imagePreview").innerHTML="";$("#fileName").textContent="अभी कोई फोटो या वीडियो नहीं चुना";showPage("home");toast("आपकी पोस्ट ऑनलाइन प्रकाशित हो गई!");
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
  const username=$("#authUsername").value.trim().toLowerCase();
  const btn=$("#authSubmit");btn.disabled=true;
  try{
    
if(authMode==="signup"){
  if(name.length<2)throw new Error("कृपया अपना पूरा नाम लिखें।");

  if(!validateUsername(username)){
  throw new Error("Username 3–20 अक्षरों का होना चाहिए। केवल छोटे अंग्रेजी अक्षर, नंबर और अंडरस्कोर (_) इस्तेमाल करें।");
  }

  const cred=await createUserWithEmailAndPassword(auth,email,password);

  try{
    const janconnectId=createJanconnectId(cred.user.uid);

    await updateProfile(cred.user,{displayName:name});

    await runTransaction(db,async(transaction)=>{
      const usernameRef=doc(db,"usernames",username);
      const usernameSnap=await transaction.get(usernameRef);

      if(usernameSnap.exists()){
        throw new Error("यह Username पहले से किसी ने ले रखा है। दूसरा Username चुनें।");
      }

      const userRef=doc(db,"users",cred.user.uid);

      transaction.set(usernameRef,{
        uid:cred.user.uid,
        username:username,
        createdAt:serverTimestamp()
      });

      transaction.set(userRef,{
        uid:cred.user.uid,
        displayName:name,
        email:cred.user.email,
        username:username,
        janconnectId:janconnectId,
        createdAt:serverTimestamp()
      });
    });

    toast("JANCONNECT अकाउंट बन गया!");

    }catch(error){
    try{
      await deleteUser(cred.user);
    }catch(cleanupError){
      console.error("Account cleanup error:",cleanupError);
    }
    throw error;
  }

}else{
  await signInWithEmailAndPassword(auth,email,password);
  toast("JANCONNECT में आपका स्वागत है!");
}
showAuth(false);
$("#authForm").reset();
setAuthMode("login");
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
  if(user){
    updateUser();
    showAuth(false);
    subscribeFeed();
    loadPeople();
  }
  else{
    if(unsubscribeFeed)unsubscribeFeed();
    posts=[];
    renderPosts();
    $("#friendsList").innerHTML="";
    $("#friendSuggestions").innerHTML="";
    $("#suggestedPeople").innerHTML="";
    showAuth(true);
  }
});
