importScripts('providers.js');
const defaults={notifications:true,sound:true,backgroundOnly:true,volume:0.6};
let queue=Promise.resolve();
const serial=fn=>{queue=queue.then(fn).catch(console.error);};
const isChat=url=>!!notifierProviderFor(url);
const iconJobs=new Map();
async function providerIcon(provider){
 const key='provider-icon:'+provider.id;
 return (await chrome.storage.local.get(key))[key]||chrome.runtime.getURL(provider.icon);
}
async function cacheProviderIcon(provider,rawURL){
 if(!provider?.faviconHosts)return;
 const key='provider-icon:'+provider.id;
 if(iconJobs.has(key))return iconJobs.get(key);
 const job=(async()=>{
  if((await chrome.storage.local.get(key))[key])return;
  const url=new URL(rawURL);
  if(url.protocol!=='https:'||!provider.faviconHosts.includes(url.hostname)||url.username||url.password)return;
  const response=await fetch(url.href,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!response.ok)return;
  const blob=await response.blob();
  if(!/^image\/(png|jpeg|webp|x-icon|vnd.microsoft.icon)$/.test(blob.type)||blob.size>262144)return;
  const bitmap=await createImageBitmap(blob);
  const canvas=new OffscreenCanvas(128,128),ctx=canvas.getContext('2d');
  const scale=Math.min(128/bitmap.width,128/bitmap.height);
  const w=bitmap.width*scale,h=bitmap.height*scale;
  ctx.drawImage(bitmap,(128-w)/2,(128-h)/2,w,h);bitmap.close();
  const png=await canvas.convertToBlob({type:'image/png'});
  const bytes=new Uint8Array(await png.arrayBuffer());
  let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);
  await chrome.storage.local.set({[key]:'data:image/png;base64,'+btoa(binary)});
 })().catch(e=>console.warn('Provider favicon:',e.message)).finally(()=>iconJobs.delete(key));
 iconJobs.set(key,job);return job;
}
async function registry(){return (await chrome.storage.session.get('chats')).chats||{};}
async function save(chats){await chrome.storage.session.set({chats});for(const [id,c] of Object.entries(chats))chrome.tabs.sendMessage(Number(id),{type:'favicon-state',status:c.status==='generating'?'generating':c.unread?'unread':'idle'}).catch(()=>{});await updateToolbar(chats);}
let toolbarTimer=null,toolbarGroups=[],toolbarIndex=0,toolbarSignature='',toolbarQueue=Promise.resolve();
async function paintToolbar(){
 const groups=toolbarGroups;
 const group=groups.length?groups[toolbarIndex%groups.length]:{provider:NotifierProviders.chatgpt,count:0,ready:false};
 const provider=group.provider;
 try{
  const url=await providerIcon(provider);
  const response=await fetch(url);
  const bitmap=await createImageBitmap(await response.blob());
  const imageData={};
  for(const size of [16,32]){const canvas=new OffscreenCanvas(size,size),ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0,size,size);imageData[size]=ctx.getImageData(0,0,size,size);}
  bitmap.close();await chrome.action.setIcon({imageData});
 }catch{await chrome.action.setIcon({path:provider.icon}).catch(()=>chrome.action.setIcon({path:'icon-32.png'}));}
 await chrome.action.setBadgeText({text:String(group.count||'')});
 await chrome.action.setBadgeBackgroundColor({color:group.ready?'#16834b':'#b77910'});
}
function enqueueToolbar(){toolbarQueue=toolbarQueue.catch(console.error).then(paintToolbar);return toolbarQueue;}
async function updateToolbar(chats){
 const all=Object.values(chats);
 const busy=all.filter(c=>c.status==='generating');
 const ready=all.filter(c=>c.unread);
 const groups=Object.values(NotifierProviders).flatMap(provider=>{
  const belongs=c=>(c.provider||notifierProviderFor(c.url)?.id)===provider.id;
  return [{provider,count:busy.filter(belongs).length,ready:false},{provider,count:ready.filter(belongs).length,ready:true}].filter(g=>g.count);
 });
 const signature=JSON.stringify(groups.map(g=>[g.provider.id,g.count,g.ready]));
 if(signature!==toolbarSignature){toolbarSignature=signature;toolbarGroups=groups;toolbarIndex=0;await enqueueToolbar();}
 if(groups.length>1&&!toolbarTimer)toolbarTimer=setInterval(()=>{toolbarIndex=(toolbarIndex+1)%Math.max(1,toolbarGroups.length);enqueueToolbar().catch(console.error);},1000);
 if(groups.length<=1&&toolbarTimer){clearInterval(toolbarTimer);toolbarTimer=null;}
}
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&Object.keys(changes).some(k=>k.startsWith('provider-icon:')))enqueueToolbar().catch(console.error);});

