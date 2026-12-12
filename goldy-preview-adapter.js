window.GoldyOnboardingAdapter={
  get hasLanguageButtons(){return !!document.getElementById('en')&&!!document.getElementById('zh');},
  set(v){this.restore(v);return true;},
  restore(v){const zh=v==='zh';document.documentElement.lang=zh?'zh-Hans':'en';document.getElementById('goldy-preview-title').textContent=zh?document.body.dataset.titleZh:document.body.dataset.titleEn;const destiny=document.body.dataset.previewKind==='destiny';document.getElementById('goldy-preview-note').textContent=destiny?(zh?'项目框架已建立，梅花易数、八字命理、紫微斗数功能暂未开放。':'Project preview. Meihua Yishu, Ba Zi and Zi Wei Dou Shu are not yet available.'):(zh?'通用界面预览。正式功能尚未开放。':'Interface preview. App features are not yet available.');const a=document.getElementById('goldy-preview-availability');if(a)a.textContent=zh?'本页尚未开放账号、云同步或业务功能，不收集经期或营销资料。':'No account, cloud sync or app-specific features are available. No period or marketing data is collected.';for(const l of ['en','zh'])document.getElementById(l)?.setAttribute('aria-pressed',String(v===l));}
};
for(const l of ['en','zh'])document.getElementById(l)?.addEventListener('click',()=>window.GoldyOnboarding?.setLanguage(l));
