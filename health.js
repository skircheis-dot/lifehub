/* Life hub: Apple-Health-Import (Simple Health Export CSV), in sich geschlossen.
   - Liest ZIP- oder CSV-Dateien nur im Browser, ohne externe Skripte (eigener ZIP-Leser mit DecompressionStream).
   - Felder je Tag: steps, kcal (Aktivität), ex (Trainingsminuten), rhr, hrv, w, fat (Anteil 0-1), vo2, sleep (Minuten).
   Speichert nur Tageswerte der letzten 120 Tage unter localStorage "lifehub_health", keine Rohdaten.
   Schnittstelle: LifehubHealth.laden(files, status) -> Promise<boolean>, LifehubHealth.lesen(), LifehubHealth.entfernen() */
(function(){
"use strict";
const KEY="lifehub_health", TAGE=120;
const pad=n=>String(n).padStart(2,"0");
const dkey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const TYPEN={StepCount:"steps",ActiveEnergyBurned:"kcal",AppleExerciseTime:"ex",RestingHeartRate:"rhr",HeartRateVariabilitySDNN:"hrv",BodyMass:"w",BodyFatPercentage:"fat",VO2Max:"vo2",SleepAnalysis:"sleep"};
const DE={Walking:"Gehen",Running:"Laufen",Cycling:"Radfahren",Swimming:"Schwimmen",Hiking:"Wandern",Rowing:"Rudern",FunctionalStrengthTraining:"Krafttraining",TraditionalStrengthTraining:"Krafttraining",HighIntensityIntervalTraining:"HIIT",CoreTraining:"Core",CrossTraining:"Cross-Training",PaddleSports:"Paddeln",Yoga:"Yoga",Other:"Sonstiges"};

function welcher(name){if(/HKWorkoutActivityType/.test(name))return"workout";const m=name.match(/HK(?:Quantity|Category)TypeIdentifier([A-Za-z]+)_/);return m&&TYPEN[m[1]]?m[1]:null}
function csvZeile(l){const o=[];let f="",q=false;for(let i=0;i<l.length;i++){const c=l[i];if(q){if(c==='"'){if(l[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===","){o.push(f);f=""}else f+=c}o.push(f);return o}
const datum=s=>new Date(String(s).replace(" ","T").replace(/ ([+-]\d\d)(\d\d)$/,"$1:$2"));

/* Minimaler ZIP-Leser: Zentralverzeichnis lesen, Einträge mit Methode 0 (gespeichert) oder 8 (deflate). */
async function zipEintraege(file){
 const n=file.size, tail=Math.min(n,65557), tb=new DataView(await file.slice(n-tail).arrayBuffer());
 let e=-1;for(let i=tail-22;i>=0;i--)if(tb.getUint32(i,true)===0x06054b50){e=i;break}
 if(e<0)throw new Error("kein ZIP");
 let anz=tb.getUint16(e+10,true), cdSize=tb.getUint32(e+12,true), cdOff=tb.getUint32(e+16,true);
 if(cdOff===0xffffffff||anz===0xffff){ // ZIP64
  const l=tb.getUint32(e-20,true)===0x07064b50?Number(tb.getBigUint64(e-20+8,true)):-1;if(l<0)throw new Error("ZIP64");
  const z=new DataView(await file.slice(l,l+56).arrayBuffer());anz=Number(z.getBigUint64(32,true));cdSize=Number(z.getBigUint64(40,true));cdOff=Number(z.getBigUint64(48,true));
 }
 const cd=new DataView(await file.slice(cdOff,cdOff+cdSize).arrayBuffer()), td=new TextDecoder();
 const out=[];let p=0;
 for(let k=0;k<anz&&p<cd.byteLength;k++){
  if(cd.getUint32(p,true)!==0x02014b50)break;
  const meth=cd.getUint16(p+10,true);let csize=cd.getUint32(p+20,true);const nl=cd.getUint16(p+28,true),xl=cd.getUint16(p+30,true),cl=cd.getUint16(p+32,true);let off=cd.getUint32(p+42,true);
  const name=td.decode(new Uint8Array(cd.buffer,cd.byteOffset+p+46,nl));
  if(csize===0xffffffff||off===0xffffffff){let q=p+46+nl;const end=q+xl;while(q<end){const id=cd.getUint16(q,true),sz=cd.getUint16(q+2,true);if(id===1){let r=q+4;if(cd.getUint32(p+24,true)===0xffffffff)r+=8;if(csize===0xffffffff){csize=Number(cd.getBigUint64(r,true));r+=8}if(off===0xffffffff)off=Number(cd.getBigUint64(r,true))}q+=4+sz}}
  out.push({name,meth,csize,off});p+=46+nl+xl+cl;
 }
 return out.map(x=>({name:x.name,async text(){
  const lh=new DataView(await file.slice(x.off,x.off+30).arrayBuffer());const start=x.off+30+lh.getUint16(26,true)+lh.getUint16(28,true);
  const blob=file.slice(start,start+x.csize);
  if(x.meth===0)return blob.text();
  if(x.meth!==8||!window.DecompressionStream)throw new Error("Format");
  return new Response(blob.stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
 }}));
}

function verarbeite(name,text,acc){
 const art=welcher(name);if(!art)return false;
 const L=text.split(/\r?\n/);let i=0;if(L[0]&&L[0].startsWith("sep="))i++;const head=csvZeile(L[i++]||"");const ix=k=>head.indexOf(k);
 const iS=ix("startDate"),iE=ix("endDate"),iV=ix("value"),iSrc=ix("sourceName"),grenze=Date.now()-TAGE*864e5;
 if(art==="workout"){const iA=ix("activityType"),iD=ix("duration"),iU=ix("durationUnit");
  for(;i<L.length;i++){if(!L[i])continue;const c=csvZeile(L[i]),s=datum(c[iS]);if(!(s>=grenze))continue;let d=+c[iD]||0;if(/min/.test(c[iU]||""))d*=60;acc.workouts.push({d:dkey(s),t:DE[c[iA]]||c[iA]||"Workout",min:Math.round(d/60)})}return true}
 const f=TYPEN[art];
 for(;i<L.length;i++){if(!L[i])continue;const c=csvZeile(L[i]),s=datum(c[iS]),e=datum(c[iE]);if(!(e>=grenze))continue;
  if(f==="sleep"){if(!/^asleep/.test(c[iV]))continue;const k=dkey(e),src=c[iSrc];const x=acc.sl[k]||(acc.sl[k]={});x[src]=(x[src]||0)+(e-s)/6e4;continue}
  const v=+c[iV];if(!isFinite(v))continue;const k=dkey(s);
  if(f==="steps"||f==="kcal"||f==="ex"){const x=acc.sum[f][k]||(acc.sum[f][k]={});x[c[iSrc]]=(x[c[iSrc]]||0)+v} // je Quelle summieren, dann Maximum (iPhone und Watch doppeln sich)
  else{const x=acc.avg[f][k]||(acc.avg[f][k]=[0,0]);x[0]+=v;x[1]++}}
 return true;
}

function lesen(){try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}}
function entfernen(){try{localStorage.removeItem(KEY)}catch(e){}}

async function laden(files,status){
 status=status||(()=>{});
 const acc={sum:{steps:{},kcal:{},ex:{}},avg:{rhr:{},hrv:{},w:{},fat:{},vo2:{}},sl:{},workouts:[]};let n=0;
 for(const file of files){
  if(/\.zip$/i.test(file.name)){
   for(const e of await zipEintraege(file)){const nm=e.name.split("/").pop();if(!welcher(nm))continue;status(`Lese ${nm.split("_")[0].replace(/^HK\w+?Identifier|^HKWorkoutActivityType/,"")} …`);if(verarbeite(nm,await e.text(),acc))n++;await new Promise(r=>setTimeout(r))}
  }else if(welcher(file.name)&&verarbeite(file.name,await file.text(),acc))n++;
 }
 if(!n){status("In den Dateien war nichts dabei, was der Hub kennt. Lade die ZIPs aus Simple Health Export CSV.");return false}
 const alt=lesen()||{days:{},workouts:[]},days=alt.days||{};
 const setz=(k,f,v)=>{(days[k]||(days[k]={}))[f]=v};
 for(const f in acc.sum)for(const k in acc.sum[f])setz(k,f,Math.round(Math.max(...Object.values(acc.sum[f][k]))));
 for(const f in acc.avg)for(const k in acc.avg[f]){const[a,c]=acc.avg[f][k];setz(k,f,Math.round(a/c*10)/10)}
 for(const k in acc.sl)setz(k,"sleep",Math.round(Math.max(...Object.values(acc.sl[k]))));
 const g=dkey(new Date(Date.now()-TAGE*864e5));for(const k in days)if(k<g)delete days[k];
 try{localStorage.setItem(KEY,JSON.stringify({at:Date.now(),days,workouts:acc.workouts.length?acc.workouts:(alt.workouts||[])}))}catch(e){status("Speichern hat nicht geklappt, der Browser-Speicher ist voll.");return false}
 return true;
}
window.LifehubHealth={laden,lesen,entfernen,KEY};
})();
