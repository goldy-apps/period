(()=>{'use strict';
const $=s=>document.querySelector(s), key='goldy.period.records.v1', settingsKey='goldy.period.settings.v1', langKey='goldy.period.ui';let storageOk=true;
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{storageOk=false;return d}},set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{storageOk=false;return false}},getLang=()=>{try{return ['zh','en'].includes(localStorage.getItem(langKey))?localStorage.getItem(langKey):null}catch{return null}};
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
 for(const line of String(raw).normalize('NFKC').split(/\r?\n/)){
  const s=line.trim().replace(/[丨|]/g,' ').replace(/[，,]/g,' ');
  const y=s.match(/^\s*(20\d{2}|19\d{2})\s*年?\s*$/);
  if(y){year=Number(y[1]);continue}
  const explicit=s.match(/^\s*((?:19|20)\d{2})[-/.年]\s*(\d{1,2})[-/.月]\s*(\d{1,2})日?\s+(\d{1,2})(?=\s|$)/);
  const short=s.match(/^\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日\s*(\d{1,2})(?=\s|$)/)||s.match(/^\s*(\d{1,2})[/-](\d{1,2})\s+(\d{1,2})(?=\s|$)/);
  let yy,m,d,days,match;if(explicit){[,yy,m,d,days]=explicit;year=Number(yy);match=explicit}else if(short&&year){yy=year;[,m,d,days]=short;match=short}else{if(short||/\d{1,2}\s*月\s*\d{1,2}/.test(s))unparsed.push(s);continue}
  const start=String(yy)+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
  const t=Date.parse(start+'T00:00:00Z'),count=Number(days);
  if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==start||count<1||count>60){unparsed.push(s);continue}
  const cycle=Number(s.slice(match[0].length).trim().match(/^(\d{1,3})(?=\s|$)/)?.[1])||null;
  rows.push({start,days:count,cycle:cycle&&cycle<=365?cycle:null});
 }
 const chron=rows.slice().sort((a,b)=>a.start.localeCompare(b.start)),D=86400000;
 const day=s=>Date.parse(s+'T00:00:00Z')/D;
 const proposals=[];
 for(let i=1;i<chron.length-1;i++){
  const prev=chron[i-1],r=chron[i],next=chron[i+1];
  if(!prev.cycle||!r.cycle)continue;
  const a=day(prev.start)+prev.cycle,b=day(next.start)-r.cycle,original=day(r.start);
  if(a===b&&a!==original&&Math.abs(a-original)<=3&&a>day(prev.start)&&a<day(next.start))proposals.push({r,proposed:new Date(a*D).toISOString().slice(0,10)});
 }
 for(const {r,proposed} of proposals){r.originalStart=r.start;r.start=proposed}
 return {rows,unparsed}
}
let importRows=[],importBusy=false,importLib=null,importNotes=[];
const importDialog=$('#importDialog');
function importMessage(s){$('#importStatus').textContent=s}
function importCycleWarnings(){
 const chron=importRows.filter(r=>valid(r.start)).slice().sort((a,b)=>a.start.localeCompare(b.start));
 const warnings=[];
 for(let i=0;i<chron.length-1;i++){const r=chron[i],n=diff(chron[i+1].start,r.start);if(r.cycle&&r.cycle!==n)warnings.push(r.start+': '+r.cycle+' ≠ '+n)}
 return warnings;
}
function importReview(){
 const host=$('#importReview');
 host.innerHTML=importRows.length?'<table class="history"><thead><tr><th>'+tr('开始日期','Start date')+'</th><th>'+tr('经期天数','Period days')+'</th><th>'+tr('移除','Remove')+'</th></tr></thead><tbody>'+importRows.map((r,i)=>'<tr><td><input type="date" data-import-start="'+i+'" value="'+esc(r.start)+'" aria-label="'+tr('开始日期','Start date')+'">'+(r.originalStart?'<small class="error">'+tr('原识别：','OCR: ')+esc(r.originalStart)+' · '+tr('周期校正，请核对','Cycle-adjusted; review')+'</small>':'')+'</td><td><input type="number" min="1" max="60" data-import-days="'+i+'" value="'+esc(r.days??'')+'" aria-label="'+tr('经期天数','Period days')+'"></td><td><button type="button" class="danger" data-import-remove="'+i+'" aria-label="'+tr('移除','Remove')+'">−</button></td></tr>').join('')+'</tbody></table>':'';
 $('#importSave').disabled=importBusy||!importRows.length;
}
function openImport(){
 importRows=[];importNotes=[];$('#importFiles').value='';$('#importText').value='';
 $('#importTitle').textContent=tr('导入私人记录','Import private records');
 $('#importInfo').textContent=tr('选择经期分析截图（可多张）或原来导出的 JSON 文件。截图在设备浏览器内识别；首次需要联网下载识别组件，不上传照片。识别后请核对日期和经期天数。','Choose period-history screenshots (multiple allowed) or a previously exported JSON file. OCR runs on this device; the first use downloads the engine, not your photos. Review dates and duration.');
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
    const result=await worker.recognize(file),raw=result.data.text||'';
    $('#importText').value+=($('#importText').value?'\n':'')+raw;
    if(!applyText(raw))failed++;
   }
  }catch(err){failed++;if(worker){try{await worker.terminate()}catch{}worker=null}}
 }}finally{if(worker)try{await worker.terminate()}catch{}importBusy=false;$('#importFiles').disabled=$('#importParse').disabled=$('#importAdd').disabled=false;$('#importFiles').value='';importReview();importMessage(tr('待核对：','Review: ')+importRows.length+tr(' 条。未识别/读取失败：',' rows. Unread or failed: ')+failed+tr(' 个文件；未解析行：',' files; unparsed rows: ')+importNotes.length+tr('。可修改识别文字或手动补充。',' . Edit OCR text or add missing rows manually.'))}
});
$('#importParse').addEventListener('click',()=>{if(importBusy)return;const p=parsePeriodScreenshot($('#importText').value);importRows=p.rows;importNotes=p.unparsed;importReview();importMessage(tr('已解析 ','Parsed ')+p.rows.length+tr(' 条，未解析 ',' rows; unparsed ')+p.unparsed.length+tr(' 行。',' rows.'))});
$('#importAdd').addEventListener('click',()=>{importRows.push({start:'',days:3});importReview()});
$('#importReview').addEventListener('input',e=>{const a=e.target.dataset.importStart,b=e.target.dataset.importDays;if(a!==undefined)importRows[Number(a)].start=e.target.value;if(b!==undefined)importRows[Number(b)].days=e.target.value===''?null:Number(e.target.value)});
$('#importReview').addEventListener('click',e=>{const b=e.target.closest('[data-import-remove]');if(b){importRows.splice(Number(b.dataset.importRemove),1);importReview()}});
$('#importSave').addEventListener('click',()=>{
 if(importBusy||!importRows.length)return;
 const warnings=importCycleWarnings();if(warnings.length&&!confirm(tr('部分截图周期天数与日期间隔不一致，请确认日期无误后继续：','Some screenshot cycle lengths disagree with the dates. Continue only after checking: ')+'\n'+warnings.join('\n')))return;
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
 alert(tr('成功导入 ','Imported ')+added+tr(' 条，跳过重复 ',' rows; skipped ')+duplicates+tr(' 条。',' duplicates.'));
});
importDialog.addEventListener('cancel',e=>{if(importBusy)e.preventDefault()});
importDialog.querySelector('.close').addEventListener('click',e=>{if(!importBusy)importDialog.close()});

