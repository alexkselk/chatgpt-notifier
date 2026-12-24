(() => {
 if(globalThis.__chatgptNotifierV4)return;
 globalThis.__chatgptNotifierV4=true;
 let url=location.href,status='idle',started=0,finished=0,timer=null,missing=0,cancelled=false,last='';
 const stop=()=>document.querySelector('button[data-composer-primary-action][aria-label="Stop"],[data-testid="stop-button"],button[aria-label="Stop generating"],button[aria-label="Stop streaming"],button[aria-label="Остановить генерацию"]');
 const chatId=u=>new URL(u).pathname.match(/\/c\/([^/]+)/)?.[1];
 function send(){const key=JSON.stringify([url,document.title,status,started,finished]);if(key===last)return;last=key;chrome.runtime.sendMessage({type:'state',status,url,title:document.title,started,finished}).catch(e=>{if(last===key)last='';console.warn('ChatGPT Notifier:',e.message);});}
 function clearPending(){clearTimeout(timer);timer=null;missing=0;}
 function scan(){
  const control=stop(),next=location.href;
  if(url!==next){const adoption=status==='generating'&&!chatId(url)&&!!chatId(next);url=next;if(!adoption){clearPending();status='idle';started=finished=0;cancelled=false;}}
  if(control){clearPending();if(status!=='generating'){status='generating';started=Date.now();finished=0;cancelled=false;}send();return;}
  if(status==='generating'){
   if(!timer){missing=Date.now();timer=setTimeout(()=>{timer=null;if(stop()){scan();return;}if(location.href!==url){scan();return;}finished=missing;status=cancelled?'cancelled':'completed';send();},1800);}
  }
  send();
 }
 document.addEventListener('click',e=>{if(stop()?.contains(e.target))cancelled=true;},true);
 new MutationObserver(scan).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-label','data-testid','data-composer-primary-action']});
 chrome.runtime.onMessage.addListener((m,sender,reply)=>{if(m.type==='ping')reply({version:4,stop:!!stop(),busy:status==='generating',started,finished,status,title:document.title});});
 setInterval(scan,1000);scan();
})();