// Mini games page: lists games from minigames/games.json and plays one inside the page.
export function createMinigamesUI({getState}={}){
 const root=document.querySelector('#minigames'),Q=s=>root.querySelector(s),list=Q('#minigames-list'),player=Q('#minigames-player'),frame=Q('#minigames-frame');
 let games=null,loading=null;
 const safePath=p=>typeof p==='string'&&/^minigames\/[\w\-./]+\.html$/.test(p)&&!p.includes('..');
 function load(){if(games)return Promise.resolve(games);if(loading)return loading;loading=fetch('minigames/games.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).catch(()=>[]).then(data=>{games=(Array.isArray(data)?data:[]).filter(g=>g&&typeof g.title==='string'&&safePath(g.path));loading=null;return games});return loading}
 function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
 function renderList(){list.replaceChildren();if(!games.length){list.append(el('p','minigames-empty','還沒有小遊戲，建立後會出現在這裡。'));return}
  for(const g of games){const card=el('button','minigames-card');card.type='button';card.append(el('span','minigames-icon',g.icon||'🎮'),el('strong','',g.title),el('small','',g.description||''));card.onclick=()=>play(g);list.append(card)}}
 function play(g){Q('#minigames-title').textContent=g.title;Q('#minigames-newtab').href=g.path;frame.src=g.path;list.hidden=true;Q('.minigames-heading').hidden=true;player.hidden=false;frame.focus()}
 function back(){frame.src='about:blank';player.hidden=true;list.hidden=false;Q('.minigames-heading').hidden=false}
 Q('#minigames-back').onclick=back;
 // Lets a game (same origin, in the iframe or a new tab) use the site's player name and portrait.
 async function snapshot(container,size=256){const box=container?.getBoundingClientRect();if(!box||!box.width||!box.height)return null;const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d');ctx.fillStyle='#F4ECF7';ctx.fillRect(0,0,size,size);const scale=size/Math.max(box.width,box.height);let drawn=0;
  const imgs=[...container.querySelectorAll('img')].map((img,i)=>({img,i,z:parseFloat(getComputedStyle(img).zIndex)||0})).sort((a,b)=>a.z-b.z||a.i-b.i);
  for(const {img} of imgs){try{if(!img.complete)await img.decode();}catch{continue}const r=img.getBoundingClientRect(),st=getComputedStyle(img);if(!r.width||!r.height||!img.naturalWidth)continue;
   let cx=r.left,cy=r.top,cw=r.width,ch=r.height;if(st.objectFit==='contain'){const k=Math.min(r.width/img.naturalWidth,r.height/img.naturalHeight);cw=img.naturalWidth*k;ch=img.naturalHeight*k;cx=r.left+(r.width-cw)/2;cy=r.top+(r.height-ch)/2}
   const ins=[0,0,0,0];const m=/^inset\(([^)]*)\)/.exec(st.clipPath||'');if(m){const parts=m[1].split(/\s+/).filter(Boolean).slice(0,4);const v=parts.length===1?[parts[0],parts[0],parts[0],parts[0]]:parts.length===2?[parts[0],parts[1],parts[0],parts[1]]:parts.length===3?[parts[0],parts[1],parts[2],parts[1]]:parts;v.forEach((p,k)=>{const n=parseFloat(p)||0;ins[k]=p.endsWith('%')?n/100*(k%2?r.width:r.height):n})}
   const vx=Math.max(cx,r.left+ins[3]),vy=Math.max(cy,r.top+ins[0]),vr=Math.min(cx+cw,r.right-ins[1]),vb=Math.min(cy+ch,r.bottom-ins[2]);if(vr<=vx||vb<=vy)continue;
   const kx=img.naturalWidth/cw,ky=img.naturalHeight/ch;try{ctx.drawImage(img,(vx-cx)*kx,(vy-cy)*ky,(vr-vx)*kx,(vb-vy)*ky,(vx-box.left)*scale,(vy-box.top)*scale,(vr-vx)*scale,(vb-vy)*scale);drawn++}catch{}}
  if(!drawn)return null;try{return canvas.toDataURL('image/png')}catch{return null}}
 window.mosslight={async getPlayer(){const state=getState?.()||{};let avatar=typeof state.avatar==='string'&&state.avatar.startsWith('data:image/')?state.avatar:null;if(!avatar)avatar=await snapshot(document.querySelector('.site-sidebar .mini-avatar'));return {name:typeof state.playerName==='string'?state.playerName:'',avatar}}};
 return {enter(){load().then(renderList)},leave(){back()}};
}
