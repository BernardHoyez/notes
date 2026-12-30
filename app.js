(() => {
  const $ = id => document.getElementById(id);
  const editor = $("editor"), filename = $("filename"), format = $("format");
  let directoryHandle = null, deferredInstall = null;
  const cleanName = () => (filename.value.trim() || "ma-note").replace(/[\\/:*?"<>|]/g, "_");
  const setStatus = s => $("saveState").textContent = s;
  const updateCount = () => {
    const n = editor.value.length;
    $("charCount").textContent = `${n.toLocaleString("fr-FR")} caractère${n>1?"s":""}`;
  };
  const draftKey = "notes-pwa-draft";
  function saveDraft() {
    try { localStorage.setItem(draftKey, JSON.stringify({name:filename.value,text:editor.value})); setStatus("Brouillon enregistré"); }
    catch(e) { setStatus("Stockage local indisponible"); }
  }
  try {
    const d = JSON.parse(localStorage.getItem(draftKey) || "null");
    if (d) { filename.value = d.name || "ma-note"; editor.value = d.text || ""; }
  } catch {}
  editor.addEventListener("input", () => { updateCount(); saveDraft(); });
  filename.addEventListener("input", saveDraft);
  updateCount();

  $("newBtn").addEventListener("click", () => {
    if (editor.value && !confirm("Créer une nouvelle note ? Le brouillon actuel reste disponible dans le stockage local.")) return;
    editor.value = ""; filename.value = "ma-note"; updateCount(); saveDraft(); setStatus("Nouvelle note");
  });
  $("copyBtn").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(editor.value); setStatus("Texte copié"); }
    catch { editor.focus(); editor.select(); try { document.execCommand("copy"); setStatus("Texte copié"); } catch { setStatus("Copie impossible"); } }
  });
  $("pasteBtn").addEventListener("click", async () => {
    try {
      const t = await navigator.clipboard.readText();
      const a=editor.selectionStart,b=editor.selectionEnd;
      editor.setRangeText(t,a,b,"end"); editor.dispatchEvent(new Event("input"));
      setStatus("Texte collé");
    } catch { setStatus("Collage refusé : utilisez Ctrl+V ou le menu Coller"); editor.focus(); }
  });

  function exportContent(ext) {
    const text = editor.value, name = cleanName();
    if (ext === "html") return {mime:"text/html;charset=utf-8",data:"<!doctype html>\\n<html lang=\\"fr\\">\\n<head><meta charset=\\"utf-8\\"><meta name=\\"viewport\\" content=\\"width=device-width,initial-scale=1\\"><title>"+escapeHtml(name)+"</title></head>\\n<body><pre style=\\"white-space:pre-wrap;font:inherit\\">"+escapeHtml(text)+"</pre></body>\\n</html>"};
    if (ext === "json") return {mime:"application/json;charset=utf-8",data:JSON.stringify({title:name,content:text,updatedAt:new Date().toISOString(),application:"Notes"},null,2)};
    if (ext === "sw") return {mime:"text/plain;charset=utf-8",data:text};
    return {mime:"text/plain;charset=utf-8",data:text};
  }
  function escapeHtml(s) { return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

  async function saveFile() {
    const ext = format.value, out = exportContent(ext), suggested = `${cleanName()}.${ext}`;
    try {
      if (directoryHandle) {
        const permission = await directoryHandle.requestPermission({mode:"readwrite"});
        if (permission !== "granted") throw new Error("Autorisation refusée");
        const handle = await directoryHandle.getFileHandle(suggested,{create:true});
        const writable = await handle.createWritable();
        await writable.write(new Blob([out.data],{type:out.mime}));
        await writable.close();
        setStatus("Enregistré dans le dossier choisi");
      } else if ("showSaveFilePicker" in window) {
        const handle = await window.showSaveFilePicker({suggestedName:suggested,types:[{description:`Fichier .${ext}`,accept:{[out.mime.split(";")[0]]:[`.${ext}`]}}]});
        const writable = await handle.createWritable(); await writable.write(new Blob([out.data],{type:out.mime})); await writable.close();
        setStatus("Fichier enregistré");
      } else {
        const blob = new Blob([out.data],{type:out.mime}), url=URL.createObjectURL(blob), a=document.createElement("a");
        a.href=url; a.download=suggested; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1500);
        setStatus("Téléchargement lancé");
      }
    } catch(e) { if (e.name !== "AbortError") setStatus("Enregistrement impossible : "+(e.message||"erreur")); }
  }
  $("saveBtn").addEventListener("click",saveFile);
  $("folderBtn").addEventListener("click",async()=>{
    const button = $("folderBtn");
    if (!window.isSecureContext) {
      alert("Le choix de dossier nécessite une adresse HTTPS ou localhost.\n\nNe lancez pas index.html directement depuis le disque. Publiez la PWA sur GitHub Pages / Cloudflare Pages, ou utilisez un serveur local.");
      setStatus("HTTPS ou localhost requis");
      return;
    }
    if (!("showDirectoryPicker" in window)) {
      alert("Ce navigateur ne propose pas l'accès direct aux dossiers. Utilisez la dernière version de Chrome ou Microsoft Edge sur ordinateur.\n\nVous pourrez néanmoins enregistrer vos notes avec le bouton « Enregistrer » : le navigateur téléchargera le fichier.");
      setStatus("Accès direct indisponible — téléchargement possible");
      return;
    }
    button.disabled = true;
    button.textContent = "Sélection…";
    try {
      directoryHandle = await window.showDirectoryPicker({mode:"readwrite"});
      const permission = await directoryHandle.requestPermission({mode:"readwrite"});
      if (permission !== "granted") throw new Error("Autorisation d'écriture refusée");
      $("folderLabel").textContent = directoryHandle.name;
      setStatus("Dossier prêt pour l'enregistrement");
    } catch(e) {
      if(e.name !== "AbortError") {
        setStatus("Accès au dossier refusé");
        alert("Impossible d'accéder au dossier : " + (e.message || e.name));
      } else {
        setStatus("Sélection annulée");
      }
    } finally {
      button.disabled = false;
      button.textContent = "Choisir un dossier";
    }
  });
  $("openBtn").addEventListener("click",()=>$("fileInput").click());
  $("fileInput").addEventListener("change",async e=>{
    const f=e.target.files[0]; if(!f)return;
    try {
      const t=await f.text();
      if(f.name.toLowerCase().endsWith(".json")) {
        const j=JSON.parse(t); editor.value=typeof j.content==="string"?j.content:t; filename.value=(j.title||f.name.replace(/\.[^.]+$/,""));
      } else {editor.value=t;filename.value=f.name.replace(/\.[^.]+$/,"");}
      updateCount();saveDraft();setStatus("Fichier ouvert");
    } catch {setStatus("Impossible de lire ce fichier");}
    e.target.value="";
  });

  window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("installBtn").hidden=false;});
  $("installBtn").addEventListener("click",async()=>{if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("installBtn").hidden=true;});
  if ("serviceWorker" in navigator && location.protocol !== "file:") window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();