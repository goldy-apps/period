(()=>{'use strict';
const $=s=>document.querySelector(s), key='goldy.period.records.v1', settingsKey='goldy.period.settings.v1', langKey='goldy.period.ui';let storageOk=true;
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{storageOk=false;return d}},set=(k,v)=>{try{if(k===key||k===settingsKey){const handled=window.GoldyPeriodSync?.save(k===key?v:records,k===settingsKey?v:settings);if(handled!==null&&handled!==undefined)return handled}localStorage.setItem(k,JSON.stringify(v));return true}catch{storageOk=false;return false}},getLang=()=>{try{return ['zh','en'].includes(localStorage.getItem(langKey))?localStorage.getItem(langKey):null}catch{return null}};
let lang=getLang()||'en', records=get(key,[]), settings=get(settingsKey,{cycle:28,duration:5,minCycle:24,maxCycle:38,minPeriod:3,maxPeriod:8});if(!Array.isArray(records))records=[];
const D=86400000, dayNum=s=>Date.parse(s+'T00:00:00Z')/D, date=n=>new Date(n*D).toISOString().slice(0,10), localDate=()=>{let d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}, today=()=>localDate(), add=(s,n)=>date(dayNum(s)+n), diff=(a,b)=>dayNum(a)-dayNum(b), valid=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(dayNum(s))&&date(dayNum(s))===s;
const tr=(zh,en)=>lang==='zh'?zh:en, esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), fmt=s=>new Intl.DateTimeFormat(lang==='zh'?'zh-CN':'en-AU',{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(s+'T00:00Z'));
const sorted=()=>records.slice().sort((a,b)=>a.start.localeCompare(b.start)), lengths=()=>{const r=sorted();return r.slice(0,-1).map((x,i)=>({start:x.start,n:diff(r[i+1].start,x.start)}))}, avg=a=>a.length?Math.round(a.reduce((s,x)=>s+x,0)/a.length):null, duration=r=>r.end?diff(r.end,r.start)+1:null;
const outCycle=n=>n<settings.minCycle||n>settings.maxCycle,outPeriod=n=>n<settings.minPeriod||n>settings.maxPeriod;
function prediction(){let r=sorted(), last=r.at(-1);if(!last)return null;const c=lengths().slice(-6).map(x=>x.n),dur=r.map(duration).filter(x=>x!==null).slice(-6);const cycle=avg(c)??settings.cycle,p=avg(dur)??settings.duration;return {next:add(last.start,cycle),length:p,cycle,observed:c.length,irregular:c.length>1&&Math.max(...c)-Math.min(...c)>7};}
let tab='home', selected=today(), month=selected.slice(0,7), editing=null;const root=$('#app'), modal=$('#editor'), conf=$('#settingsDialog');
const icons={home:'<path d="M3 10 12 3l9 7v11h-6v-7H9v7H3z"/>',records:'<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M8 3v4m8-4v4M4 10h16m-12 4h8m-8 4h5"/>',analysis:'<path d="M4 20V4m0 16h16M8 16v-4m5 4V8m5 8V5"/>',me:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>'};
function status(){let p=prediction(),r=sorted(),active=r.find(x=>x.start<=today()&&(!x.end||x.end>=today()));if(active)return [tr('经期第','Period day ')+(diff(today(),active.start)+1)+tr('天',''),tr('记录每天的变化，照顾好自己。','Track changes and take care of yourself.')];if(!p)return [tr('记录你的生理期','Track your period'),tr('从第一次记录开始，了解自己的周期。','Start with your first period record.')];let n=diff(p.next,today());return [n<0?tr('超过预计日期 ','Past estimate by ')+(-n)+tr('天',' days'):n===0?tr('预计今天来经','Period estimated today'):tr('预计还有 ','Estimated in ')+n+tr('天',' days'),tr('根据记录估算，实际日期可能不同。','Estimated from your records; actual dates may differ.')];}
let periodMode='month',periodTime=GoldyTime.local(new Date()).slice(11);try{const p=localStorage.getItem('goldy.period.report-period');if(['year','month','day','hour','week'].includes(p))periodMode=p}catch{}
function periodTimeNav(){const value=selected+'T'+periodTime;const [a,b]=GoldyTime.range(GoldyTime.parse(value),periodMode);const start=GoldyTime.local(new Date(a)).slice(0,10),end=GoldyTime.local(new Date(b)).slice(0,10);let info;if(periodMode==='hour')info=tr('经期按日期记录，暂无小时级记录。','Period records are daily; no hourly records.');else{const count=records.filter(x=>x.start>=start&&x.start<end).length;const days=new Set();for(const r of records){let s=r.start>start?r.start:start,e=(r.end||today())<add(end,-1)?(r.end||today()):add(end,-1);for(let i=0;i<=diff(e,s);i++)days.add(add(s,i))}info=tr('所选周期：经期开始 ','Selected period: starts ')+count+tr(' 次 · 已记录经期 ',' · recorded period days ')+days.size+tr(' 天','');}return GoldyTime.markup({value,period:periodMode,lang,theme:'pink'})+`<p class="gt-summary-note">${info}</p>`}

function home(){let p=prediction(), r=sorted(), first=month+'-01', offset=new Date(first+'T00:00Z').getUTCDay(), next=add(first,32).slice(0,7)+'-01', total=diff(next,first), cal='';const weekdays=lang==='zh'?['日','一','二','三','四','五','六']:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];cal+=weekdays.map(w=>`<div class="weekday">${w}</div>`).join('');cal+='<span></span>'.repeat(offset);for(let i=1;i<=total;i++){let s=add(first,i-1),actual=r.some(x=>s>=x.start&&s<=(x.end||today())),pred=p&&s>=p.next&&s<add(p.next,p.length)&&s>=today(),fertile=p&&p.observed>=3&&!p.irregular&&s>=add(p.next,-19)&&s<=add(p.next,-13)&&s>=today();cal+=`<button class="day ${actual?'period':pred?'pred':fertile?'fertile':''} ${s===today()?'today':''} ${s===selected?'selected':''}" data-date="${s}" aria-label="${s}" aria-pressed="${s===selected}">${i}${s===today()?`<small>${tr('今天','Today')}</small>`:''}</button>`;}let hit=r.find(x=>selected>=x.start&&selected<=(x.end||today()));return `${periodTimeNav()}<h1>${status()[0]}</h1><p class="muted">${status()[1]}</p><section class="card hero-card"><div class="cal">${cal}</div><div class="legend"><span style="--sw:#f6c8c4">${tr('实际经期','Recorded')}</span><span style="--sw:#ffecdc">${tr('预测经期','Estimated')}</span><span style="--sw:#f1e7fa">${tr('估计易孕期','Estimated fertile window')}</span></div></section><section class="card"><div class="row"><h2>${fmt(selected)}</h2><span class="muted">${hit?tr('已有记录','Recorded'):tr('未记录','Not recorded')}</span></div>${hit?`<p class="record-meta">${esc(hit.start)} — ${hit.end?esc(hit.end):tr('进行中','Ongoing')}</p>`:''}<button class="primary" data-action="${hit?'edit':'new'}" data-id="${hit?esc(hit.id):''}">${hit?tr('修改经期记录','Edit period'):tr('记录经期','Log period')}</button></section><section class="card"><h2>${tr('周期概览','Cycle overview')}</h2>${stats(false)}<p class="muted">${p?(p.observed?tr('近期周期均值用于预测。','Prediction uses recent average cycle length.'):tr('暂用设置中的周期长度。','Uses your configured cycle length for now.')):tr('添加记录后自动统计。','Statistics appear after logging.')}</p><button class="link" data-tab="analysis">${tr('查看分析 ›','View analysis ›')}</button></section><div data-goldy-onboard-anchor id="onboardingSlot"></div>`;}
function stats(full){let r=sorted(),c=lengths().map(x=>x.n),d=r.map(duration).filter(x=>x!==null);return `<div class="stats">${(full?[[r.length,tr('累计记录','Records')],[c.filter(outCycle).length,tr('超出周期范围','Cycles outside range')],[d.filter(outPeriod).length,tr('超出经期范围','Periods outside range')]]:[[avg(c)??'—',tr('平均周期（天）','Avg cycle (days)')],[avg(d)??'—',tr('平均经期（天）','Avg period (days)')],[r.length,tr('累计记录','Records')]]).map(([a,b])=>`<div><strong>${a}</strong><span>${b}</span></div>`).join('')}</div>`;}
function history(){let r=sorted(),c=new Map(lengths().map(x=>[x.start,x.n]));let year='';let rows=r.reverse().map(x=>{let y=x.start.slice(0,4),head=y!==year?`<tr><td colspan="4" style="color:#a56937;font-weight:700;text-align:left">${y}</td></tr>`:'';year=y;let n=c.get(x.start),d=duration(x);return head+`<tr><td>${fmt(x.start)}</td><td class="${d!==null&&outPeriod(d)?'out':''}">${d??tr('进行中','Ongoing')}</td><td class="${n!==undefined&&outCycle(n)?'out':''}">${n??tr('当前','Current')}</td><td><button data-action="edit" data-id="${esc(x.id)}">${tr('修改','Edit')}</button></td></tr>`}).join('');return `<section class="card">${stats(true)}</section><section class="card"><div class="row"><h2>${tr('经期历史','Period history')}</h2><button class="secondary" data-action="new">＋ ${tr('添加','Add')}</button></div>${r.length?`<table class="history"><thead><tr><th>${tr('开始日期','Start')}</th><th>${tr('经期天数','Period days')}</th><th>${tr('周期天数','Cycle days')}</th><th></th></tr></thead><tbody>${rows}</tbody></table>`:`<div class="empty">${tr('还没有经期记录。','No period records yet.')}</div>`}<p class="muted">${tr('周期天数为本次开始至下次开始的间隔。','Cycle length is the interval between consecutive start dates.')}</p></section>`;}
function analysis(){let c=lengths().slice(-12),d=sorted().map(x=>({start:x.start,n:duration(x)})).filter(x=>x.n!==null).slice(-12),max=Math.max(40,...c.map(x=>x.n)),p=prediction();function bars(arr,m,check){return arr.length?`<div class="bars">${arr.map(x=>`<div class="barrow"><span>${fmt(x.start)}</span><div class="track"><div class="fill ${check(x.n)?'out':''}" style="width:${x.n/m*100}%"></div></div><span>${x.n} ${tr('天','d')}</span></div>`).join('')}</div>`:`<div class="empty">${tr('记录不足，暂无法绘制趋势。','Not enough records to show a trend.')}</div>`}return `<section class="card hero-card"><h2>${tr('经期分析','Period analysis')}</h2>${stats(false)}</section><section class="card"><h2>${tr('周期长度趋势','Cycle length trend')}</h2>${bars(c,max,outCycle)}<p class="muted">${tr('自设参考范围','Your reference range')}: ${settings.minCycle}–${settings.maxCycle} ${tr('天','days')}</p></section><section class="card"><h2>${tr('经期天数趋势','Period duration trend')}</h2>${bars(d,Math.max(8,...d.map(x=>x.n)),outPeriod)}</section><section class="card"><h2>${tr('周期规律性','Cycle variation')}</h2>${c.length>=2?`<p>${tr('近期最长与最短周期相差','Difference between longest and shortest recent cycle')}: <strong>${Math.max(...c.map(x=>x.n))-Math.min(...c.map(x=>x.n))}</strong> ${tr('天','days')}</p>`:`<p class="muted">${tr('至少两个完整周期才可比较。','At least two completed cycles are needed.')}</p>`}<div class="note">${tr('统计和预测仅用于记录参考，不是医疗诊断。易孕期估计不能作为避孕依据。','Statistics and predictions are for tracking only, not medical diagnosis. Fertile-window estimates must not be used for contraception.')}</div>${p?.irregular?`<p class="muted">${tr('近期周期波动较大，暂不显示易孕期估计。','Recent cycles vary widely, so fertile-window estimates are hidden.')}</p>`:''}</section>`;}

function parsePeriodScreenshot(raw) {
 const rows=[],unparsed=[];let year=null;
 const norm=s=>String(s).normalize('NFKC').replace(/[丨|，,]/g,' ').replace(/[曰目囗口]/g,'日').replace(/[−–—]/g,'-').replace(/\s+/g,' ').trim();
 const validDate=s=>{const t=Date.parse(s+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s};
 const lines=String(raw).split(/\r?\n/).map(norm).filter(Boolean);
 for(let i=0;i<lines.length;i++){
  let s=lines[i];
  const y=s.match(/^(19\d{2}|20\d{2})\s*年?$/);if(y){year=Number(y[1]);continue}
  // Accept OCR variants of the date delimiters; keep source dates unchanged.
  const explicit=s.match(/^((?:19|20)\d{2})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})\s*日?\s*/);
  const short=s.match(/^(\d{1,2})\s*[月/-]\s*(\d{1,2})\s*(?:日|号)\s*/)||s.match(/^(\d{1,2})\s*[/-]\s*(\d{1,2})(?=\s|$)\s*/)||s.match(/^(\d{1,2})\s*月\s*(\d{1,2})(?=\s|$)\s*/);
  let yy,m,d,match;if(explicit){[,yy,m,d]=explicit;year=Number(yy);match=explicit}else if(short&&year){yy=year;[,m,d]=short;match=short}else{if(short||/\d{1,2}\s*月\s*\d{1,2}/.test(s))unparsed.push(s);continue}
  let tail=s.slice(match[0].length).trim();
  // Some OCR layouts put the two numeric cells on separate text lines.
  if(!tail&&/^\d{1,2}(?:\s+\d{1,3})?$/.test(lines[i+1]||''))tail=lines[++i];
  if(/^\d{1,2}$/.test(tail)&&/^\d{1,3}$/.test(lines[i+1]||'')&&!/^(19|20)\d{2}$/.test(lines[i+1]))tail+=' '+lines[++i];
  const nums=tail.match(/^(\d{1,2})(?=\s|$)(?:\s+(\d{1,3})(?=\s|$))?/);
  const start=String(yy)+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0'),days=Number(nums?.[1]),cycle=Number(nums?.[2])||null;
  if(!validDate(start)||!Number.isInteger(days)||days<1||days>60){unparsed.push(s);continue}
  rows.push({start,days,cycle:cycle&&cycle<=365?cycle:null});
 }
 return {rows,unparsed};
}
function mergePeriodPasses(passes){
 const byDate=new Map(),notes=[];
 for(const p of passes){notes.push(...p.unparsed);for(const row of p.rows){
  const old=byDate.get(row.start);
  if(!old){byDate.set(row.start,{...row});continue}
  if(old.days!==row.days){old.uncertain=true;continue}
  if(!old.cycle&&row.cycle)old.cycle=row.cycle;
 }}
 const rows=[...byDate.values()].sort((a,b)=>a.start.localeCompare(b.start)),D=86400000,day=s=>Date.parse(s+'T00:00:00Z')/D,remove=new Set();
 // Resolve competing recognized dates only if both surrounding source intervals independently support one.
 // Never generate a new date or duration from the cycle length.
 for(let i=1;i<rows.length-2;i++){
  const prev=rows[i-1],a=rows[i],b=rows[i+1],next=rows[i+2];
  if(a.backup||b.backup||a.days!==b.days||day(b.start)-day(a.start)>3)continue;
  if(!prev.cycle||!a.cycle||!b.cycle)continue;
  const score=r=>Number(day(r.start)-day(prev.start)===prev.cycle)+Number(day(next.start)-day(r.start)===r.cycle);
  if(score(a)===2&&score(b)===0)remove.add(b);else if(score(b)===2&&score(a)===0)remove.add(a);
 }
 return {rows:rows.filter(r=>!remove.has(r)).reverse(),unparsed:notes};
}
let importRows=[],importBusy=false,importLib=null,importNotes=[];
const importDialog=$('#importDialog');
function importMessage(s){$('#importStatus').textContent=s}
function importReview(){
 const host=$('#importReview'), has=importRows.length>0;
 const fmtFull=s=>valid(s)?(lang==='zh'?s.slice(0,4)+'年'+Number(s.slice(5,7))+'月'+Number(s.slice(8,10))+'日':s):tr('选择日期','Choose date');
 host.innerHTML=has?'<div class="import-list-head"><span>'+tr('开始日期','Start date')+'</span><span>'+tr('经期天数','Days')+'</span><span></span></div>'+importRows.map((r,i)=>'<div class="import-list-row"><button type="button" class="import-date" data-import-edit="'+i+'">'+esc(fmtFull(r.start))+'</button><button type="button" class="import-days" data-import-edit="'+i+'">'+esc(r.days??'—')+'</button><button type="button" class="import-remove" data-import-remove="'+i+'" aria-label="'+tr('移除','Remove')+'">−</button></div>'+ (r.uncertain?'<p class="import-row-note">'+tr('不同识别结果的天数不一致，可点此行修改。','OCR passes disagree on duration. Tap the row to edit.')+'</p>':'')).join(''):'';
 $('#importSave').disabled=importBusy||!has;
 $('#importAdd').disabled=importBusy;
}
function editImportRow(i){
 const r=importRows[i];if(!r)return;
 const editor=document.createElement('div');editor.className='import-edit-panel';
 editor.innerHTML='<label>'+tr('开始日期','Start date')+'<input type="date" class="import-edit-date" value="'+esc(r.start)+'"></label><label>'+tr('经期天数','Period days')+'<input type="number" inputmode="numeric" min="1" max="60" class="import-edit-days" value="'+esc(r.days??'')+'"></label><button type="button" class="secondary import-edit-done">'+tr('完成','Done')+'</button>';
 const row=$('#importReview').querySelector('[data-import-edit="'+i+'"]').closest('.import-list-row');
 $('#importReview').querySelector('.import-edit-panel')?.remove();row.after(editor);
 editor.querySelector('.import-edit-done').onclick=()=>{const s=editor.querySelector('.import-edit-date').value,d=Number(editor.querySelector('.import-edit-days').value);if(!valid(s)||!Number.isInteger(d)||d<1||d>60){importMessage(tr('请输入有效日期和经期天数。','Enter a valid date and duration.'));return}r.start=s;r.days=d;r.uncertain=false;importReview()};
}
async function scanPeriodImage(worker,file){
 const passes=[],texts=[];
 async function run(input,mode){
  await worker.setParameters({tessedit_pageseg_mode:mode,preserve_interword_spaces:'1'});
  const result=await worker.recognize(input,{}, {text:true,blocks:true});
  const raw=result.data.text||'';texts.push(raw);passes.push(parsePeriodScreenshot(raw));
  // Reconstruct lines from OCR word bounding boxes, independent of text column order.
  const words=(result.data.blocks||[]).flatMap(b=>(b.paragraphs||[]).flatMap(p=>(p.lines||[]).flatMap(l=>l.words||[]))).filter(w=>w.bbox&&w.text);
  if(words.length){
   const lines=[];
   for(const w of words.sort((a,b)=>((a.bbox.y0+a.bbox.y1)-(b.bbox.y0+b.bbox.y1)))){
    const cy=(w.bbox.y0+w.bbox.y1)/2,ht=w.bbox.y1-w.bbox.y0;
    let line=lines.find(x=>Math.abs(x.y-cy)<Math.max(6,Math.min(x.h,ht)*0.55));
    if(!line){line={y:cy,h:ht,words:[]};lines.push(line)}line.words.push(w);
   }
   const rebuilt=lines.sort((a,b)=>a.y-b.y).map(l=>l.words.sort((a,b)=>a.bbox.x0-b.bbox.x0).map(w=>w.text).join(' ')).join('\n').replace(/(\d)\s+(?=\d\s*月)/g,'$1').replace(/(\d)\s+(?=\d\s*日)/g,'$1');
   passes.push(parsePeriodScreenshot(rebuilt));
  }
 }
 await run(file,6);
 // Re-run independently in automatic layout mode and with a high-contrast enlarged table crop.
 try{await run(file,3)}catch{}
 try{
  const bmp=await createImageBitmap(file),canvas=document.createElement('canvas');
  const x=Math.round(bmp.width*.035),y=Math.round(bmp.height*.24),w=Math.round(bmp.width*.94),hh=bmp.height-y;
  const scale=Math.min(2,2000/w);canvas.width=Math.round(w*scale);canvas.height=Math.round(hh*scale);
  const ctx=canvas.getContext('2d');ctx.filter='grayscale(1) contrast(1.65)';ctx.drawImage(bmp,x,y,w,hh,0,0,canvas.width,canvas.height);bmp.close?.();
  await run(canvas,6);
 }catch{}
 return {...mergePeriodPasses(passes),raw:texts[0]||''};
}
function openImport(){
 importRows=[];importNotes=[];$('#importFiles').value='';$('#importText').value='';
 $('#importTitle').textContent=tr('导入私人记录','Import private records');
 $('#importInfo').textContent=tr('选择经期分析截图（可多张）或原来导出的 JSON 文件。截图在设备浏览器内识别；首次需要联网下载识别组件，不上传照片。识别后即可导入，点单条记录可修改。','Choose period-history screenshots (multiple allowed) or a previously exported JSON file. OCR runs on this device; the first use downloads the engine, not your photos. Import the recognized records; tap any row to edit.');
 $('#importFileLabel').textContent=tr('选择截图或备份文件','Choose screenshots or backup');
 $('#importTextLabel').textContent=tr('识别文字／手动粘贴（含年份）','OCR text / paste text (include years)');
 $('#importParse').textContent=tr('解析文字','Parse text');
 $('#importAdd').textContent=tr('＋ 添加一条','＋ Add row');
 $('#importSave').textContent=tr('确认导入','Confirm import');
 importMessage('');importReview();importDialog.showModal();
}
function getOCR(){if(window.Tesseract)return Promise.resolve(window.Tesseract);if(!importLib)importLib=new Promise((resolve,reject)=>{let s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';const t=setTimeout(()=>{s.remove();reject(Error('timeout'))},30000);s.onload=()=>{clearTimeout(t);window.Tesseract?resolve(window.Tesseract):reject(Error('missing engine'))};s.onerror=()=>{clearTimeout(t);reject(Error('load failed'))};document.head.append(s)}).catch(e=>{importLib=null;throw e});return importLib}
function applyText(raw){
 const p=parsePeriodScreenshot(raw);
 importRows.push(...p.rows);
 importNotes.push(...p.unparsed);
 return p.rows.length;
}
$('#importFiles').addEventListener('change',async e=>{
 if(importBusy)return;const files=Array.from(e.target.files||[]);if(!files.length)return;
 importBusy=true;$('#importFiles').disabled=$('#importParse').disabled=$('#importAdd').disabled=true;importReview();
 let worker=null,failed=0;
 try{for(const file of files){
  try{
   if(/\.json$/i.test(file.name)||file.type==='application/json'){
    const data=JSON.parse(await file.text());if(data.format!=='goldy.period.v1'||!Array.isArray(data.records))throw Error('format');
    for(const r of data.records){if(!r||!valid(r.start)||(r.end&&(!valid(r.end)||r.end<r.start))){importNotes.push(tr('备份中存在无效日期','Invalid date in backup'));continue}importRows.push({start:r.start,days:r.end?diff(r.end,r.start)+1:null,backup:r});}
   }else{
    if(!file.type.startsWith('image/')&&!/\.(png|jpe?g|webp)$/i.test(file.name))throw Error('format');
    importMessage(tr('正在加载/识别截图…','Loading / recognizing screenshot…'));
    if(!worker){const lib=await getOCR();worker=await lib.createWorker(['chi_sim','eng'],1,{logger:m=>{if(importDialog.open)importMessage(tr('正在识别… ','Recognizing… ')+(Number.isFinite(m.progress)?Math.round(m.progress*100)+'%':'') )}});await worker.setParameters({tessedit_pageseg_mode:6,preserve_interword_spaces:'1'})}
    const result=await scanPeriodImage(worker,file);
    $('#importText').value+=($('#importText').value?'\n':'')+result.raw;
    importRows=mergePeriodPasses([{rows:importRows,unparsed:[]},result]).rows;
    importNotes.push(...result.unparsed);if(!result.rows.length)failed++;
   }
  }catch(err){failed++;if(worker){try{await worker.terminate()}catch{}worker=null}}
 }}finally{if(worker)try{await worker.terminate()}catch{}importBusy=false;$('#importFiles').disabled=$('#importParse').disabled=$('#importAdd').disabled=false;$('#importFiles').value='';importReview();importMessage(tr('已识别 ','Recognized ')+importRows.length+tr(' 条记录',' records')+(failed?tr('；部分图片未识别成功，可再次选择。','; some images could not be read. You may select them again.'):tr('，可直接确认导入。','; ready to import.')))}
});
$('#importParse').addEventListener('click',()=>{if(importBusy)return;const p=parsePeriodScreenshot($('#importText').value);importRows=p.rows;importNotes=p.unparsed;importReview();importMessage(tr('已解析 ','Parsed ')+p.rows.length+tr(' 条，未解析 ',' rows; unparsed ')+p.unparsed.length+tr(' 行。',' rows.'))});
$('#importAdd').addEventListener('click',()=>{importRows.push({start:'',days:3});importReview();editImportRow(importRows.length-1)});
$('#importReview').addEventListener('input',e=>{const a=e.target.dataset.importStart,b=e.target.dataset.importDays;if(a!==undefined)importRows[Number(a)].start=e.target.value;if(b!==undefined)importRows[Number(b)].days=e.target.value===''?null:Number(e.target.value)});
$('#importReview').addEventListener('click',e=>{const b=e.target.closest('[data-import-remove]');if(b){importRows.splice(Number(b.dataset.importRemove),1);importReview();return}const ebtn=e.target.closest('[data-import-edit]');if(ebtn)editImportRow(Number(ebtn.dataset.importEdit))});
$('#importSave').addEventListener('click',()=>{
 if(importBusy||!importRows.length)return;
 // Cycle lengths from screenshot are not a validation blocker; preserve the actual recognized dates.
 const next=records.slice();let added=0,duplicates=0;
 for(const r of importRows){
  const s=r.start,days=r.days,ongoing=days===null&&r.backup&&!r.backup.end;
  if(!valid(s)||s>today()||(!ongoing&&(!Number.isInteger(days)||days<1||days>60))){importMessage(tr('存在无效日期或经期天数，请修改后再导入。','Invalid date or duration. Correct before importing.'));return}
  const en=ongoing?'':add(s,days-1);if(en&&en>today()){importMessage(tr('结束日期不能晚于今天。','End date cannot be in the future.'));return}
  const same=next.find(x=>x.start===s);
  if(same){if((same.end||'')===en){duplicates++;continue}importMessage(tr('与已有同日起始记录冲突，请移除该行或先修改原记录：','Conflicting start date; remove the row or edit the original record first: ')+s);return}
  if(next.some(x=>s<=(x.end||today())&&x.start<=(en||today()))){importMessage(tr('经期与已有记录重叠，请核对：','Period overlaps an existing record: ')+s);return}
  const b=r.backup||{};
  next.push({id:globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2),start:s,end:en,flow:['light','medium','heavy'].includes(b.flow)?b.flow:'',pain:['none','mild','moderate','severe'].includes(b.pain)?b.pain:'',notes:typeof b.notes==='string'?b.notes:''});added++;
 }
 if(!storageOk||!set(key,next)){importMessage(tr('保存失败，原有记录未改变。','Save failed; existing records unchanged.'));return}
 records=next;importRows=[];importDialog.close();tab='records';render();window.scrollTo(0,0);
 const note=document.createElement('p');note.className='muted';note.setAttribute('role','status');note.textContent=tr('成功导入 ','Imported ')+added+tr(' 条，跳过重复 ',' rows; skipped ')+duplicates+tr(' 条。',' duplicates.');root.querySelector('main')?.prepend(note);
});
importDialog.addEventListener('cancel',e=>{if(importBusy)e.preventDefault()});
importDialog.querySelector('.close').addEventListener('click',e=>{if(!importBusy)importDialog.close()});


const periodDefaults={cycle:28,duration:5,minCycle:24,maxCycle:38,minPeriod:3,maxPeriod:8};
let syncRenderTimer=null;
function syncStatusText(){const x=window.GoldyPeriodSync?.info()||{status:'guest'};const labels={guest:['仅本机','Local only'],unverified:['请先验证邮箱','Verify email'],consent:['尚未启用云同步','Cloud sync not enabled'],pending:['等待同步','Sync pending'],syncing:['正在同步…','Syncing…'],synced:['已同步','Synced'],offline:['离线，等待同步','Offline · pending'],timeout:['同步响应超时','Sync timed out'],conflict:['记录冲突，原数据已保留','Conflict · records retained'],error:['同步失败，数据保留在本机','Sync failed · local data retained']};return tr(...(labels[x.status]||labels.guest))}
function syncStatusRender(){clearTimeout(syncRenderTimer);syncRenderTimer=setTimeout(()=>{const el=$('#periodSyncStatus');if(el)el.textContent=syncStatusText()},0)}
function switchPeriodData(v){for(const d of [modal,conf,importDialog])if(d?.open)d.close();importRows=[];editing=null;records=v.records;settings=v.settings;render()}
window.GoldyPeriodData={valid,guestData:()=>({records:get(key,[]),settings:get(settingsKey,periodDefaults)}),guest:()=>switchPeriodData({records:get(key,[]),settings:get(settingsKey,periodDefaults)}),account:switchPeriodData,remote(v){records=v.records;settings=v.settings;if(!modal.open&&!conf.open&&!importDialog.open)render();else syncStatusRender()},statusChanged:syncStatusRender};
function startPeriodSync(){const sync=window.GoldyPeriodSync,x=sync?.info();if(!x?.uid){document.getElementById('goldy-header-account')?.click();return}if(x.enabled){void sync.sync();return}const guest=window.GoldyPeriodData.guestData();if(!confirm(tr('启用云同步后，经期、备注及周期设置将保存到您的 Goldy Account 云端，换设备可恢复。是否启用？','Enable cloud sync? Period records, notes and settings will be backed up to your Goldy Account and restored on other devices.')))return;const include=guest.records.length>0&&confirm(tr('是否同时将本设备未登录时的历史记录合并到当前账号？','Also merge this device’s guest history into the current account?'));if(sync.enable(include))render()}

function me(){return `<section class="card hero-card"><div class="profile"><div class="avatar">G</div><div><h2 style="margin:0">Goldy Magic Period</h2><small>${window.GoldyPeriodSync?.isAccount()?tr('金耀账号私人记录','Goldy Account private records'):tr('本机私人记录','Private device records')}</small></div></div></section><section class="card"><h2>${tr('经期记录','Period records')}</h2>${stats(true)}<button class="link" data-tab="records">${tr('查看更多 ›','View all ›')}</button></section><section class="card"><h2>${tr('设置','Settings')}</h2><div class="settings-line"><span>${tr('经期设置','Period settings')}</span><button class="link" data-action="settings">${tr('修改 ›','Edit ›')}</button></div><div class="settings-line"><span>${tr('导出私人记录','Export private records')}</span><button class="link" data-action="export">${tr('导出 ›','Export ›')}</button></div><div class="settings-line"><span>${tr('导入私人记录','Import private records')}</span><button class="link" data-action="import">${tr('导入 ›','Import ›')}</button></div><div class="settings-line"><span>${tr('数据保存','Data storage')}</span><span class="badge-local" id="periodSyncStatus">${syncStatusText()}</span></div><div class="settings-line"><span>${tr('云端同步','Cloud sync')}</span><button class="link" data-action="sync">${window.GoldyPeriodSync?.info().enabled?tr('立即同步 ›','Sync now ›'):tr('启用 ›','Enable ›')}</button></div><p class="muted">${tr('未登录仅存本机；登录并首次启用云同步后，记录自动备份至您的私人账号。同步失败时保留本机数据。','Guest records stay on this device. After signing in and enabling cloud sync, records are backed up to your private account. Local data is retained if sync fails.')}</p></section><p class="muted" style="text-align:center">${tr('版本 · 20261214-2107','Version · 20261214-2107')}</p>`;}
const title=()=>({home:tr('首页','Home'),records:tr('经期记录','Records'),analysis:tr('经期分析','Analysis'),me:tr('我的','Me')})[tab];
function render(){document.documentElement.lang=lang==='zh'?'zh-Hans':'en';let st=status();root.innerHTML=`<header><div data-goldy-header-anchor></div></header>${tab==='home'?'':`<div class="wrap"><h1>${title()}</h1><p class="muted">${tr('了解自己的节奏','Understand your rhythm')}</p></div>`}<div id="storageWarning" ${storageOk?'hidden':''}>${tr('本机存储不可用，记录可能无法保存。','Device storage is unavailable; records may not persist.')}</div><main class="wrap">${({home,records:history,analysis,me})[tab]()}</main><nav class="nav" aria-label="Navigation">${Object.keys(icons).map(k=>`<button class="tab ${tab===k?'active':''}" data-tab="${k}" aria-current="${tab===k?'page':'false'}"><svg viewBox="0 0 24 24" aria-hidden="true">${icons[k]}</svg>${({home:tr('首页','Home'),records:tr('记录','Records'),analysis:tr('分析','Analysis'),me:tr('我的','Me')})[k]}</button>`).join('')}</nav>`;
window.GoldyOnboarding?.refresh();
}
function changeLang(v){lang=v;try{localStorage.setItem(langKey,v)}catch{storageOk=false}render();return true;}window.GoldyOnboardingAdapter={current:()=>lang,existing:getLang,set:changeLang,restore:changeLang,openSettings,afterSet:()=>window.dispatchEvent(new Event('goldy:languagechange'))};
function openEditor(id){let r=records.find(x=>x.id===id);editing=r?.id??null;$('#editTitle').textContent=r?tr('修改经期','Edit period'):tr('记录经期','Log period');$('#startLabel').textContent=tr('开始日期','Start date');$('#endLabel').textContent=tr('结束日期（可留空）','End date (optional)');$('#flowLabel').textContent=tr('经量','Flow');$('#painLabel').textContent=tr('痛经程度','Cramps');$('#noteLabel').textContent=tr('备注','Notes');for(let [name,vals] of [['flow',[['','未记录','Not recorded'],['light','少量','Light'],['medium','中等','Medium'],['heavy','较多','Heavy']]],['pain',[['','未记录','Not recorded'],['none','无','None'],['mild','轻度','Mild'],['moderate','中度','Moderate'],['severe','重度','Severe']]]]){let e=$('#'+name);e.innerHTML=vals.map(v=>`<option value="${v[0]}">${tr(v[1],v[2])}</option>`).join('');e.value=r?.[name]||'';}$('#start').value=r?.start|| (selected>today()?today():selected);$('#end').value=r?.end||'';$('#start').max=$('#end').max=today();$('#notes').value=r?.notes||'';$('#saveRecord').textContent=tr('保存','Save');$('#deleteRecord').textContent=tr('删除记录','Delete record');$('#deleteRecord').hidden=!r;$('#editError').textContent='';modal.showModal();}
function saveRecord(e){e.preventDefault();let s=$('#start').value,en=$('#end').value,err=$('#editError');if(!valid(s)||s>today()||(en&&(!valid(en)||en<s||en>today()))){err.textContent=tr('请检查日期。结束日期不能早于开始日期或晚于今天。','Check dates: end must be on or after start and no later than today.');return}if(records.some(x=>x.id!==editing&&s<=(x.end||today())&&x.start<=(en||today()))){err.textContent=tr('与已有经期重叠，请修改原记录。','Overlaps an existing period. Edit that record instead.');return}let data={id:editing||(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)),start:s,end:en,flow:$('#flow').value,pain:$('#pain').value,notes:$('#notes').value};let next=records.filter(x=>x.id!==editing).concat(data);if(!set(key,next)){err.textContent=tr('保存失败，请检查本机存储。','Save failed. Check device storage.');return}records=next;selected=s;month=s.slice(0,7);modal.close();render();}
function openSettings(){let labels={cycle:['默认周期（天）','Default cycle (days)'],duration:['默认经期（天）','Default period (days)'],minCycle:['周期参考下限','Cycle reference minimum'],maxCycle:['周期参考上限','Cycle reference maximum'],minPeriod:['经期参考下限','Period reference minimum'],maxPeriod:['经期参考上限','Period reference maximum']};$('#settingsTitle').textContent=tr('经期设置','Period settings');$('#settingsFields').innerHTML=Object.entries(labels).map(([k,v])=>`<div class="field"><label for="setting-${k}">${tr(...v)}</label><input id="setting-${k}" type="number" inputmode="numeric" min="1" max="365" required value="${settings[k]}"></div>`).join('');$('#saveSettings').textContent=tr('保存','Save');$('#settingsError').textContent='';conf.showModal();}
$('#settingsForm').addEventListener('submit',e=>{e.preventDefault();let n=Object.fromEntries(Object.keys(settings).map(k=>[k,Number($('#setting-'+k).value)]));if(n.minCycle>n.maxCycle||n.minPeriod>n.maxPeriod||n.duration>=n.cycle||Object.values(n).some(x=>!Number.isInteger(x)||x<1||x>365)){ $('#settingsError').textContent=tr('请检查范围与周期设置。','Check reference ranges and cycle settings.');return}if(!set(settingsKey,n)){$('#settingsError').textContent=tr('保存失败。','Save failed.');return}settings=n;conf.close();render();});
$('#recordForm').addEventListener('submit',saveRecord);$('#deleteRecord').addEventListener('click',()=>{if(!editing||!confirm(tr('确定删除这条记录？','Delete this record?')))return;let n=records.filter(x=>x.id!==editing);if(set(key,n)){records=n;modal.close();render()}else $('#editError').textContent=tr('删除失败。','Delete failed.');});
document.addEventListener('goldy:timechange',e=>{if(tab!=='home'||!e.target.classList.contains('gt-pink'))return;const {value,period}=e.detail;[selected,periodTime]=value.split('T');month=selected.slice(0,7);periodMode=period;try{localStorage.setItem('goldy.period.report-period',period)}catch{}render()});
root.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;let a=b.dataset.action;if(b.dataset.tab){tab=b.dataset.tab;render();window.scrollTo(0,0);return}if(b.dataset.date){selected=b.dataset.date;month=selected.slice(0,7);render();return}if(a==='prev'||a==='next'){let [y,m]=month.split('-').map(Number),x=new Date(Date.UTC(y,m-1+(a==='prev'?-1:1),1));month=x.toISOString().slice(0,7);render()}else if(a==='today'){selected=today();month=selected.slice(0,7);render()}else if(a==='new'||a==='edit')openEditor(b.dataset.id);else if(a==='settings')openSettings();else if(a==='language')window.GoldyOnboarding?.chooseLanguage();else if(a==='sync')startPeriodSync();else if(a==='import')openImport();else if(a==='export'){let blob=new Blob([JSON.stringify({format:'goldy.period.v1',records,settings},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='Goldy-Period-'+today()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}});
for(let b of document.querySelectorAll('[data-close]'))b.addEventListener('click',()=>b.closest('dialog').close());render();
})();
