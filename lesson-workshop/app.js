const $=s=>document.querySelector(s);
const P={home:'M3 11l9-8 9 8M5 10v11h14V10',play:'M7 4l13 8-13 8z',cube:'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',star:'M12 3l3 6 6 1-4.500 4.500 1 6.500-5.500-3-5.500 3 1-6.500L3 10l6-1z',user:'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-8 15-8 16 0',plus:'M12 5v14M5 12h14',check:'M4 13l5 5L20 6',lock:'M6 11h12v10H6zM8 11V7a4 4 0 018 0v4'};
const icon=n=>{const s=document.createElement('span');s.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;return s.firstChild};
const h=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(k=>k!=null));return e};
const btn=(label,fn,ic,cls='')=>h('button',{onclick:fn,className:cls},ic?icon(ic):null,label);
const card=(...k)=>h('div',{className:'card glass'},...k);

const starter=['Build a house with walls and a door','Make a bridge from anchored parts','Group your parts into one model','Build a snowman with balls and cylinders','Make an obby with five jumps','Design a Christmas tree with wedges'];
let S={tasks:[],bonus:[]},lessons=[],subs=[],pick=null,db,tabNow='home',unlocked=false,canSave=true;
try{S=JSON.parse(localStorage.lw2)||S}catch{}
const keep=()=>{try{localStorage.lw2=JSON.stringify(S)}catch{canSave=false}};
const ready=new Promise(r=>{try{const q=indexedDB.open('lessons',1);q.onupgradeneeded=()=>q.result.createObjectStore('v',{keyPath:'id'});q.onsuccess=()=>{db=q.result;r()};q.onerror=()=>r()}catch{r()}});
const store=fn=>new Promise(r=>{try{const t=db.transaction('v','readwrite');fn(t.objectStore('v'));t.oncomplete=()=>r();t.onabort=t.onerror=()=>{canSave=false;r()}}catch{canSave=false;r()}});
const put=o=>store(s=>s.put(o));
const points=()=>lessons.reduce((a,l)=>a+(l.done?10:0)+(l.feel==='yes'?15:0),0)+S.tasks.reduce((a,t)=>a+(t.d?t.p??20:0),0)+S.bonus.reduce((a,b)=>a+b.p,0);
function toast(m){const t=$('#toast');t.textContent=m;t.className='';void t.offsetWidth;t.className='go';const d=$('dialog[open]');(d||document.body).append(t)}
const score=()=>$('#score').replaceChildren(icon('star'),points()+' points');

const dlg=$('dialog');
function showWin(...k){dlg.replaceChildren(...k);if(!dlg.open)dlg.showModal()}
function shut(){dlg.close()}
dlg.onclose=()=>{const v=dlg.querySelector('video');if(v){v.pause();URL.revokeObjectURL(v.src)}document.body.append($('#toast'));dlg.replaceChildren();render()};
function ask(title,value,done){const i=h('input',{value,maxLength:80,ariaLabel:title});const ok=()=>{const t=i.value.trim();if(t){done(t);shut()}};i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ok()}};
showWin(h('h2',{textContent:title}),i,h('div',{className:'row'},btn('Save',ok,'check','main'),btn('Cancel',shut)))}

const FEEL={yes:'I understand',part:'Almost there',no:'I need help'};
function watch(l){const v=h('video',{controls:true,autoplay:true,playsInline:true,src:URL.createObjectURL(l.blob)}),err=h('p',{role:'alert'});
v.onerror=()=>err.textContent='This format will not play here. Try an MP4 or WebM copy.';
v.onended=()=>{if(!l.done){l.done=true;put(l);score();toast('Lesson finished, plus 10 points')}};
const note=h('textarea',{value:l.note||'',placeholder:'Jepthah, what was tricky or fun?',ariaLabel:'Note to Morgan',oninput:()=>{l.note=note.value},onchange:()=>put(l)});
const picks=h('div',{className:'row'});const draw=()=>picks.replaceChildren(...Object.entries(FEEL).map(([k,t])=>btn(t,()=>{const gain=k==='yes'&&l.feel!=='yes';l.feel=k;put(l);draw();score();toast(gain?'Great job Jepthah, plus 15 points':'Saved for Morgan to see')},null,l.feel===k?'on':'')));draw();
showWin(h('h2',{textContent:l.name}),v,err,h('h3',{textContent:'Did you understand it?'}),picks,note,h('div',{className:'row'},btn('Save and close',()=>{l.note=note.value;put(l);shut()},'check','main')))}

