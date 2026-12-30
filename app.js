const $=s=>document.querySelector(s), titre=$('#titre'), txt=$('#txt');
const etat=m=>$('#etat').textContent=m;
const possible=!!window.showDirectoryPicker;
let dossier=null;

// Brouillon automatique
try{const b=JSON.parse(localStorage.getItem('notes-brouillon'));if(b){titre.value=b.t;txt.value=b.c}}catch(e){}
const brouillon=()=>{try{localStorage.setItem('notes-brouillon',JSON.stringify({t:titre.value,c:txt.value}))}catch(e){}};
titre.oninput=txt.oninput=brouillon;

// Mémorisation du dossier choisi
const base=()=>new Promise((ok,ko)=>{const r=indexedDB.open('notes',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>ok(r.result);r.onerror=ko});
async function memoriser(h){(await base()).transaction('k','readwrite').objectStore('k').put(h,'dossier')}
(async()=>{
  if(!possible){$('#dos').hidden=true;return etat('Ce navigateur ne permet pas de choisir un dossier : partage ou téléchargement.')}
  const r=(await base()).transaction('k').objectStore('k').get('dossier');
  r.onsuccess=()=>{dossier=r.result||null;etat(dossier?'Dossier : '+dossier.name:'Au premier enregistrement, choisissez Documents/notes.')};
})();

async function choisir(){
  let d=await showDirectoryPicker({mode:'readwrite',startIn:'documents'});
  if(d.name.toLowerCase()!=='notes')try{d=await d.getDirectoryHandle('notes')}catch(e){}
  dossier=d;etat('Dossier : '+d.name);memoriser(d).catch(()=>{});
}
$('#dos').onclick=()=>choisir().catch(e=>e.name==='AbortError'||etat(e.message));

const echapper=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function contenu(f){
  const t=titre.value.trim()||'note', c=txt.value;
  if(f==='json')return [JSON.stringify({titre:t,date:new Date().toISOString(),contenu:c},null,2),'application/json'];
  if(f==='html')return [`<!doctype html>\n<html lang="fr"><head><meta charset="utf-8"><title>${echapper(t)}</title></head><body><pre style="white-space:pre-wrap;font:16px system-ui">\n${echapper(c)}</pre></body></html>`,'text/html'];
  return [c,f==='js'?'text/javascript':'text/plain'];
}

$('#save').onclick=async()=>{
  const f=$('#fmt').value, nom=(titre.value.trim()||'note-'+new Date().toISOString().slice(0,10)).replace(/[\\/:*?"<>|]/g,'-')+'.'+f;
  const [data,type]=contenu(f);
  try{
    if(possible){
      if(!dossier)await choisir();
      if(await dossier.requestPermission({mode:'readwrite'})!=='granted')return etat('Accès au dossier refusé.');
      let existe=true;try{await dossier.getFileHandle(nom)}catch(e){existe=false}
      if(existe&&!confirm('Remplacer '+nom+' ?'))return;
      const w=await(await dossier.getFileHandle(nom,{create:true})).createWritable();
      await w.write(data);await w.close();
      return etat('Enregistré : '+dossier.name+'/'+nom);
    }
    const fichier=new File([data],nom,{type});
    if(navigator.canShare?.({files:[fichier]})){await navigator.share({files:[fichier]});return etat('Partagé : '+nom)}
    telecharger(fichier,nom);
  }catch(e){
    if(e.name==='AbortError')return;
    telecharger(new Blob([data],{type}),nom);
  }
};
function telecharger(blob,nom){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nom;a.click();etat('Téléchargé : '+nom+' (dossier Téléchargements)')}

$('#copier').onclick=()=>{
  const s=txt.value.slice(txt.selectionStart,txt.selectionEnd)||txt.value;
  navigator.clipboard.writeText(s).then(()=>etat('Copié.'),()=>etat('Copie refusée : utilisez la sélection puis Copier.'));
};
$('#coller').onclick=async()=>{
  try{txt.setRangeText(await navigator.clipboard.readText(),txt.selectionStart,txt.selectionEnd,'end');brouillon()}
  catch(e){etat('Collage refusé : appui long (ou Ctrl+V) dans la zone de texte.')}
};
$('#neuf').onclick=()=>{if(!txt.value||confirm('Effacer la note affichée ?')){titre.value=txt.value='';brouillon()}};
$('#ouvrir').onchange=async e=>{
  const f=e.target.files[0];if(!f||(txt.value&&!confirm('Remplacer la note affichée ?')))return;
  let c=await f.text(), t=f.name.replace(/\.[^.]+$/,'');
  if(/\.json$/i.test(f.name))try{const j=JSON.parse(c);if(typeof j.contenu==='string'){c=j.contenu;t=j.titre||t}}catch(x){}
  if(/\.html$/i.test(f.name))c=new DOMParser().parseFromString(c,'text/html').body.textContent;
  titre.value=t;txt.value=c;e.target.value='';brouillon();
};
navigator.serviceWorker?.register('sw.js');
