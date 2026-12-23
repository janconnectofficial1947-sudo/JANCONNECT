const $ = (s)=>document.querySelector(s);
const $$ = (s)=>[...document.querySelectorAll(s)];
let currentUser = localStorage.getItem('janconnect_user') || '';
let posts = JSON.parse(localStorage.getItem('janconnect_posts') || 'null') || [
 {id:1,name:'अमित शर्मा',initials:'AS',time:'2 घंटे पहले',text:'आज की खूबसूरत सुबह और प्रकृति का यह नज़ारा मन को सुकून देता है। आप सभी का दिन शानदार हो! ❤️',likes:24,comments:5},
 {id:2,name:'पूजा कुमारी',initials:'PK',time:'कल',text:'अपने सपनों पर भरोसा रखिए। छोटी शुरुआत भी एक दिन बड़ी मंज़िल तक पहुंचाती है। ✨',likes:41,comments:8}
];
const people=[['अमित शर्मा','AS','फोटोग्राफी'],['रवि कुमार','RK','यात्रा प्रेमी'],['पूजा कुमारी','PK','कंटेंट क्रिएटर'],['नेहा कुमारी','NK','डिजाइनर']];
function toast(msg){let t=$('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2400)}
function setUser(name){currentUser=name;localStorage.setItem('janconnect_user',name);updateUser();$('#modal').classList.remove('show')}
function updateUser(){let name=currentUser||'बृजेश बैरवा';$('#sideName').textContent=name;$('#createName').textContent=name;$('#profileName').innerHTML=name+' <span class="verified">✓</span>';$('#welcomeName').textContent=name.split(' ')[0];$('#topAvatar').textContent=initials(name);$$('.side-user .avatar,.composer .avatar,.post-author .avatar,.profile-avatar').forEach(x=>x.textContent=initials(name))}
function initials(name){return name.split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase()||'BB'}
function showPage(page){$$('.page').forEach(p=>p.classList.remove('active'));$('#'+page+'Page').classList.add('active');$$('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));window.scrollTo({top:0,behavior:'smooth'});if(page==='profile')renderProfile()}
$$('[data-page]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));
$$('[data-goto]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.goto)));
function renderPosts(target='#feed',list=posts){$(target).innerHTML=list.map(p=>`<article class="card post-card"><div class="post-head"><div class="avatar">${p.initials||initials(p.name)}</div><div><b>${escapeHtml(p.name)}</b><small>${p.time} · 🌐 सार्वजनिक</small></div><button class="post-menu">•••</button></div><p class="post-text">${escapeHtml(p.text)}</p>${p.image?`<img class="post-image" src="${p.image}" alt="पोस्ट फोटो">`:''}<div class="post-actions"><button class="like-btn" data-id="${p.id}">♡ ${p.likes||0} पसंद</button><button class="comment-btn">▢ ${p.comments||0} टिप्पणी</button><button class="share-btn">↗ साझा करें</button></div></article>`).join('');$$('.like-btn').forEach(b=>b.onclick=()=>{let p=posts.find(x=>x.id==b.dataset.id);p.likes=(p.likes||0)+1;savePosts();renderPosts(target,list===posts?posts:list);});$$('.comment-btn').forEach(b=>b.onclick=()=>toast('टिप्पणी सुविधा अगले संस्करण में जोड़ी जाएगी।'));$$('.share-btn').forEach(b=>b.onclick=()=>toast('शेयर सुविधा अगले संस्करण में जोड़ी जाएगी।'))}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function savePosts(){localStorage.setItem('janconnect_posts',JSON.stringify(posts));$('#postCount').textContent=posts.filter(p=>p.name===currentUser).length}
function renderProfile(){renderPosts('#profileFeed',posts.filter(p=>p.name===currentUser));$('#postCount').textContent=posts.filter(p=>p.name===currentUser).length}
$('#postForm').addEventListener('submit',e=>{e.preventDefault();let text=$('#postText').value.trim();if(!text)return;let image=$('#postImage').files[0];const add=(src)=>{posts.unshift({id:Date.now(),name:currentUser||'बृजेश बैरवा',initials:initials(currentUser||'बृजेश बैरवा'),time:'अभी-अभी',text,likes:0,comments:0,image:src});savePosts();renderPosts();$('#postForm').reset();$('#imagePreview').innerHTML='';$('#fileName').textContent='अभी कोई फोटो नहीं चुनी';showPage('home');toast('आपकी पोस्ट प्रकाशित हो गई!')};if(image){let r=new FileReader();r.onload=()=>add(r.result);r.readAsDataURL(image)}else add(null)});
$('#postImage').addEventListener('change',e=>{let f=e.target.files[0];$('#fileName').textContent=f?f.name:'अभी कोई फोटो नहीं चुनी';if(f){let r=new FileReader();r.onload=()=>$('#imagePreview').innerHTML=`<img src="${r.result}" alt="फोटो प्रीव्यू">`;r.readAsDataURL(f)}});
function personRow(p,action='जुड़ें'){return `<div class="friend-row"><div class="avatar">${p[1]}</div><div><b>${p[0]}</b><small>${p[2]}</small></div><button>${action}</button></div>`}
$('#friendsList').innerHTML=[people[0],people[1],people[2]].map(p=>personRow(p,'मैसेज')).join('');
$('#friendSuggestions').innerHTML=people.slice(1).map(p=>personRow(p)).join('');
$('#suggestedPeople').innerHTML=people.map(p=>`<div class="card suggestion"><div class="avatar">${p[1]}</div><b>${p[0]}</b><small>${p[2]}</small><button class="connect-btn">＋ जुड़ें</button></div>`).join('');
$$('.connect-btn,.friend-row button,.follow').forEach(b=>b.addEventListener('click',()=>{b.textContent='✓ अनुरोध भेजा';b.disabled=true;toast('कनेक्शन अनुरोध भेजा गया (डेमो)।')}));
$('#editProfile').onclick=()=>{let n=prompt('अपना नाम बदलें:',currentUser||'बृजेश बैरवा');if(n&&n.trim()){setUser(n.trim());toast('प्रोफाइल नाम अपडेट हुआ।')}};
$('#logoutBtn').onclick=()=>{localStorage.removeItem('janconnect_user');currentUser='';$('#modal').classList.add('show')};
$('#closeModal').onclick=()=>{if(currentUser)$('#modal').classList.remove('show')};
$('#authForm').onsubmit=e=>{e.preventDefault();let n=$('#authName').value.trim();if(n)setUser(n)};
$('#notifications').onclick=()=>toast('अभी कोई नई सूचना नहीं है।');
$('#globalSearch').addEventListener('keydown',e=>{if(e.key==='Enter'){showPage('explore');toast('खोज सुविधा का अगला चरण जल्द आएगा।')}});
if(!currentUser){$('#modal').classList.add('show');$('#authName').value='बृजेश बैरवा'}else updateUser();
updateUser();renderPosts();savePosts();
