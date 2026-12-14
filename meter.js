// Adapted from TokenLens for Codex (MIT, see LICENSE), e9c3ad7c
(() => {
"use strict";
if(window.__meterLite) { window.__meterLite.render(); return 'ready' }
  function codexPlusUsageNormalizeThreadId(value) {
    const id = String(value || "").replace(/^local:/, "").trim();
    if (!id || id === "__proto__" || id === "prototype" || id === "constructor") return "";
    return /^[A-Za-z0-9_.-]{8,128}$/.test(id) ? id : "";
  }
  function codexPlusUsageThreadId(card) {
    const composerRoot = card?.closest("[data-codex-composer-root]");
    const fromComposer = composerRoot
      ?.querySelector("[data-above-composer-conversation-id]")
      ?.getAttribute("data-above-composer-conversation-id");
    const inThread = composerRoot?.getAttribute("data-composer-placement") === "thread";
    const fromSidebar = inThread
      ? document
        .querySelector('[data-app-action-sidebar-thread-selected="true"][data-app-action-sidebar-thread-id]')
        ?.getAttribute("data-app-action-sidebar-thread-id")
      : null;
    const id = String(fromComposer || fromSidebar || "").replace(/^local:/, "").trim();
    if (id.startsWith("client-new-thread:")) return "";
    return codexPlusUsageNormalizeThreadId(id);
  }
const states=new Map(), key=codexPlusUsageNormalizeThreadId
function state(id){
 if(!states.has(id)) states.set(id,{})
 return states.get(id)
}
const read=(x,a,b)=>{const n=x?.[a]??x?.[b];return Number.isFinite(n)&&n>=0?n:null}

const storage='tokenlens-lite-turns-v3'
const records=new Map()
try{for(const [k,v] of JSON.parse(localStorage.getItem(storage)||'[]'))records.set(k,{output:v.output,ms:v.ms,exact:v.exact,hist:v.hist})}catch{}
function save(){
 while(records.size>1000)records.delete(records.keys().next().value)
 try{localStorage.setItem(storage,JSON.stringify([...records]))}catch{}
}
function storeTurn(k,v){
 if(!(v.output>0&&v.ms>0&&Number.isFinite(v.ms)&&Number.isFinite(v.output)))return
 records.set(k,{output:v.output,ms:v.ms,exact:v.exact,hist:v.hist})
}
function begin(s,turn,now,exact){
 s.round={turn,start:now,exact,output:0,base:s.out}
}
function settle(id,r,ms,exact){
 if(!r)return
 const k=id+'/'+r.turn,prior=records.get(k)||{}
 if(prior.hist)return
 const v={output:r.output,ms,exact}
 storeTurn(k,v)
 save()
}
function ingest(d,now=performance.now()){
 if(d?.type!=='mcp-notification')return
 const p=d.params||{},id=key(p.threadId||p.thread_id),m=d.method
 if(!id)return
 const s=state(id),turn=key(p.turnId||p.turn?.id)
 if(m==='turn/started'&&turn){begin(s,turn,now,true);return}
 if(m==='item/started'&&turn){
   if(s.round?.turn!==turn)begin(s,turn,now,p.item?.type==='userMessage')
   return
 }
 const r=s.round
 if(m==='turn/completed'&&r&&r.turn===turn){
   const ms=p.turn?.durationMs??p.durationMs
   r.duration=ms>0?ms:now-r.start
   r.exact=ms>0||r.exact
   settle(id,r,r.duration,r.exact)
 }
 if(m!=='thread/tokenUsage/updated')return
 const u=p.tokenUsage||p.token_usage
 if(!u)return
 const t=u.total??u.total_token_usage,l=u.last??u.last_token_usage
 const total=read(t,'totalTokens','total_tokens'),out=read(t,'outputTokens','output_tokens')
 if(total==null||total===s.total&&out===s.out&&s.used===read(l,'totalTokens','total_tokens')&&s.cap===read(u,'modelContextWindow','model_context_window'))return
 if(r&&r.turn===turn&&out!=null&&out!==s.out){
   if(r.base==null)r.base=out-(read(l,'outputTokens','output_tokens')??0)
   r.output=out-r.base
   settle(id,r,r.duration??(now-r.start),r.exact&&!!r.duration)
 }
 Object.assign(s,{total,out,input:read(t,'inputTokens','input_tokens'),cache:read(t,'cachedInputTokens','cached_input_tokens'),used:read(l,'totalTokens','total_tokens'),cap:read(u,'modelContextWindow','model_context_window')})
}
function nativeRound(node,turn){
 const k=Object.keys(node).find(k=>k.startsWith('__reactFiber'))
 let best
 for(let f=node[k],i=0;f&&i<45;f=f.return,i++){
  for(const x of [f,f.alternate]){
   const t=x?.memoizedProps?.turn
   if(!t?.turnStartedAtMs||!Array.isArray(t.items)||(turn&&t.turnId!==turn))continue
   if(!best||t.durationMs&&!best.durationMs||(!best.durationMs===!t.durationMs&&t.items.length>=best.items.length))best=t
  }
  if(best)break
 }
 return best
}
function renderTurns(){
 for(const node of document.querySelectorAll('[data-final-response][data-response-update-turn]')){
  const row=node.querySelector('.turn-action-controls')||node.querySelector('[data-markdown-copy]')
  if(!row)continue
  const id=key(node.dataset.responseUpdateThread),turn=key(node.dataset.responseUpdateTurn)
  let tag=row.querySelector('[data-tl-usage]')
  const usage=records.get(id+'/'+turn)
  if(!usage){tag?.remove();continue}
  if(!usage.hist){
   const t=nativeRound(node,turn)
   if(t?.durationMs>0&&(!usage.exact||usage.ms!==t.durationMs)){
    usage.ms=t.durationMs
    usage.exact=true
    save()
   }
  }
  const duration=(usage.exact?'':'≈')+(usage.ms/1000).toFixed(2)+'s'
  const label=fmt(usage.output)+' tokens · '+duration
  if(!tag){
   tag=document.createElement('span')
   tag.dataset.tlUsage=''
   tag.style.cssText='display:inline-flex;align-items:center;margin-inline-start:auto;max-width:100%;white-space:normal;overflow-wrap:anywhere;font:12px/20px system-ui;font-variant-numeric:tabular-nums;color:inherit;opacity:.62;user-select:none'
   row.append(tag)
  }
  if(tag.textContent!==label)tag.textContent=label
 }
}
const fmt=n=>n==null?'—':n.toLocaleString('en-US')
const short=n=>n==null?'—':n<10000?String(n):n<1e6?(n/1000).toFixed(1)+'K':(n/1e6).toFixed(2)+'M'
function render(){
 renderTurns()
 for(const root of document.querySelectorAll('[data-codex-composer-root]')){
  const id=codexPlusUsageThreadId(root)
  let bar=root.querySelector('[data-meter-lite]')
  if(!id){bar?.remove();continue}
  if(!bar){
    bar=document.createElement('div');bar.dataset.meterLite=''
    bar.style.cssText='grid-column:1/-1;flex:0 0 auto;display:flex;align-items:center;justify-content:flex-end;gap:10px;padding:3px 12px;font:12px/18px system-ui;font-variant-numeric:tabular-nums;color:inherit;opacity:.85;flex-wrap:wrap;cursor:help;-webkit-app-region:no-drag'
    for(let i=0;i<2;i++)bar.append(document.createElement('span'))
    root.prepend(bar)
  }
  const s=state(id),left=s.cap&&s.used!=null?Math.max(0,s.cap-s.used):null
  const fields=['累计 '+short(s.total),left==null?'等待用量更新':'剩余 '+short(left)]
  fields.forEach((v,i)=>{if(bar.children[i].textContent!==v)bar.children[i].textContent=v})
  bar.lastChild.style.color=left!=null&&left<=s.cap*.15?'#dc8038':'inherit'
  const hit=s.input>0&&s.cache!=null?(100*s.cache/s.input).toFixed(1)+'%':'—'
  const tip=['累计 '+fmt(s.total)+' · 输出 '+fmt(s.out),'输入 '+fmt(s.input)+'（缓存命中率 '+hit+'）','上下文 '+fmt(s.used)+' / '+fmt(s.cap)+' · 剩余 '+fmt(left)].join('\n')
  if(bar.title!==tip)bar.title=tip
 }
}
function receive(e){if(e.source===window||!e.source)ingest(e.data)}
window.addEventListener('message',receive,true)
const timer=setInterval(render,500)
window.__meterLite={render,version:9,stop(){clearInterval(timer);window.removeEventListener('message',receive,true);document.querySelectorAll('[data-meter-lite],[data-tl-usage]').forEach(e=>e.remove());delete window.__meterLite}}
render()
return 'ready'
})()
