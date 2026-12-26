"use strict";
const $ = id => document.getElementById(id);
const defaults = {font:"Arial",size:21,line:1.9,letter:.035,theme:"cream",rate:.9,highlight:true};
const load = (key, fallback) => {try{return JSON.parse(localStorage.getItem("dyslecture-"+key)) ?? fallback;}catch{return fallback;}};
const save = (key,value) => {try{localStorage.setItem("dyslecture-"+key, JSON.stringify(value));}catch{/* Mode privé ou stockage indisponible. */}};
let settings = {...defaults,...load("settings",{})};
let history = load("progress",{});
let book = null, chapter = 0, paragraphs = [], audioToken = 0, playing = false, paused = false, audioIndex = 0;
let pauseRequested = false, restoring = false, completedHere = false, installPrompt = null;
const supported = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
const themes = ["cream","white","blue","green","dark"];
function applySettings(){
  const root = document.documentElement;
  root.style.setProperty("--read-font",settings.font);
  root.style.setProperty("--read-size",settings.size+"px");
  root.style.setProperty("--read-line",settings.line);
  root.style.setProperty("--read-letter",settings.letter+"em");
  document.body.dataset.theme = themes.includes(settings.theme)?settings.theme:"cream";
  for(const key of ["font","size","line","letter","theme","rate"]) $(key).value=settings[key];
  $("highlight").checked=settings.highlight;
  $("size-value").textContent=settings.size+" px";
  $("line-value").textContent=Number(settings.line).toFixed(1);
  $("letter-value").textContent=Number(settings.letter).toFixed(2)+" em";
  $("rate-value").textContent=Number(settings.rate).toFixed(2)+" ×";
  if(!settings.highlight) clearHighlight();
  save("settings",settings);
}
for(const key of ["font","size","line","letter","theme","rate","highlight"]){
  $(key).addEventListener("input",()=>{
    settings[key]=key==="highlight"?$(key).checked:["size","line","letter","rate"].includes(key)?Number($(key).value):$(key).value;
    applySettings();
  });
}
$("reset").onclick=()=>{settings={...defaults};applySettings();};
$("settings-toggle").onclick=()=>{
  const show=$("settings").hidden;
  $("settings").hidden=!show;
  $("settings-toggle").setAttribute("aria-expanded",String(show));
  if(show) $("settings").scrollIntoView({block:"start"});
};
function entry(b){return history[b.id] ??= {chapter:0,positions:{},completed:[]};}
function percentBook(b){
  const count=b.chapitres.length;
  if(!count)return 0;
  const e=entry(b);
  return Math.round(100*e.completed.filter(i=>i>=0 && i<count).length/count);
}
function make(tag, text, cls){
  const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;
}
function bookRoute(b,c){return "#lire/"+encodeURIComponent(b.id)+"/"+c;}
function renderLibrary(){
  const list=$("book-list");list.replaceChildren();
  $("book-count").textContent=LIVRES.length+" "+(LIVRES.length===1?"histoire":"histoires");
  for(const b of LIVRES){
    const card=make("article",null,"book-card panel");
    if(b.couverture){
      const cover=make("img",null,"cover");cover.src=b.couverture;cover.alt="";cover.onerror=()=>cover.replaceWith(make("div",b.titre,"cover cover-placeholder"));card.append(cover);
    }else card.append(make("div",b.titre,"cover cover-placeholder"));
    const info=make("div",null,"book-info"), e=entry(b), percent=percentBook(b);
    info.append(make("p",b.genre,"meta"),make("h3",b.titre),make("p",b.resume),make("p",b.chapitres.length+" "+(b.chapitres.length===1?"chapitre disponible":"chapitres disponibles"),"meta"));
    const p=make("progress");p.max=100;p.value=percent;p.setAttribute("aria-label","Progression de "+b.titre);
    info.append(make("p",percent+" % des chapitres terminés","meta"),p);
    if(b.chapitres.length){
      const link=make("a",percent===100?"Relire":Object.keys(e.positions).length||e.completed.length?"Reprendre":"Commencer","primary");
      link.href=bookRoute(b,Math.min(e.chapter,b.chapitres.length-1));info.append(link);
    }
    card.append(info);list.append(card);
  }
}
function setProgress(){
  if(!book || restoring)return;
  const e=entry(book);
  const story=$("story").getBoundingClientRect();
  const viewport=window.innerHeight;
  const length=Math.max(1,story.height);
  const pct=completedHere?100:Math.max(0,Math.min(99,Math.round((viewport-story.top)/length*100)));
  if(story.top<viewport){
    e.positions[chapter]={fraction:Math.max(0,Math.min(1,-story.top/length)),percent:pct};
    e.chapter=chapter;save("progress",history);
  }
  $("progress").value=pct;
  $("reading-progress").textContent="Chapitre : "+pct+" %";
  $("book-progress").textContent="Livre : "+percentBook(book)+" % terminé";
}
let scrollPending=false;
window.addEventListener("scroll",()=>{if(!scrollPending){scrollPending=true;requestAnimationFrame(()=>{scrollPending=false;setProgress();});}},{passive:true});
function showReader(b,c){
  stopAudio();book=b;chapter=c;restoring=true;
  const e=entry(b), saved=e.positions[c];completedHere=e.completed.includes(c);e.chapter=c;
  save("progress",history);
  $("settings").hidden=true;$("settings-toggle").setAttribute("aria-expanded","false");
  $("library-view").hidden=true;$("reader-view").hidden=false;
  $("book-name").textContent=b.titre;
  $("chapter-title").textContent="Chapitre "+(c+1)+" — "+b.chapitres[c].titre;
  $("chapter-select").replaceChildren(...b.chapitres.map((ch,i)=>{const o=make("option",(i+1)+". "+ch.titre);o.value=i;return o;}));
  $("chapter-select").value=c;
  $("story").replaceChildren();
  paragraphs=b.chapitres[c].texte.trim().split(/\n\s*\n/).map(x=>make("p",x.trim()));
  $("story").append(...paragraphs);
  $("prev").disabled=c===0;$("next").disabled=c===b.chapitres.length-1;
  $("complete").textContent=completedHere?"Chapitre terminé ✓":"Terminer le chapitre";
  $("end-note").textContent=completedHere && c===b.chapitres.length-1?"Tu as terminé tous les chapitres disponibles !":"";
  $("chapter-title").focus({preventScroll:true});
  window.scrollTo(0,0);
  requestAnimationFrame(()=>{
    if(saved?.fraction>0){const r=$("story").getBoundingClientRect();window.scrollTo(0,window.scrollY+r.top+saved.fraction*r.height);}
    requestAnimationFrame(()=>{restoring=false;setProgress();});
  });
}
function route(){
  const parts=location.hash.slice(1).split("/");
  if(parts[0]==="lire"){
    let id;try{id=decodeURIComponent(parts[1]||"");}catch{id="";}
    const b=LIVRES.find(x=>x.id===id), c=Number(parts[2]);
    if(b && Number.isInteger(c) && c>=0 && c<b.chapitres.length){showReader(b,c);return;}
  }
  stopAudio();book=null;restoring=false;$("reader-view").hidden=true;$("library-view").hidden=false;
  renderLibrary();window.scrollTo(0,0);$("library-title").focus({preventScroll:true});
}
$("chapter-select").onchange=()=>{if(book)location.hash=bookRoute(book,Number($("chapter-select").value));};
$("prev").onclick=()=>{if(book&&chapter>0)location.hash=bookRoute(book,chapter-1);};
$("next").onclick=()=>{if(book&&chapter+1<book.chapitres.length)location.hash=bookRoute(book,chapter+1);};
$("complete").onclick=()=>{
  if(!book)return;
  const e=entry(book);if(!e.completed.includes(chapter))e.completed.push(chapter);
  completedHere=true;save("progress",history);setProgress();
  $("complete").textContent="Chapitre terminé ✓";
  $("end-note").textContent=chapter===book.chapitres.length-1?"Tu as terminé tous les chapitres disponibles !":"Tu peux maintenant passer au chapitre suivant.";
};
function clearHighlight(){paragraphs.forEach(p=>p.classList.remove("spoken"));}
function audioUI(message){
  $("play").disabled=!supported||playing&&!paused;
  $("play").textContent=paused?"▶ Reprendre":"▶ Écouter";
  $("pause").disabled=!supported||!playing||paused;
  $("stop").disabled=!supported||(!playing&&!paused);
  $("audio-status").textContent=message;
}
function stopAudio(message=supported?"Lecture audio en français":"Lecture audio indisponible dans ce navigateur."){
  audioToken++;playing=false;paused=false;pauseRequested=false;audioIndex=0;
  if(supported)window.speechSynthesis.cancel();
  clearHighlight();audioUI(message);
}
function speak(index,token){
  if(token!==audioToken || !playing)return;
  if(index>=paragraphs.length){stopAudio("Fin de la lecture audio.");return;}
  audioIndex=index;clearHighlight();
  const p=paragraphs[index];
  if(settings.highlight){p.classList.add("spoken");p.scrollIntoView({block:"center"});}
  const u=new SpeechSynthesisUtterance(p.textContent);
  u.lang="fr-FR";u.rate=settings.rate;
  const voices=speechSynthesis.getVoices();
  const voice=voices.find(v=>v.lang.toLowerCase()==="fr-fr")||voices.find(v=>v.lang.toLowerCase().startsWith("fr"));
  if(voice)u.voice=voice;
  u.onend=()=>{if(token===audioToken && !pauseRequested)speak(index+1,token);};
  u.onerror=()=>{if(token===audioToken)stopAudio("La voix n’a pas pu démarrer. Vérifie les réglages de synthèse vocale de ton appareil.");};
  speechSynthesis.speak(u);
}
$("play").onclick=()=>{
  if(!supported||!book)return;
  const index=paused?audioIndex:0;
  audioToken++;speechSynthesis.cancel();playing=true;paused=false;pauseRequested=false;
  audioUI("Lecture en cours");speak(index,audioToken);
};
$("pause").onclick=()=>{
  if(!playing)return;audioToken++;pauseRequested=true;paused=true;playing=false;speechSynthesis.cancel();clearHighlight();audioUI("En pause");
};
$("stop").onclick=()=>stopAudio("Lecture arrêtée.");
window.addEventListener("pagehide",()=>{setProgress();stopAudio();});
window.addEventListener("hashchange",route);
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();installPrompt=event;$("install-button").hidden=false;});
$("install-button").onclick=async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;$("install-button").hidden=true;}};
if(window.matchMedia("(display-mode: standalone)").matches || navigator.standalone){document.querySelector(".install").hidden=true;}
applySettings();route();
if("serviceWorker" in navigator && location.protocol!=="file:"){
  navigator.serviceWorker.register("./sw.js").catch(()=>{console.info("Mode hors connexion indisponible.");});
}
