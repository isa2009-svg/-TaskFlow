import { firebaseConfig } from './firebase-config.mjs';
const $ = id => document.getElementById(id);
fetch('/api/status').then(r => r.json()).then(s => { $('server').textContent = `Hostname: ${s.hostname} | Redis: ${s.redis}`; }).catch(() => {});
if (firebaseConfig.projectId === 'YOUR_PROJECT_ID') {
  $('message').textContent = 'Firebase конфигурациясын firebase-config.mjs файлына енгізіңіз.';
  for (const id of ['signup','login','google']) $(id).disabled = true;
} else {
  const base = 'https://www.gstatic.com/firebasejs/11.10.0/';
  try {
    const {initializeApp} = await import(base+'firebase-app.js');
    const {getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, updateProfile} = await import(base+'firebase-auth.js');
    const {getFirestore, collection, addDoc, onSnapshot, doc, updateDoc, deleteDoc, serverTimestamp} = await import(base+'firebase-firestore.js');
    const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getFirestore(app), tasks = collection(db,'tasks');
    const safe = fn => async e => { e?.preventDefault(); $('message').textContent=''; try { await fn(); } catch(err) { $('message').textContent=err.message; } };
    $('signup').onclick=safe(async()=>{ const name=$('name').value.trim(); if(!name) throw Error('Аты-жөніңізді енгізіңіз'); const {user}=await createUserWithEmailAndPassword(auth,$('email').value,$('password').value); await updateProfile(user,{displayName:name}); showUser(user); });
    $('login').onclick=safe(()=>signInWithEmailAndPassword(auth,$('email').value,$('password').value));
    $('google').onclick=safe(()=>signInWithPopup(auth,new GoogleAuthProvider()));
    $('logout').onclick=safe(()=>signOut(auth));
    function showUser(user){ $('user').textContent=`${user.displayName || 'Пайдаланушы'} — ${user.email || ''}`; }
    let unsubscribe=()=>{};
    onAuthStateChanged(auth,user=>{
      unsubscribe(); $('tasks').replaceChildren(); $('auth').hidden=!!user; $('workspace').hidden=!user;
      if(!user) return; showUser(user);
      unsubscribe=onSnapshot(tasks,snapshot=>{
        $('tasks').replaceChildren();
        for(const item of snapshot.docs){
          const data=item.data(), li=document.createElement('li'); li.textContent=`${data.done?'✓':'○'} ${data.title} `;
          if(data.userId===user.uid){
            const toggle=document.createElement('button'); toggle.textContent=data.done?'Қайтару':'Аяқтау'; toggle.onclick=safe(()=>updateDoc(doc(db,'tasks',item.id),{done:!data.done}));
            const del=document.createElement('button'); del.textContent='Жою'; del.onclick=safe(()=>deleteDoc(doc(db,'tasks',item.id))); li.append(toggle,del);
          } $('tasks').append(li);
        }
      },err=>{$('message').textContent=err.message;});
    });
    $('taskForm').onsubmit=safe(async()=>{ const title=$('task').value.trim(); if(!title||!auth.currentUser) return; await addDoc(tasks,{title,done:false,userId:auth.currentUser.uid,createdAt:serverTimestamp()}); $('task').value=''; });
  } catch(err) { $('message').textContent=err.message; }
}
