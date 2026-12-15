// Mini games page: lists games from minigames/games.json and plays one inside the page.
export function createMinigamesUI(){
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
 return {enter(){load().then(renderList)},leave(){back()}};
}