let queue=[];
function next(){const f=queue.shift();if(!f)return;ask('Name your lesson',f.name.replace(/\.[^.]+$/,''),n=>{const l={id:Date.now()+Math.random(),name:n,blob:f,done:false};lessons.push(l);put(l).then(render);toast('Lesson added')});dlg.addEventListener('close',()=>setTimeout(next,50),{once:true})}
const add=files=>{queue.push(...[...files].filter(f=>f.type.startsWith('video/')||/\.(mkv|mov|mp4|webm)$/i.test(f.name)));if(!dlg.open)next()};
$('#file').onchange=e=>{add(e.target.files);e.target.value=''};
ondragover=e=>e.preventDefault();ondrop=e=>{e.preventDefault();if(unlocked&&tabNow==='teacher')add(e.dataTransfer.files);else toast('Unlock the Teacher tab to add videos')};

S.tasks.forEach(t=>t.id??=Math.random());keep();
const sub=t=>subs.find(v=>v.task===t.id);
const view=(o,title)=>showWin(h('h2',{textContent:title}),h('video',{controls:true,autoplay:true,playsInline:true,src:URL.createObjectURL(o.blob)}),h('p',{textContent:'If it will not play, record it as MP4 or WebM.'}),h('div',{className:'row'},btn('Close',shut)));
const bf=h('input',{type:'file',accept:'video/*,.mkv,.mov'});
bf.onchange=async()=>{const f=bf.files[0],t=pick;bf.value='';if(!f||!t)return;const old=sub(t),v={id:Date.now()+Math.random(),kind:'build',task:t.id,blob:f};subs=subs.filter(x=>x!==old);subs.push(v);if(old)await store(s=>s.delete(old.id));await put(v);render();toast('Video uploaded for Morgan')};
const views={
home(){const p=points(),n=lessons.find(l=>!l.done);return[card(h('h2',{textContent:'Hi Jepthah, ready to build?'}),h('p',{textContent:`Level ${Math.floor(p/100)+1}. ${100-p%100} points to the next level.`}),h('progress',{max:100,value:p%100}),h('div',{className:'row'},n?btn('Watch next lesson',()=>watch(n),'play','main'):btn('See lessons',()=>go('lessons'),'play','main'),btn('Building tasks',()=>go('build'),'cube'))),
h('div',{className:'grid'},card(h('h3',{textContent:`${lessons.filter(l=>l.done).length} of ${lessons.length}`}),'lessons watched'),card(h('h3',{textContent:`${S.tasks.filter(t=>t.d).length} of ${S.tasks.length}`}),'builds finished')),
card(h('h3',{textContent:'How to earn points'}),'Watch a lesson: 10. Say you understand it: 15. Upload a build video and Morgan decides the points. Morgan can also give bonus points.'),
card(h('h3',{textContent:'Messages from Morgan'}),...(S.bonus.length?S.bonus.slice().reverse().map(b=>h('p',{textContent:`${b.m} (+${b.p})`})):['No messages yet.']))]},
lessons(){return[h('div',{className:'card glass'},h('h2',{textContent:'Building lessons'}),h('p',{textContent:lessons.length?'':'No lessons yet. Morgan adds them in the Teacher tab.'})),h('div',{className:'grid'},...lessons.map(l=>card(btn('',()=>watch(l),'play','thumb'),h('h3',{textContent:l.name}),h('small',{textContent:(l.done?'Watched. ':'New. ')+(FEEL[l.feel]||'No answer yet')}))))]},
build(){return[card(h('h2',{textContent:'What to build'}),'Build it in Roblox Studio, record yourself, then upload the video for Morgan.'),S.tasks.length?null:card('Nothing to build yet. Morgan will add it here.'),h('div',{className:'grid'},...S.tasks.map(t=>{const v=sub(t);return card(h('h3',{textContent:t.t}),h('p',{textContent:t.d?`${t.p??20} points. ${t.c||'Well done!'}`:v?'Waiting for Morgan to check it.':'Not uploaded yet.'}),h('div',{className:'row'},v?btn('Watch my video',()=>view(v,t.t),'play'):null,t.d?null:btn(v?'Change video':'Upload my build video',()=>{pick=t;bf.click()},'plus','main')))}))]},
rewards(){const p=points(),w=lessons.filter(l=>l.done).length,b=S.tasks.filter(t=>t.d).length;return[h('h2',{textContent:'Badges'}),h('div',{className:'grid'},...[['First lesson',w>0],['Five lessons',w>=5],['First build',b>0],['Master builder',b>=6],['100 points',p>=100],['500 points',p>=500]].map(([n,g])=>card(icon(g?'star':'lock'),h('h3',{textContent:n}),h('small',{textContent:g?'Unlocked':'Locked'}))),...(S.awards||[]).map(n=>card(icon('star'),h('h3',{textContent:n}),h('small',{textContent:'From Morgan'}))))]},
teacher(){if(!unlocked){const i=h('input',{type:'password',placeholder:'Password',ariaLabel:'Teacher password'}),err=h('p',{role:'alert'});
const go2=()=>{if(i.value==='password'){unlocked=true;render()}else{err.textContent='Wrong password. Try again.';i.value='';i.focus()}};i.onkeydown=e=>{if(e.key==='Enter')go2()};
return[card(icon('lock'),h('h2',{textContent:'Teacher’s corner is locked'}),i,err,h('div',{className:'row'},btn('Unlock',go2,'lock','main')))]}
const report=()=>[`Jepthah: ${points()} points`,...lessons.map(l=>`${l.name}: ${l.done?'watched':'not watched'}, ${FEEL[l.feel]||'no answer'}${l.note?', note: '+l.note:''}`),...S.tasks.filter(t=>t.d).map(t=>'Built: '+t.t)].join('\n');
const msg=h('input',{placeholder:'Message for Jepthah',ariaLabel:'Message for Jepthah'});
const give=n=>{S.awards=S.awards||[];if(!S.awards.includes(n)){S.awards.push(n);keep();render();toast('Badge given')}else toast('Jepthah already has that badge')};
const row=(name,...k)=>h('div',{className:'row'},h('span',{textContent:name,style:'flex:1;min-width:140px;overflow-wrap:anywhere'}),...k);
return[card(h('h2',{textContent:'Lesson videos'}),btn('Add video',()=>$('#file').click(),'plus','main'),...lessons.map(l=>row(l.name,btn('Rename',()=>ask('Rename lesson',l.name,n=>{l.name=n;put(l)})),btn('Delete',()=>showWin(h('h2',{textContent:`Delete ${l.name}?`}),h('div',{className:'row'},btn('Delete',()=>{lessons=lessons.filter(x=>x!==l);store(s=>s.delete(l.id));shut()},null,'main'),btn('Keep it',shut))))))),
card(h('h2',{textContent:'Builds to check'}),...(S.tasks.some(sub)?S.tasks.filter(sub).map(t=>{const n=h('input',{type:'number',min:0,max:100,value:t.p??20,ariaLabel:'Points',style:'width:90px'}),c=h('input',{value:t.c||'',placeholder:'Comment for Jepthah',ariaLabel:'Comment',style:'flex:1;min-width:150px;width:auto'});
return h('div',{},h('h3',{textContent:t.t+(t.d?' (points given)':' (new)')}),h('div',{className:'row'},btn('Watch',()=>view(sub(t),t.t),'play'),n,c,btn(t.d?'Change points':'Give points',()=>{t.p=Math.min(100,Math.max(0,Math.round(+n.value)||0));t.c=c.value.trim();t.d=true;keep();render();toast('Points given')},'star','main')))}):['No videos from Jepthah yet.'])),
card(h('h2',{textContent:'What to build'}),btn('Add a task',()=>ask('New building task','',t=>{S.tasks.push({t,d:false});keep()}),'plus'),...S.tasks.map(t=>row(t.t,btn('Remove',()=>showWin(h('h2',{textContent:'Remove this task, its video and points?'}),h('div',{className:'row'},btn('Remove',()=>{const v=sub(t);if(v){subs=subs.filter(x=>x!==v);store(s=>s.delete(v.id))}S.tasks=S.tasks.filter(x=>x!==t);keep();shut()},null,'main'),btn('Keep it',shut))))))),
card(h('h2',{textContent:'Give a badge'}),h('div',{className:'row'},...['Creative builder','Great listener','Hard worker'].map(n=>btn(n,()=>give(n),'star')),btn('Make my own',()=>ask('Badge name','',give),'plus')),...(S.awards||[]).map(n=>row(n,btn('Take back',()=>{S.awards=S.awards.filter(x=>x!==n);keep();render()})))),
card(h('h2',{textContent:'Bonus points'}),msg,h('div',{className:'row'},...[5,10,25].map(n=>btn(`Give ${n} points`,()=>{S.bonus.push({p:n,m:msg.value.trim()||'Well done!'});keep();render();toast('Bonus sent')},'star')))),
card(h('h3',{textContent:'Progress report'}),h('textarea',{readOnly:true,rows:6,value:report(),ariaLabel:'Report'}),h('div',{className:'row'},btn('Copy report',async e=>{const a=e.currentTarget.closest('.card').querySelector('textarea');try{await navigator.clipboard.writeText(a.value);toast('Copied')}catch{a.select();toast('Press copy on your keyboard')}},'check')))]}};
const tabs={home:['Home','home'],lessons:['Lessons','play'],build:['Build','cube'],rewards:['Badges','star'],teacher:['Teacher','user']};
for(const[k,[t,i]]of Object.entries(tabs)){const b=btn(t,()=>go(k),i);b.role='tab';b.id=k;$('nav').append(b)}
function render(){score();for(const b of $('nav').children)b.setAttribute('aria-selected',b.id===tabNow);$('main').replaceChildren(h('section',{},canSave&&db?null:card('Saving is off in this browser, so keep this page open.'),...views[tabNow]()))}
function go(k){unlocked=false;tabNow=k;render();scrollTo(0,0)}
addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b)return;const r=b.getBoundingClientRect(),s=h('span',{className:'rip'});s.style.left=e.clientX-r.left-6+'px';s.style.top=e.clientY-r.top-6+'px';b.append(s);setTimeout(()=>s.remove(),600)});
for(let i=0;i<18;i++){const l=h('i');l.style.color=['#39f59a','#ff5668','#ffd86b'][i%3];l.style.animationDelay=i%4*.3+'s';$('#lights').append(l)}
const c=$('#snow'),x=c.getContext('2d'),fl=Array.from({length:60},()=>[Math.random(),Math.random(),Math.random()*2+1]);
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)(function f(){c.width=innerWidth;c.height=innerHeight;x.fillStyle='#fff9';for(const s of fl){s[1]=(s[1]+s[2]/2000)%1;x.beginPath();x.arc(s[0]*c.width+Math.sin(s[1]*20)*12,s[1]*c.height,s[2],0,7);x.fill()}requestAnimationFrame(f)})();
ready.then(()=>{if(!db)return render();const r=db.transaction('v').objectStore('v').getAll();r.onsuccess=()=>{lessons=r.result.filter(o=>!o.kind);subs=r.result.filter(o=>o.kind);S.tasks=S.tasks.filter(t=>!starter.includes(t.t)||t.d||sub(t));keep();render()};r.onerror=render});
