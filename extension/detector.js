(() => {
 let url=location.href, busy=false, started=0, timer, cancelled=false, last='', baseline='';
 const stop=()=>document.querySelector('button[data-composer-primary-action][aria-label="Stop"],[data-testid="stop-button"],button[aria-label="Stop generating"],button[aria-label="Stop streaming"],button[aria-label="Остановить генерацию"]');
 const response=()=>Array.from(document.querySelectorAll('[data-message-author-role="assistant"]')).at(-1)?.textContent||'';
 function send(status){const key=JSON.stringify([location.href,document.title,status,started]);if(key===last)return;last=key;chrome.runtime.sendMessage({type:'state',status,url:location.href,title:document.title,started}).catch(e=>{if(last===key)last='';console.warn('ChatGPT Notifier:',e.message);});}
 function scan(){
 if(url!==location.href){url=location.href;busy=false;cancelled=false;started=0;clearTimeout(timer);timer=null;send('idle');}
 if(stop()){clearTimeout(timer);timer=null;if(!busy){busy=true;started=Date.now();cancelled=false;baseline=response();}send('generating');return;}
 if(busy&&!timer){timer=setTimeout(()=>{timer=null;if(stop())return;busy=false;send(cancelled?'idle':response()!==baseline?'completed':'unknown');},1800);}
 else if(!busy&&!last)send('idle');
 }
 document.addEventListener('click',e=>{if(stop()?.contains(e.target))cancelled=true;},true);
 new MutationObserver(scan).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-label','data-testid','data-composer-primary-action']});
 chrome.runtime.onMessage.addListener((m,sender,reply)=>{if(m.type==='ping')reply({version:2,stop:!!stop(),busy,started,title:document.title});});
 setInterval(scan,1000);scan();
})();