function me(){return `<section class="card hero-card"><div class="profile"><div class="avatar">G</div><div><h2 style="margin:0">Goldy Magic Period</h2><small>${tr('本机私人记录','Private device records')}</small></div></div></section><section class="card"><h2>${tr('经期记录','Period records')}</h2>${stats(true)}<button class="link" data-tab="records">${tr('查看更多 ›','View all ›')}</button></section><section class="card"><h2>${tr('设置','Settings')}</h2><div class="settings-line"><span>${tr('经期设置','Period settings')}</span><button class="link" data-action="settings">${tr('修改 ›','Edit ›')}</button></div><div class="settings-line"><span>${tr('导出私人记录','Export private records')}</span><button class="link" data-action="export">${tr('导出 ›','Export ›')}</button></div><div class="settings-line"><span>${tr('导入私人记录','Import private records')}</span><button class="link" data-action="import">${tr('导入 ›','Import ›')}</button></div><div class="settings-line"><span>${tr('数据保存','Data storage')}</span><span class="badge-local">${tr('仅本机','Local only')}</span></div><p class="muted">${tr('当前版本未接入账号、云同步或推送。清除浏览器数据可能丢失记录，请定期导出。','This version has no account, cloud sync or push notifications. Clearing browser data may erase records; export a backup regularly.')}</p></section><p class="muted" style="text-align:center">${tr('版本 · 20261214-2037','Version · 20261214-2037')}</p>`;}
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
root.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;let a=b.dataset.action;if(b.dataset.tab){tab=b.dataset.tab;render();window.scrollTo(0,0);return}if(b.dataset.date){selected=b.dataset.date;month=selected.slice(0,7);render();return}if(a==='prev'||a==='next'){let [y,m]=month.split('-').map(Number),x=new Date(Date.UTC(y,m-1+(a==='prev'?-1:1),1));month=x.toISOString().slice(0,7);render()}else if(a==='today'){selected=today();month=selected.slice(0,7);render()}else if(a==='new'||a==='edit')openEditor(b.dataset.id);else if(a==='settings')openSettings();else if(a==='language')window.GoldyOnboarding?.chooseLanguage();else if(a==='import')openImport();else if(a==='export'){let blob=new Blob([JSON.stringify({format:'goldy.period.v1',records,settings},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='Goldy-Period-'+today()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}});
for(let b of document.querySelectorAll('[data-close]'))b.addEventListener('click',()=>b.closest('dialog').close());render();
})();
