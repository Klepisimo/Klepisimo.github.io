"use strict";
// Edit this array as new clips are approved. The first item rotates by local calendar day.
// No autoplay, tracking, authentication, API token, or external scripts.
const clips = [
  {title:"Like a Barbarian",description:"Sometimes the questionable decision is to just send it.",video:"assets/barbarian.mp4",poster:"assets/barbarian.jpg"},
  {title:"Deathmatch Is Hard",description:"A very questionable push turns into a 25–15 finish.",video:"assets/deathmatch.mp4",poster:"assets/deathmatch.jpg"}
];
const zone = "America/Chicago";
const firstStream = Date.UTC(2027, 0, 7);
const dayMs=86400000;
const dateParts = new Intl.DateTimeFormat("en-US",{timeZone:zone,year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",second:"numeric",hourCycle:"h23"});
function ctParts(instant) {
  return Object.fromEntries(dateParts.formatToParts(new Date(instant)).filter(x=>x.type!=="literal").map(x=>[x.type,Number(x.value)]));
}
function ctWallToInstant(day, hour){
  const target=day+hour*3600000;
  let guess=target;
  for(let i=0;i<4;i++){
    const x=ctParts(guess);
    const asUTC=Date.UTC(x.year,x.month-1,x.day,x.hour,x.minute,x.second);
    const diff=target-asUTC;
    guess+=diff;
    if(diff===0) break;
  }
  return guess;
}
function nextSchedule(now){
  const d=ctParts(now);
  const today=Date.UTC(d.year,d.month-1,d.day);
  const dow=new Date(today).getUTCDay();
  let day=Math.max(firstStream,today+((4-dow+7)%7)*dayMs);
  let start=ctWallToInstant(day,19), end=ctWallToInstant(day,21);
  if(now>=end){day+=7*dayMs;start=ctWallToInstant(day,19);end=ctWallToInstant(day,21);}
  return {start,end,inWindow:now>=start&&now<end};
}
const fmtLocal=new Intl.DateTimeFormat(undefined,{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"});
function updateCountdown(){
  const now=Date.now(), slot=nextSchedule(now);
  const secs=Math.max(0,Math.floor((slot.start-now)/1000));
  const units=[Math.floor(secs/86400),Math.floor(secs%86400/3600),Math.floor(secs%3600/60),secs%60];
  ["days","hours","minutes","seconds"].forEach((id,i)=>document.getElementById(id).textContent=String(units[i]).padStart(2,"0"));
  document.getElementById("local-time").textContent=fmtLocal.format(new Date(slot.start))+" your time";
  document.getElementById("schedule-note").textContent=slot.inWindow?"Scheduled window now • check Twitch":"Next scheduled stream • timing may change";
}
updateCountdown();
setInterval(updateCountdown,1000);
const video=document.getElementById("clip-player"), audio=document.getElementById("track-player");
let clipIndex=Math.floor(Date.UTC(new Date().getFullYear(),new Date().getMonth(),new Date().getDate())/dayMs)%clips.length;
function showClip(i){
  clipIndex=(i+clips.length)%clips.length;
  const c=clips[clipIndex];
  video.pause();
  video.poster=c.poster;
  video.src=c.video;
  video.load();
  document.getElementById("clip-title").textContent=c.title;
  document.getElementById("clip-desc").textContent=c.description;
  document.getElementById("clip-position").textContent=(clipIndex+1)+" / "+clips.length;
  video.setAttribute("aria-label",c.title);
}
document.getElementById("prev-clip").addEventListener("click",()=>showClip(clipIndex-1));
document.getElementById("next-clip").addEventListener("click",()=>showClip(clipIndex+1));
video.addEventListener("play",()=>audio.pause());
audio.addEventListener("play",()=>video.pause());
showClip(clipIndex);
// Konami sequence. Touch alternative: tap the K// header mark five times within 2.5 seconds.
const code=["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"];
let keys=[],taps=0,lastTap=0;
const dialog=document.getElementById("secret");
const trigger=document.getElementById("secret-trigger");
document.getElementById("boot-image").src=trigger.querySelector("img").src;
function activateSecret(){
  if(dialog.open) return;
  video.pause();audio.pause();
  dialog.showModal();
}
document.addEventListener("keydown",e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||["INPUT","TEXTAREA","SELECT"].includes(e.target.tagName))return;
  const key=e.key.length===1?e.key.toLowerCase():e.key;
  keys.push(key);if(keys.length>code.length)keys.shift();
  if(keys.join("|")===code.join("|")){e.preventDefault();keys=[];activateSecret();}
});
trigger.addEventListener("click",e=>{
  const now=Date.now();
  taps=(now-lastTap>2500)?1:taps+1;lastTap=now;
  if(taps===5){e.preventDefault();taps=0;activateSecret();}
});
document.getElementById("close-secret").addEventListener("click",()=>dialog.close());
dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close();});
