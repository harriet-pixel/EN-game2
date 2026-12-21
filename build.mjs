import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {exportDefaultImages} from './scripts/export-default-images.mjs';
import {zipDirectory} from './scripts/zip-directory.mjs';
import {mkdir,mkdtemp,copyFile,readFile,writeFile,rm,cp,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
await rm('dist',{recursive:true,force:true});await mkdir('dist/assets',{recursive:true});
const libraryCore=(await readFile('library-core.js','utf8')).replace(/^export /gm,'');
const core=(await readFile('game-core.js','utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'');
const paper=(await readFile('paper-doll.js','utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'');
const dollUI=(await readFile('doll-ui.js','utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'');
let app=(await readFile('app.js','utf8')).replace(/^import .*?;\n/gm,'');
const gems=(await readFile('gems.js','utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'');
const gemUI=(await readFile('gem-ui.js','utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'');
const starsCore=(await readFile('stars-core.js','utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'');
const starsUI=(await readFile('stars-ui.js','utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'');
const settingsUI=(await readFile('settings-ui.js','utf8')).replace(/^export /gm,'');
const minigamesUI=(await readFile('minigames-ui.js','utf8')).replace(/^export /gm,'');
const eventUI=(await readFile('event-ui.js','utf8')).replace(/^export /gm,'');
const sceneUI=(await readFile('scene-ui.js','utf8')).replace(/^export /gm,'');
const backupFormat=(await readFile('backup-format.js','utf8')).replace(/^export /gm,'');
const backupUI=(await readFile('backup-ui.js','utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'');
const dialogue=(await readFile('dialogue.js','utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'');
const dialogueUI=(await readFile('dialogue-ui.js','utf8')).replace(/^import .*?;\n/gm,'').replace(/^export /gm,'');
const imageFiles=(await readFile('image-files.js','utf8')).replace(/^export /gm,'');
const audioFiles=(await readFile('audio-files.js','utf8')).replace(/^export /gm,'');
const bundledMedia=(await readFile('bundled-media.js','utf8')).replace(/^export /gm,'');
const presetBytes=await readFile('default-state.json');const presetVersion=createHash('sha256').update(presetBytes).digest('hex').slice(0,12);const coreVersions={};for(const file of ['forest.webp','stone.webp','base-body.webp','head.webp','portal.png'])coreVersions[file]=createHash('sha256').update(await readFile('assets/'+file)).digest('hex').slice(0,12);app=app.replace('const publishedAssetVersions={};','const publishedAssetVersions='+JSON.stringify(coreVersions)+';').replace("const publishedPresetVersion='dev';",'const publishedPresetVersion='+JSON.stringify(presetVersion)+';');
const js=`(()=>{\n${bundledMedia}\n${audioFiles}\n${imageFiles}\n${dialogue}\n${dialogueUI}\n${backupFormat}\n${backupUI}\n${sceneUI}\n${eventUI}\n${settingsUI}\n${gems}\n${gemUI}\n${core}\n${libraryCore}\n${starsCore}\n${starsUI}\n${minigamesUI}\n${paper}\n${dollUI}\n${app}\n})();`;
const hash=createHash('sha256').update(js).digest('hex').slice(0,12);
const css=(await readFile('style.css','utf8'))+'\n'+(await readFile('fantasy.css','utf8'));const cssHash=createHash('sha256').update(css).digest('hex').slice(0,12);
let html=await readFile('index.html','utf8');html=html.replace('<script type="module" src="app.js"></script>',`<script defer src="app.${hash}.js"></script>`).replace('<link rel="stylesheet" href="style.css"><link rel="stylesheet" href="fantasy.css">',`<link rel="stylesheet" href="style.${cssHash}.css">`);
html=html.replace('<span id="app-version">開發版</span>',`<span id="app-version">版本 ${hash.slice(0,8)}</span>`);await writeFile('dist/index.html',html);await writeFile(`dist/app.${hash}.js`,js);await writeFile(`dist/style.${cssHash}.css`,css);await writeFile('dist/.nojekyll','');
for(const asset of ['forest.webp','stone.webp','base-body.webp','head.webp','portal.png'])await copyFile(`assets/${asset}`,`dist/assets/${asset}`);
await mkdir('dist/assets/fonts',{recursive:true});await copyFile('assets/fonts/OFL.txt','dist/assets/fonts/OFL.txt');
const imagePackage=await mkdtemp(join(tmpdir(),'mosslight-default-images-'));try{await exportDefaultImages(imagePackage);await zipDirectory(imagePackage,'dist/downloads/EN-game2-default-images.zip')}finally{await rm(imagePackage,{recursive:true,force:true})}
await cp('assets/defaults','dist/assets/defaults',{recursive:true});await cp('minigames','dist/minigames',{recursive:true});await copyFile('default-state.json','dist/default-state.json');
// Retire the separate experiment: its old URL opens the current production site.
await mkdir('dist/fantasy-test',{recursive:true});await writeFile('dist/fantasy-test/index.html','<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=../"><title>前往正式版</title><a href="../">開啟最新正式版</a></html>');
// Stamp every mini game with a hash of its own files, so a change to a game
// busts the browser cache even when the site bundle itself is unchanged.
const gamesFile='dist/minigames/games.json';
const gameList=JSON.parse(await readFile(gamesFile,'utf8'));
const filesUnder=async dir=>(await readdir(dir,{recursive:true,withFileTypes:true})).filter(e=>e.isFile()).map(e=>join(e.parentPath||e.path,e.name)).sort();
const sharedFiles=await filesUnder('minigames/shared');
for(const game of gameList){
 if(typeof game.path!=='string')continue;
 const dir=game.path.slice(0,game.path.lastIndexOf('/'));
 const digest=createHash('sha256');
 for(const file of [...await filesUnder(dir),...sharedFiles]){digest.update(file);digest.update(await readFile(file))}
 game.version=digest.digest('hex').slice(0,12);
}
await writeFile(gamesFile,JSON.stringify(gameList,null,2));
console.log('Built current production site:',hash);
