/* Goldy Apps: device-local language preference, real install prompt, non-modal help. */
(() => {
  'use strict';
  const script = document.currentScript;
  const app = script.dataset.app;
  const short = script.dataset.name;
  const key = script.dataset.languageKey || `goldy.${app}.interface-language`;
  const seen = `goldy.${app}.install-guide-v2`;
  const confirmed = `${key}.explicit-choice`;
  const confirmedValue = readLater => readLater(confirmed) === '1';
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const write = (k,v) => { try { localStorage.setItem(k,v); } catch {} };
  const valid = v => ['en','zh'].includes(v);
  const adapter = window.GoldyOnboardingAdapter || {};
  let lang = confirmedValue(read) && valid(read(key)) ? read(key) : null;
  let pending = null, installed = false, opened = false, choosing = false, prompting = false;
  const standalone = () => installed || navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
  const isIOS = /iPad|iPhone|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const text = {
    en:{install:'Add to Home Screen',manualGuide:'How to add to Home Screen',hideGuide:'Hide installation guide',ios:'Tap the browser’s own Share button (square with an upward arrow), not a button inside this page. Choose Add to Home Screen, then Add. If the Share button is hidden, open the browser menu. Stay in your current browser if it supports this option.',guide:'Getting started',close:'Close',how:'In your current browser, tap its Share or menu button, then choose Add to Home Screen or Install. If that option is unavailable, open this address in a browser that supports installation.',ready:'Tap Add to Home Screen to open the system installation confirmation.',retry:'Installation was not confirmed. You can try again from the browser menu.',share:'Copy link',copied:'Link copied.',manual:'Copy this address:',choose:'Choose Your Language',change:'Language',unavailable:'Language change could not be saved. Please try again.'},
    zh:{install:'添加到主屏幕',manualGuide:'查看添加到主屏幕指引',hideGuide:'收起安装指引',ios:'直接点击当前浏览器自带的分享图标（方框向上箭头），不是网页内的按钮。选择「添加到主屏幕」，再点「添加」。如果分享按钮隐藏，请打开浏览器菜单。当前浏览器支持时无需切换。',guide:'使用指引',close:'关闭',how:'点击当前浏览器自带的分享或菜单按钮，选择「添加到主屏幕」或「安装」。如果找不到此选项，再用支持安装的浏览器打开此网址。',ready:'点击「添加到主屏幕」按钮，打开系统安装确认窗口。',retry:'尚未确认安装，可从浏览器菜单重试。',share:'复制链接',copied:'链接已复制。',manual:'请复制此网址：',choose:'请选择您的语言',change:'语言',unavailable:'语言设置未能保存，请重试。'}
  };
  let host, panel, chooser, change, entry, title, help, native, close, status, share, shareStatus, chooseStatus;
  const d = () => text[lang || 'en'];
  const current = () => { const v=adapter.current?.(); return valid(v)?v:lang; };
  const make = (tag, id, value) => { const e=document.createElement(tag); if(id)e.id=id; if(value)e.textContent=value; return e; };
  const button = (id, value, handler) => { const b=make('button',id,value); b.type='button'; b.addEventListener('click',handler); return b; };
  function redraw(){
    if(!host)return;
    const v=lang?current():null; if(valid(v)&&v!==lang){lang=v;write(key,v);}
    const t=d(); entry.textContent=(pending||prompting)?t.install:opened?t.hideGuide:t.manualGuide; change.textContent=t.change;
    entry.disabled=prompting; entry.setAttribute('aria-controls','goldy-install-guide'); if(!pending&&!prompting)entry.setAttribute('aria-expanded',String(opened));else entry.removeAttribute('aria-expanded');
    title.textContent=t.guide; close.setAttribute('aria-label',t.close); help.textContent=pending?t.ready:isIOS?t.ios:t.how;
    native.textContent=t.install; native.hidden=true;native.disabled=prompting;
    entry.hidden=standalone()||!lang; panel.hidden=!opened||standalone()||!lang;
    if(share)share.textContent=t.share;
    if(!choosing)change.hidden=!!adapter.hasLanguageButtons;
    document.title=short;
  }
  function hide(){opened=false;write(seen,'1');redraw();}
  function show(focus=false){if(!lang||standalone())return;opened=true;status.textContent='';redraw();if(focus===true){panel.focus({preventScroll:true});panel.scrollIntoView({block:'nearest',inline:'nearest'});}}
  async function install(){
    if(standalone()||prompting)return;
    if(!pending){if(opened){hide();entry.focus();}else show(true);return;}
    const e=pending;pending=null;prompting=true;redraw();
    try{await e.prompt();const result=await e.userChoice;if(result?.outcome==='accepted'){hide();}else{show();status.textContent=d().retry;}}
    catch{show();status.textContent=d().retry;}
    finally{prompting=false;redraw();}
  }
  function choose(v){
    try{if(adapter.set && adapter.set(v)===false){chooseStatus.textContent=text[v].unavailable;return;}}
    catch{chooseStatus.textContent=text[v].unavailable;return;}
    const first=!lang;lang=v;write(key,v);write(confirmed,'1');adapter.afterSet?.(v);choosing=false;document.body.classList.remove('goldy-language-required');if(chooser.open)chooser.close();
    redraw();if((first||!read(seen))&&!standalone())show();
  }
  function openChooser(){if(chooser.open)return;choosing=true;chooseStatus.textContent='';chooser.showModal();}
  async function shareLink(){const url=new URL('./',location.href).href;try{await navigator.clipboard.writeText(url);shareStatus.textContent=d().copied;}catch{shareStatus.textContent=d().manual+' '+url;}}
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pending=e;redraw();});
  window.addEventListener('appinstalled',()=>{installed=true;pending=null;hide();});
  const media=matchMedia('(display-mode: standalone)');media.addEventListener?.('change',redraw);
  function mount(){
    // Default or legacy language values cannot prove a user explicitly chose. Confirm once; retain all original data.
    if(!lang)document.body.classList.add('goldy-language-required');
    host=make('section','goldy-onboarding');host.className='goldy-onboarding';
    const bar=make('div','goldy-onboard-actions');
    entry=button('goldy-install','',install);change=button('goldy-change-language','',openChooser);bar.append(entry,change);
    if(script.dataset.share==='yes'){share=button('goldy-share','',shareLink);bar.append(share);shareStatus=make('p','goldy-share-status');shareStatus.setAttribute('role','status');}
    panel=make('section','goldy-install-guide');panel.setAttribute('aria-labelledby','goldy-guide-title');panel.tabIndex=-1;panel.hidden=true;
    title=make('h2','goldy-guide-title');close=button('goldy-guide-close','×',hide);help=make('p','goldy-guide-help');native=button('goldy-native-install','',install);status=make('p','goldy-install-status');status.setAttribute('role','status');panel.append(close,title,help,native,status);
    host.append(bar,panel);if(shareStatus)host.append(shareStatus);
    const anchor=document.querySelector('[data-goldy-onboard-anchor]');if(anchor)anchor.append(host);else{host.classList.add('goldy-onboarding-floating');document.body.append(host);}
    chooser=make('dialog','goldy-language-choice');chooser.setAttribute('aria-labelledby','goldy-language-heading');
    const heading=make('h2','goldy-language-heading','Choose Your Language'), subtitle=make('p',null,'请选择您的语言');
    chooseStatus=make('p','goldy-language-status');chooseStatus.setAttribute('role','status');
    chooser.append(heading,subtitle,button('goldy-choose-en','English',()=>choose('en')),button('goldy-choose-zh','简体中文',()=>choose('zh')),chooseStatus);document.body.append(chooser);
    chooser.addEventListener('cancel',e=>{if(!lang)e.preventDefault();});chooser.addEventListener('close',()=>{choosing=false;redraw();});
    if(lang&&adapter.restore)adapter.restore(lang);
    redraw();if(!lang)openChooser();else if(!read(seen)&&!standalone())show();
    window.addEventListener('goldy:languagechange',redraw);window.addEventListener('pageshow',redraw);
    window.GoldyOnboarding={refresh:redraw,openGuide:show,chooseLanguage:openChooser,setLanguage:choose};
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