async function settings(){return {...defaults,...(await chrome.storage.local.get('settings')).settings};}
async function sound(volume){const contexts=await chrome.runtime.getContexts({contextTypes:['OFFSCREEN_DOCUMENT']});if(!contexts.length)await chrome.offscreen.createDocument({url:'audio.html',reasons:['AUDIO_PLAYBACK'],justification:'Play completion chime'});await chrome.runtime.sendMessage({type:'chime',volume});}
const panels=new Map();
chrome.runtime.onConnect.addListener(port=>{
 if(port.name!=='sidebar')return;
 port.onMessage.addListener(m=>{if(Number.isInteger(m.windowId))panels.set(port,{windowId:m.windowId,visible:m.visible===true});});
 port.onDisconnect.addListener(()=>panels.delete(port));
});
function showToast(id,title,providerName,iconURL){
 const host=document.createElement('div');host.style.cssText='all:initial;position:fixed!important;bottom:20px!important;right:20px!important;z-index:2147483647!important;display:block!important';
 const root=host.attachShadow({mode:'closed'}),button=document.createElement('button');
 button.style.cssText='all:initial;display:block;max-width:340px;padding:16px 20px;border:0;border-radius:8px;background-color:#252628!important;color:#e8e8e8!important;color-scheme:dark;font:14px system-ui;text-align:left;cursor:pointer;box-shadow:0 6px 24px #0005';
 const heading=document.createElement('strong');heading.style.cssText='display:flex;align-items:center;gap:8px';const icon=document.createElement('img');icon.src=iconURL;icon.alt='';icon.style.cssText='width:20px;height:20px;object-fit:contain';heading.append(icon,document.createTextNode(providerName+' · Response ready'));
 const label=document.createElement('div');label.style.cssText='margin-top:6px;overflow-wrap:anywhere';label.textContent=title;
 button.append(heading,label);root.append(button);document.documentElement.append(host);
 button.onclick=()=>{chrome.runtime.sendMessage({type:'open',id});host.remove();};setTimeout(()=>host.remove(),10000);
}
async function notify(id,chat,tab){
 const provider=notifierProviderFor(chat.url)||NotifierProviders.chatgpt;
 const iconURL=await providerIcon(provider);
 const s=await settings();let win,active;try{win=await chrome.windows.getLastFocused();[active]=await chrome.tabs.query({windowId:win.id,active:true});}catch{}
 const suppressNotification=s.backgroundOnly&&win?.focused&&active?.id===id;
 if(s.notifications&&!suppressNotification){
  let shown=win?.focused&&[...panels.values()].some(p=>p.windowId===win.id&&p.visible);
  if(!shown&&win?.focused&&active){try{await chrome.scripting.executeScript({target:{tabId:active.id},func:showToast,args:[id,chat.title||provider.name,provider.name,iconURL]});shown=true;}catch{}}
  if(!shown)await chrome.notifications.create('chat-'+id+'-'+Date.now(),{type:'basic',priority:2,silent:true,iconUrl:iconURL,title:provider.name+': response ready',message:chat.title||provider.name}).catch(console.error);
 }
 const quickFocused=win?.focused&&active?.id===id&&Number.isFinite(chat.duration)&&chat.duration<15000;
 if(s.sound&&!quickFocused)await sound(s.volume).catch(console.error);
}
async function ensureDetector(t){if(!isChat(t.url)||t.discarded||t.status==='loading')return;try{const p=await chrome.tabs.sendMessage(t.id,{type:'ping'});if(p?.version===4)return;}catch{}try{await chrome.scripting.executeScript({target:{tabId:t.id},files:['providers.js','detector.js']});}catch(e){console.warn('Detector injection',t.id,e.message);}}
async function sync(){const chats=await registry();const tabs=await chrome.tabs.query({});const valid=new Set();for(const t of tabs){if(!isChat(t.url))continue;valid.add(String(t.id));const old=chats[t.id];chats[t.id]={...(old?.url===t.url?old:{status:'unknown',unread:false}),provider:notifierProviderFor(t.url).id,title:(old?.url===t.url&&old?.title)||t.title||notifierProviderFor(t.url).name,url:t.url};}for(const id of Object.keys(chats))if(!valid.has(id))delete chats[id];await save(chats);await Promise.all(tabs.map(ensureDetector));}
chrome.alarms.onAlarm.addListener(a=>{if(a.name==='detector-health')serial(sync);});
chrome.alarms.create('detector-health',{periodInMinutes:1});
chrome.runtime.onInstalled.addListener(()=>serial(sync));chrome.runtime.onStartup.addListener(()=>serial(sync));
chrome.tabs.onCreated.addListener(()=>serial(sync));chrome.tabs.onUpdated.addListener((id,change)=>{if(change.url||change.title!==undefined||change.status==='complete')serial(sync);});
chrome.tabs.onRemoved.addListener(id=>serial(async()=>{const c=await registry();delete c[id];await save(c);}));
async function read(id){const c=await registry();if(c[id]?.unread){c[id].unread=false;await save(c);}}
chrome.tabs.onActivated.addListener(({tabId})=>serial(async()=>{const t=await chrome.tabs.get(tabId);if((await chrome.windows.get(t.windowId)).focused)await read(tabId);}));
chrome.windows.onFocusChanged.addListener(id=>{if(id<0)return;serial(async()=>{const [t]=await chrome.tabs.query({windowId:id,active:true});if(t)await read(t.id);});});
async function open(id){const t=await chrome.tabs.get(id);await chrome.windows.update(t.windowId,{focused:true});await chrome.tabs.update(id,{active:true});await read(id);}
chrome.notifications.onClicked.addListener(id=>{if(id.startsWith('chat-'))serial(()=>open(Number(id.split('-')[1])));});
chrome.runtime.onMessage.addListener((m,sender,sendResponse)=>{
 if(m.type==='chat-focused'&&sender.tab&&isChat(sender.url||sender.tab.url)){serial(async()=>{try{const t=await chrome.tabs.get(sender.tab.id);if(t.active&&(await chrome.windows.get(t.windowId)).focused)await read(t.id);}catch{}});}
 if(m.type==='provider-favicon'&&sender.tab){const provider=notifierProviderFor(sender.url||sender.tab.url);if(provider?.faviconHosts)cacheProviderIcon(provider,m.url).then(()=>sendResponse({ok:true}));else sendResponse({ok:false});return true;}
 if(m.type==='state'&&sender.tab&&isChat(sender.url||sender.tab.url)){serial(async()=>{const id=sender.tab.id,c=await registry(),old=c[id];const done=m.status==='completed'&&old?.status==='generating';const ended=old?.status==='generating'&&m.status!=='generating'&&m.started>0;const duration=ended?Math.max(0,Date.now()-m.started):old?.url===m.url?old?.duration:undefined;let focused=false;try{const t=await chrome.tabs.get(id);focused=t.active&&(await chrome.windows.get(t.windowId)).focused;}catch{return;}
 c[id]={provider:notifierProviderFor(m.url)?.id,title:m.title||old?.title||sender.tab.title||'ChatGPT',url:m.url,status:m.status,started:m.started,duration,finished:done?Date.now():old?.finished,unread:done?!focused:m.status==='completed'&&old?.unread||false};await save(c);if(done)await notify(id,c[id],await chrome.tabs.get(id));});}
 if(m.type==='diagnostics') { chrome.tabs.query({}).then(async tabs=>{const results=await Promise.all(tabs.filter(t=>isChat(t.url)).map(async t=>{try{return {id:t.id,title:t.title,detector:await chrome.tabs.sendMessage(t.id,{type:'ping'})};}catch(e){return {id:t.id,title:t.title,error:e.message};}}));sendResponse(results);});return true;}
 if(m.type==='open')serial(()=>open(m.id));
 if(m.type==='test')serial(async()=>{const s=await settings();await chrome.notifications.create('debug-'+Date.now(),{type:'basic',priority:2,silent:true,iconUrl:chrome.runtime.getURL('icon-128.png'),title:'ChatGPT Notifier',message:'Test notification'}).catch(console.error);await sound(s.volume);});
});serial(sync);
chrome.sidePanel.setPanelBehavior({openPanelOnActionClick:true}).catch(console.error);
