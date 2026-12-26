(() => {
 if(globalThis.__chatgptNotifierV3)return;
 globalThis.__chatgptNotifierV3=true;
 const provider=notifierProviderFor(location.href);
 if(!provider)return;
 let disposed=false;
 let iconURL=chrome.runtime.getURL(provider.icon);
 const iconKey='provider-icon:'+provider.id;
 if(provider.faviconHosts){
  const original=[...document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]')].map(el=>el.href).find(href=>{try{const u=new URL(href);return u.protocol==='https:'&&provider.faviconHosts.includes(u.hostname);}catch{return false;}});
  chrome.storage.local.get(iconKey).then(r=>{if(r[iconKey]){iconURL=r[iconKey];paintFavicon();}else if(original)chrome.runtime.sendMessage({type:'provider-favicon',url:original}).catch(()=>{});}).catch(()=>{});
  chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes[iconKey]?.newValue){iconURL=changes[iconKey].newValue;paintFavicon();}});
 }
 function alive(){if(disposed)return false;try{if(chrome.runtime?.id){chrome.runtime.getManifest();return true;}}catch{}dispose();return false;}
 function dispose(){if(disposed)return;disposed=true;clearInterval(faviconInterval);clearInterval(scanInterval);clearTimeout(timer);observer.disconnect();document.removeEventListener('click',onClick,true);window.removeEventListener('focus',reportFocus);document.removeEventListener('visibilitychange',reportFocus);restoreFavicon();}
 let faviconState='idle',overlay=null,originals=new Map(),source='',base=null,loading=false,rendered='';
 function restoreFavicon(){
  overlay?.remove();overlay=null;rendered='';
  for(const [el,rel] of originals)if(el.isConnected)el.setAttribute('rel',rel);
  originals.clear();
 }
 function paintFavicon(){
  if(!alive())return;
  
  const links=[...document.querySelectorAll('link[rel~="icon"]')].filter(el=>el!==overlay);
  for(const el of links){if(!originals.has(el))originals.set(el,el.getAttribute('rel'));}
  const next=iconURL;
  if(next!==source){source=next;base=null;loading=false;rendered='';}
  if(!base){if(!loading){loading=true;const img=new Image();img.onload=()=>{if(source!==next)return;base=img;loading=false;paintFavicon();};img.onerror=()=>{if(source===next)loading=false;};img.src=next;}return;}
  for(const el of links)el.setAttribute('rel','chatgpt-notifier-original');
  if(!overlay){overlay=document.createElement('link');overlay.rel='icon';overlay.type='image/png';overlay.sizes='32x32';rendered='';}
  if(rendered!==faviconState){const c=document.createElement('canvas');c.width=c.height=32;const ctx=c.getContext('2d');ctx.drawImage(base,0,0,32,32);if(faviconState!=='idle'){ctx.beginPath();ctx.arc(25,25,7,0,Math.PI*2);ctx.fillStyle='#252628';ctx.fill();ctx.beginPath();ctx.arc(25,25,5.5,0,Math.PI*2);ctx.fillStyle=faviconState==='generating'?'#e5ad48':'#51b88a';ctx.fill();}overlay.href=c.toDataURL();rendered=faviconState;}
  if(!overlay.isConnected)document.head.append(overlay);
 }
 chrome.runtime.onMessage.addListener(m=>{if(m.type==='favicon-state'){faviconState=m.status;paintFavicon();}});
 const faviconInterval=setInterval(()=>{if(alive())paintFavicon();},1000);
 let url=location.href, busy=false, started=0, timer, cancelled=false, last='';
 const trace=[];let lastProbe='';
 function probe(){if(provider.id!=='qwen')return;const sample={visibility:document.visibilityState,stop:!!stop(),rawStop:!!document.querySelector(provider.stopSelector),busy};const key=JSON.stringify(sample);if(key!==lastProbe){lastProbe=key;trace.push({at:new Date().toISOString(),...sample});if(trace.length>40)trace.shift();}}
 const stop=()=>[...document.querySelectorAll(provider.stopSelector)].find(el=>el.getClientRects().length>0&&getComputedStyle(el).visibility==='visible');
 function send(status){if(!alive())return;const key=JSON.stringify([location.href,provider.getTitle(),status,started]);if(key===last)return;last=key;try{chrome.runtime.sendMessage({type:'state',status,url:location.href,title:provider.getTitle(),started}).catch(e=>{if(/context invalidated/i.test(e.message)){dispose();return;}if(!alive())return;if(last===key)last='';console.warn('ChatGPT Notifier:',e.message);});}catch(e){if(/context invalidated/i.test(e.message)){dispose();return;}if(alive()){last='';console.warn('ChatGPT Notifier:',e.message);}}}
 function scan(){
 if(!alive())return;
 probe();
 if(url!==location.href){url=location.href;busy=false;cancelled=false;started=0;clearTimeout(timer);timer=null;send('idle');}
 if(stop()){clearTimeout(timer);timer=null;if(!busy){busy=true;started=Date.now();cancelled=false;}send('generating');return;}
 if(busy&&!timer){timer=setTimeout(()=>{timer=null;if(!alive()||stop())return;busy=false;send(cancelled?'idle':'completed');},1800);}
 else if(!busy&&(!last||JSON.parse(last)[1]!==provider.getTitle()))send(last&&JSON.parse(last)[2]==='completed'?'completed':'idle');
 }
 function onClick(e){if(alive()&&stop()?.contains(e.target))cancelled=true;}
 function reportFocus(){if(alive()&&document.visibilityState==='visible'&&document.hasFocus())chrome.runtime.sendMessage({type:'chat-focused'}).catch(()=>{});}
 window.addEventListener('focus',reportFocus);
 document.addEventListener('visibilitychange',reportFocus);
 document.addEventListener('click',onClick,true);
 const observer=new MutationObserver(scan);observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:provider.id==='qwen'?['aria-label','data-testid','data-composer-primary-action','class','style','hidden','disabled']:['aria-label','data-testid','data-composer-primary-action']});
 chrome.runtime.onMessage.addListener((m,sender,reply)=>{if(m.type==='ping')reply({version:4,provider:provider.id,stop:!!stop(),busy,started,title:provider.getTitle(),visibility:document.visibilityState,trace});});
 const scanInterval=setInterval(scan,1000);scan();
})();