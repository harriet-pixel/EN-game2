// Mini games page: lists games from minigames/games.json and plays one inside the page.
export function createMinigamesUI({getState,applyReward,gemInfo}={}){
 const root=document.querySelector('#minigames'),Q=s=>root.querySelector(s),list=Q('#minigames-list'),player=Q('#minigames-player'),frame=Q('#minigames-frame');
 let games=null,loading=null;
 const safePath=p=>typeof p==='string'&&/^minigames\/[\w\-./]+\.html$/.test(p)&&!p.includes('..');
 // Games are plain files, so browsers cache them hard. Tag every URL with the site build id
 // (and a manual stamp) so a new deploy, or the reload button, always fetches the new version.
 const buildId=(()=>{for(const s of document.scripts){const m=/app\.([0-9a-f]{6,})\.js/.exec(s.src||'');if(m)return m[1]}return 'dev'})();
 let stamp='';try{stamp=new URL(location.href).searchParams.get('v')||''}catch{}
 const bust=(url,version)=>url+(url.includes('?')?'&':'?')+'v='+encodeURIComponent((version||buildId)+(stamp?'-'+stamp:''));
 const safeImage=p=>typeof p==='string'&&/^minigames\/[\w\-./]+\.(webp|png|jpg|jpeg|gif|svg)$/.test(p)&&!p.includes('..');
 function load(){if(games)return Promise.resolve(games);if(loading)return loading;loading=fetch(bust('minigames/games.json'),{cache:'no-cache'}).then(r=>r.ok?r.json():[]).catch(()=>[]).then(data=>{games=(Array.isArray(data)?data:[]).filter(g=>g&&typeof g.title==='string'&&safePath(g.path));loading=null;return games});return loading}
 function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
 function renderList(){list.replaceChildren();if(!games.length){list.append(el('p','minigames-empty','還沒有小遊戲，建立後會出現在這裡。'));return}
  for(const g of games){const card=el('button','minigames-card');card.type='button';
   const shot=el('span','minigames-shot');if(safeImage(g.preview)){const img=new Image();img.src=g.preview;img.alt='';img.loading='lazy';shot.append(img)}else shot.append(el('span','minigames-icon',g.icon||'🎮'));
   card.append(shot,el('strong','',g.title),el('small','',g.description||''));card.onclick=()=>play(g);list.append(card)}}
 function play(g){Q('#minigames-title').textContent=g.title;Q('#minigames-newtab').href=bust(g.path,g.version);list.hidden=true;Q('.minigames-heading').hidden=true;player.hidden=false;frame.src=bust(g.path,g.version);frame.focus()}
 function back(){frame.src='about:blank';player.hidden=true;list.hidden=false;Q('.minigames-heading').hidden=false}
 Q('#minigames-back').onclick=back;
 // ----- backup: every game's saved records (localStorage keys and IndexedDB databases it declares) -----
 const status=t=>{Q('#minigames-backup-status').textContent=t};
 const prefixesOf=g=>(Array.isArray(g.storage?.localStorage)?g.storage.localStorage:[]).filter(p=>typeof p==='string'&&p.length>=3);
 const dbsOf=g=>(Array.isArray(g.storage?.indexedDB)?g.storage.indexedDB:[]).filter(n=>typeof n==='string'&&n);
 const blobToData=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(b)});
 async function pack(v){if(v instanceof Blob)return {__blob:await blobToData(v),name:v.name||null};if(Array.isArray(v))return Promise.all(v.map(pack));if(v&&typeof v==='object'){const o={};for(const k of Object.keys(v))o[k]=await pack(v[k]);return o}return v}
 async function unpack(v){if(Array.isArray(v))return Promise.all(v.map(unpack));if(v&&typeof v==='object'){if(typeof v.__blob==='string'&&v.__blob.startsWith('data:')){const blob=await (await fetch(v.__blob)).blob();return v.name?new File([blob],v.name,{type:blob.type}):blob}const o={};for(const k of Object.keys(v))o[k]=await unpack(v[k]);return o}return v}
 const req=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
 function openExisting(name){return new Promise(res=>{let r;try{r=indexedDB.open(name)}catch{return res(null)}r.onupgradeneeded=()=>{r.transaction.abort()};r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null)})}
 async function dumpDb(name){const db=await openExisting(name);if(!db)return null;try{const out={version:db.version,stores:{}};for(const store of db.objectStoreNames){const tx=db.transaction(store),os=tx.objectStore(store);const [keys,values]=await Promise.all([req(os.getAllKeys()),req(os.getAll())]);out.stores[store]=await Promise.all(keys.map(async(k,i)=>[k,await pack(values[i])]))}return out}finally{db.close()}}
 async function restoreDb(name,dump){await new Promise(res=>{const r=indexedDB.deleteDatabase(name);r.onsuccess=r.onerror=r.onblocked=()=>res()});if(!dump||!dump.stores)return;const stores=Object.keys(dump.stores);const db=await new Promise((res,rej)=>{const r=indexedDB.open(name,Math.max(1,Number(dump.version)||1));r.onupgradeneeded=()=>{for(const st of stores)if(!r.result.objectStoreNames.contains(st))r.result.createObjectStore(st)};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});try{for(const st of stores){const rows=[];for(const [k,v] of dump.stores[st]||[])rows.push([k,await unpack(v)]);await new Promise((res,rej)=>{const tx=db.transaction(st,'readwrite');for(const [k,v] of rows)tx.objectStore(st).put(v,k);tx.oncomplete=res;tx.onerror=()=>rej(tx.error)})}}finally{db.close()}}
 Q('#minigames-reload').onclick=async()=>{status('正在抓取最新版本…');
  try{if(window.caches?.keys)for(const key of await caches.keys())await caches.delete(key)}catch{}
  try{if(navigator.serviceWorker?.getRegistrations)for(const r of await navigator.serviceWorker.getRegistrations())await r.unregister()}catch{}
  const url=new URL(location.href);url.searchParams.set('v',Date.now().toString(36));location.replace(url.toString())};
 Q('#minigames-export').onclick=async()=>{status('正在匯出…');try{await load();const out={format:'mosslight-minigames-backup',version:1,exportedAt:new Date().toISOString(),games:{}};
  for(const g of games){if(!g.id)continue;const ls={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(prefixesOf(g).some(p=>k.startsWith(p)))ls[k]=localStorage.getItem(k)}const dbs={};for(const n of dbsOf(g))dbs[n]=await dumpDb(n);out.games[g.id]={title:g.title,localStorage:ls,indexedDB:dbs}}
  const blob=new Blob([JSON.stringify(out)],{type:'application/json'}),a=document.createElement('a'),d=new Date();a.href=URL.createObjectURL(blob);a.download=`小遊戲紀錄-${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);status(`已匯出 ${Object.keys(out.games).length} 個小遊戲的紀錄。`)}catch(e){status('匯出失敗：'+(e?.message||e))}};
 Q('#minigames-import').onclick=()=>Q('#minigames-import-file').click();
 Q('#minigames-import-file').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{const data=JSON.parse(await file.text());if(data?.format!=='mosslight-minigames-backup'||!data.games||typeof data.games!=='object')throw Error('這不是小遊戲紀錄檔');await load();const targets=games.filter(g=>g.id&&data.games[g.id]);if(!targets.length)throw Error('檔案裡沒有目前網站上的小遊戲紀錄');
  if(!confirm(`要匯入 ${targets.map(g=>g.title).join('、')} 的紀錄嗎？這台電腦上這些遊戲目前的紀錄會被取代。`))return;status('正在匯入…');back();await new Promise(r=>setTimeout(r,400));
  for(const g of targets){const rec=data.games[g.id];const prefixes=prefixesOf(g);for(const k of Object.keys(localStorage))if(prefixes.some(p=>k.startsWith(p)))localStorage.removeItem(k);for(const [k,v] of Object.entries(rec.localStorage||{}))if(prefixes.some(p=>k.startsWith(p))&&typeof v==='string')localStorage.setItem(k,v);for(const n of dbsOf(g))await restoreDb(n,rec.indexedDB?.[n]||null)}
  status(`已匯入 ${targets.length} 個小遊戲的紀錄。`)}catch(err){status('匯入失敗：'+(err?.message||err))}};
 // Lets a game (same origin, in the iframe or a new tab) use the site's player name and portrait.
 async function snapshot(container,size=256){const box=container?.getBoundingClientRect();if(!box||!box.width||!box.height)return null;const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d');ctx.fillStyle='#F4ECF7';ctx.fillRect(0,0,size,size);const scale=size/Math.max(box.width,box.height);let drawn=0;
  const imgs=[...container.querySelectorAll('img')].map((img,i)=>({img,i,z:parseFloat(getComputedStyle(img).zIndex)||0})).sort((a,b)=>a.z-b.z||a.i-b.i);
  for(const {img} of imgs){try{if(!img.complete)await img.decode();}catch{continue}const r=img.getBoundingClientRect(),st=getComputedStyle(img);if(!r.width||!r.height||!img.naturalWidth)continue;
   let cx=r.left,cy=r.top,cw=r.width,ch=r.height;if(st.objectFit==='contain'){const k=Math.min(r.width/img.naturalWidth,r.height/img.naturalHeight);cw=img.naturalWidth*k;ch=img.naturalHeight*k;cx=r.left+(r.width-cw)/2;cy=r.top+(r.height-ch)/2}
   const ins=[0,0,0,0];const m=/^inset\(([^)]*)\)/.exec(st.clipPath||'');if(m){const parts=m[1].split(/\s+/).filter(Boolean).slice(0,4);const v=parts.length===1?[parts[0],parts[0],parts[0],parts[0]]:parts.length===2?[parts[0],parts[1],parts[0],parts[1]]:parts.length===3?[parts[0],parts[1],parts[2],parts[1]]:parts;v.forEach((p,k)=>{const n=parseFloat(p)||0;ins[k]=p.endsWith('%')?n/100*(k%2?r.width:r.height):n})}
   const vx=Math.max(cx,r.left+ins[3]),vy=Math.max(cy,r.top+ins[0]),vr=Math.min(cx+cw,r.right-ins[1]),vb=Math.min(cy+ch,r.bottom-ins[2]);if(vr<=vx||vb<=vy)continue;
   const kx=img.naturalWidth/cw,ky=img.naturalHeight/ch;try{ctx.drawImage(img,(vx-cx)*kx,(vy-cy)*ky,(vr-vx)*kx,(vb-vy)*ky,(vx-box.left)*scale,(vy-box.top)*scale,(vr-vx)*scale,(vb-vy)*scale);drawn++}catch{}}
  if(!drawn)return null;try{return canvas.toDataURL('image/png')}catch{return null}}
 window.mosslight={async getPlayer(){const state=getState?.()||{};let avatar=typeof state.avatar==='string'&&state.avatar.startsWith('data:image/')?state.avatar:null;if(!avatar)avatar=await snapshot(document.querySelector('.site-sidebar .mini-avatar'));let cached=null;try{cached=JSON.parse(localStorage.getItem('mosslight-player')||'null')}catch{}if(!avatar&&cached?.avatar)avatar=cached.avatar;const player={name:typeof state.playerName==='string'?state.playerName:'',avatar};try{localStorage.setItem('mosslight-player',JSON.stringify(avatar&&avatar.length<600000?player:{name:player.name,avatar:cached?.avatar||null}))}catch{}return player},applyReward:r=>applyReward?applyReward(r):{ok:false},gemInfo:id=>gemInfo?gemInfo(id):null};
 // Keep a copy of the player for games opened in their own window.
 setTimeout(()=>window.mosslight.getPlayer().catch(()=>{}),1500);
 return {enter(){load().then(renderList)},leave(){back()}};
}
