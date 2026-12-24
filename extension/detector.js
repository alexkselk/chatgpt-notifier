(() => {
 if(globalThis.__chatgptNotifierV3)return;
 globalThis.__chatgptNotifierV3=true;
 let faviconState='idle',overlay=null,iconSource='',iconData='',iconLoading=false;
 function paintFavicon(){
  if(faviconState==='idle'){overlay?.remove();overlay=null;return;}
  const original=[...document.querySelectorAll('link[rel~="icon"]')].filter(l=>l!==overlay).pop();
  const source=original?.href||new URL('/favicon.ico',location.origin).href;
  if(source!==iconSource){iconSource=source;iconData='';iconLoading=false;}
  if(!iconData&&!iconLoading){iconLoading=true;const img=new Image();img.onload=()=>{if(iconSource!==source)return;const c=document.createElement('canvas');c.width=c.height=32;const ctx=c.getContext('2d');ctx.drawImage(img,0,0,32,32);try{iconData=c.toDataURL();}catch{}iconLoading=false;paintFavicon();};img.onerror=()=>{if(iconSource===source)iconLoading=false;};img.src=source;}
  if(!iconData)return;
  const state=faviconState,img=new Image();img.onload=()=>{if(state!==faviconState||source!==iconSource)return;const c=document.createElement('canvas');c.width=c.height=32;const ctx=c.getContext('2d');ctx.drawImage(img,0,0,32,32);ctx.beginPath();ctx.arc(25,25,7,0,Math.PI*2);ctx.fillStyle='#252628';ctx.fill();ctx.beginPath();ctx.arc(25,25,5.5,0,Math.PI*2);ctx.fillStyle=state==='generating'?'#e5ad48':'#51b88a';ctx.fill();if(!overlay){overlay=document.createElement('link');overlay.rel='icon';overlay.type='image/png';overlay.sizes='32x32';}const href=c.toDataURL();if(overlay.href!==href)overlay.href=href;if(!overlay.isConnected||document.head.lastElementChild!==overlay)document.head.append(overlay);};img.src=iconData;
 }
 chrome.runtime.onMessage.addListener(m=>{if(m.type==='favicon-state'){faviconState=m.status;paintFavicon();}});
 setInterval(()=>{if(faviconState!=='idle'&&(!overlay?.isConnected||[...document.querySelectorAll('link[rel~="icon"]')].pop()!==overlay))paintFavicon();},1000);
 let url=location.href, busy=false, started=0, timer, cancelled=false, last='';
 const stop=()=>document.querySelector('button[data-composer-primary-action][aria-label="Stop"],[data-testid="stop-button"],button[aria-label="Stop generating"],button[aria-label="Stop streaming"],button[aria-label="Остановить генерацию"]');
 function send(status){const key=JSON.stringify([location.href,document.title,status,started]);if(key===last)return;last=key;chrome.runtime.sendMessage({type:'state',status,url:location.href,title:document.title,started}).catch(e=>{if(last===key)last='';console.warn('ChatGPT Notifier:',e.message);});}
 function scan(){
 if(url!==location.href){url=location.href;busy=false;cancelled=false;started=0;clearTimeout(timer);timer=null;send('idle');}
 if(stop()){clearTimeout(timer);timer=null;if(!busy){busy=true;started=Date.now();cancelled=false;}send('generating');return;}
 if(busy&&!timer){timer=setTimeout(()=>{timer=null;if(stop())return;busy=false;send(cancelled?'idle':'completed');},1800);}
 else if(!busy&&!last)send('idle');
 }
 document.addEventListener('click',e=>{if(stop()?.contains(e.target))cancelled=true;},true);
 new MutationObserver(scan).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-label','data-testid','data-composer-primary-action']});
 chrome.runtime.onMessage.addListener((m,sender,reply)=>{if(m.type==='ping')reply({version:3,stop:!!stop(),busy,started,title:document.title});});
 setInterval(scan,1000);scan();
})();