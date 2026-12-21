'use strict'
const $=id=>document.getElementById(id), v=$('film'), api='https://linford-server.tail8743cd.ts.net:8443'
const names=['','Coming Up Roses','Coming Up Roses · Recut','Little by Little','All the Way Home','Six Impossible Things','Family Cut']
const key=location.hash.slice(1), uuid=()=>crypto.randomUUID()
const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const label=i=>'V'+i+' · '+names[i]
const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e}
let ticket,owner,film=1,session=uuid(),final=false,armed=false,playing=false,stream,ctx,node,source,generation=0,asking=false
let anchor=null,parts=[],start=0,speed=1,elapsed=0,db,queue=new Map(),sending=false,rows=[],oldList=''
const duration=()=>Number.isFinite(v.duration)?v.duration:248.867
const at=()=>final?duration():v.currentTime
const problem=t=>$('problem').textContent=t
async function request(path,body){
 const headers={Authorization:'Bearer '+key}
 const opts={headers,method:body?'POST':'GET',cache:'no-store',signal:AbortSignal.timeout(20000)}
 if(body){headers['Content-Type']='application/json';opts.body=JSON.stringify(body)}
 const r=await fetch(api+path,opts)
 if(!r.ok)throw Error(String(r.status))
 return path.startsWith('/audio/')?r.blob():r.json()
}
function transaction(op){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('outbox','readwrite'),req=op(tx.objectStore('outbox'))
  tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error)
 })
}
async function restore(){
 try{
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))
  db=await new Promise((ok,no)=>{
   const req=indexedDB.open('film26-'+Array.from(new Uint8Array(hash).slice(0,12)).join('-'),1)
   req.onupgradeneeded=()=>req.result.createObjectStore('outbox',{keyPath:'id'})
   req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error)
  })
  for(const n of await transaction(s=>s.getAll()))queue.set(n.id,n)
  drain()
 }catch{db=null}
}
function enqueue(fields){
 const n={id:uuid(),session,film,reviewer:$('name').value.trim()||'Guest',speed:1,final,elapsed,...fields}
 queue.set(n.id,n)
 if(db)transaction(s=>s.put(n)).catch(()=>{db=null})
 $('sync').textContent='Sending…'
 drain()
}
async function drain(){
 if(sending||!queue.size)return
 sending=true
 try{
  for(const [id,n] of queue){
   const saved=await request('/note',n)
   if(saved.id!==id)throw Error()
   queue.delete(id)
   if(db)await transaction(s=>s.delete(id))
   $('sync').textContent='Saved · V'+n.film+' · '+(n.final?'Final thoughts':time(n.at))+(n.pcm?' · Voice':' · Note')
  }
 }catch{$('sync').textContent=queue.size+' waiting to send. Keep this tab open while we retry.'}
 finally{sending=false}
}
setInterval(drain,5000)
window.addEventListener('online',drain)
function flush(){
 if(!parts.length)return
 const bytes=new Uint8Array(parts.length*1280)
 parts.forEach((p,i)=>bytes.set(new Uint8Array(p.buffer),i*1280))
 const seconds=parts.length*.04
 let binary=''
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192))
 enqueue({at:start,until:Math.min(duration(),start+seconds*speed),speed,pcm:btoa(binary)})
 elapsed+=seconds;parts=[]
}
function recordBlock({data}){
 if(!stream||(!final&&(!playing||v.paused||v.seeking)))return
 if(!parts.length){speed=final?1:v.playbackRate;start=final?duration():Math.max(0,v.currentTime-.04*speed)}
 parts.push(data)
 if(parts.length>=150)flush()
 if(final)$('clock').textContent='+'+time(elapsed+parts.length*.04)
}
function release(){
 generation++;asking=false;flush()
 if(node){node.port.onmessage=null;node.disconnect();node=null}
 if(source){source.disconnect();source=null}
 if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
 if(ctx){ctx.close().catch(()=>{});ctx=null}
 paint()
}
function paint(){
 const rec=!!stream&&(final||playing)
 $('voice').disabled=asking
 $('voice').classList.toggle('active',rec)
 $('badge').hidden=!rec
 $('mic').classList.toggle('on',rec)
 $('mode').textContent='V'+film+' / '+(final?'Wrap-up':'Feedback')
 $('heading').textContent=final?'Final thoughts':'Talk as you watch'
 $('explain').textContent=final?'How did the whole film feel? Record as many thoughts as you like, or write them below. Audio goes to Jonny as you speak.':'With voice on, your microphone audio goes to Jonny as the film plays. He can hear it and read an automatic transcript. Pausing stops the mic.'
 $('mic').textContent=asking?'Waiting for microphone…':rec?'● Recording · Sending as you speak':armed?'Mic paused · Resumes with playback':'Mic off · Headphones recommended'
 $('voice').textContent=asking?'Connecting…':final?(rec?'Finish recording':'Record final thoughts'):armed?'Turn off voice':v.paused?'Play & record feedback':'Record feedback'
 $('watch').textContent=final?'Replay':v.paused?(v.currentTime?'Resume · mic off':'Watch only'):'Pause'
 $('done').hidden=final
 $('again').hidden=!final
 $('name').disabled=rec
 $('quality').disabled=final
 $('clock').textContent=time(at())
 $('label').textContent=anchor?.final||(!anchor&&final)?'Write final thoughts':'Write a note'+(anchor?' at '+time(anchor.at):'')
}
async function activate(){
 if(asking||stream)return
 const gen=++generation
 asking=true;paint();problem('')
 try{
  const c=ctx=new AudioContext()
  await c.resume()
  await c.audioWorklet.addModule('mic.js?v=2')
  if(gen!==generation)return
  const s=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
  if(gen!==generation){s.getTracks().forEach(t=>t.stop());return}
  stream=s;asking=false
  source=c.createMediaStreamSource(s)
  node=new AudioWorkletNode(c,'voice',{numberOfOutputs:1,outputChannelCount:[1]})
  node.port.onmessage=recordBlock
  source.connect(node).connect(c.destination)
  s.getAudioTracks()[0].onended=()=>{if(gen===generation){armed=false;release();problem('Microphone disconnected. Turn voice back on to continue.')}}
  paint()
  if(!final&&v.paused)await v.play()
 }catch(err){
  if(gen!==generation)return
  armed=false;release();problem('Recording could not start. Allow microphone access in your browser or use written notes.')
 }
}
function clearDraft(){$('comment').value='';anchor=null}
function saveDraft(){
 const text=$('comment').value.trim()
 if(!text)return
 const p=anchor||{at:at(),final}
 enqueue({at:p.at,until:p.at,final:p.final,text})
 clearDraft();paint()
}
function keepDraft(){
 if($('comment').value.trim()&&!confirm('Discard your unsent written note?'))return false
 clearDraft();return true
}
function wrap(){
 armed=false;playing=false;v.pause();release();final=true;elapsed=0;paint()
}
function restart(){
 if(!keepDraft())return false
 armed=false;release();session=uuid();elapsed=0;final=false;playing=false
 v.currentTime=0;paint();return true
}
function select(i,pos=0){
 armed=false;playing=false;release();v.pause()
 film=i;session=uuid();final=false;elapsed=0;problem('')
 $('title').textContent=label(i)
 for(const b of $('cuts').children)b.setAttribute('aria-pressed',String(+b.dataset.i===i))
 v.poster=api+'/media/'+ticket+'/'+i+'.jpg'
 v.onloadedmetadata=()=>{if(pos)v.currentTime=pos;paint()}
 v.src=api+'/media/'+ticket+'/'+i+$('quality').value+'.mp4'
 paint()
}
$('voice').onclick=()=>{
 if(stream||armed){armed=false;release();return}
 $('listen').pause();armed=!final;activate()
}
$('watch').onclick=()=>{
 if(final){if(!restart())return;return v.play().catch(()=>problem('Press play to start again.'))}
 if(!v.paused){v.pause();return}
 armed=false;release();v.play().catch(()=>problem('Try the 1080p version.'))
}
$('done').onclick=wrap
$('again').onclick=()=>{if(restart()){armed=true;activate()}}
v.onplay=()=>{$('listen').pause();if(final){if(!restart())return v.pause()}if(armed&&!stream)activate();paint()}
v.onplaying=()=>{playing=true;if(armed&&!stream)activate();paint()}
v.onpause=()=>{if(!v.paused)return;playing=false;if(!final)release()}
v.onwaiting=()=>{playing=false;flush();paint()}
v.onseeking=()=>{if(!final){flush();playing=false;paint()}}
v.onseeked=()=>{playing=!v.paused&&v.readyState>=3;paint()}
v.onratechange=flush
v.onended=()=>{if(v.ended)wrap()}
v.ontimeupdate=()=>{if(!final)$('clock').textContent=time(v.currentTime)}
v.onerror=()=>{armed=false;release();problem($('quality').value?'This browser may not play 4K HDR. Choose 1080p.':'The film did not load. Reopen your invitation to reconnect.')}
$('quality').onchange=()=>{const pos=v.currentTime,old=session;select(film,pos);session=old}
$('comment').oninput=()=>{if(!$('comment').value)anchor=null;else if(!anchor)anchor={at:at(),final};paint()}
$('form').onsubmit=e=>{e.preventDefault();saveDraft()}
addEventListener('pagehide',()=>{armed=false;v.pause();release()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(armed||stream||asking)){armed=false;v.pause();release()}})
addEventListener('beforeunload',e=>{if(parts.length||queue.size||$('comment').value){e.preventDefault();e.returnValue=''}})
function renderNotes(){
 const filter=Number($('filter').value),previous=$('pass').value
 const groups=new Map()
 for(const r of [...rows].reverse()){
  if(!filter||r.film===filter)if(!groups.has(r.session))groups.set(r.session,r)
 }
 $('pass').replaceChildren(new Option('All viewings',''))
 let count=0
 for(const [id,r] of groups){
  const opt=new Option('#'+(++count)+' · V'+r.film+' · '+r.reviewer+' · '+new Date(r.stamp).toLocaleString(),id)
  $('pass').add(opt)
 }
 if(groups.has(previous))$('pass').value=previous
 const pass=$('pass').value
 const view=rows.filter(r=>(!filter||r.film===filter)&&(!pass||r.session===pass)&&(!$('finalOnly').checked||r.final)&&($('quiet').checked||r.status!=='quiet'))
 if(pass)view.sort((a,b)=>a.stamp.localeCompare(b.stamp))
 const list=$('rows');list.replaceChildren()
 if(!view.length)list.append(el('p','No comments here yet. This view updates automatically.'))
 for(const r of view){
  const a=el('article',''),summary=el('div','')
  const words=r.words?JSON.parse(r.words):[]
  const when=Math.min(r.until,words[0]?.[0]??r.at)
  const jump=el('button','V'+r.film+' · '+(r.final?'Final thoughts':time(when)))
  jump.onclick=()=>{
   if(!keepDraft())return
   $('listen').pause()
   const pos=r.final?Math.max(0,r.at-7):Math.max(0,when-.35)
   select(r.film,pos);$('stage').scrollIntoView({block:'center'})
   v.play().catch(()=>problem('Press play to continue.'))
  }
  summary.append(el('span',r.reviewer+' · '+new Date(r.stamp).toLocaleString()+' · '+(r.status==='typed'?'Written':r.status==='pending'?'Transcribing…':'Audio · '+(r.final?'+'+time(r.elapsed):time(r.at)+' – '+time(r.until)))))
  summary.append(el('p',r.text||(r.status==='pending'?'Receiving voice feedback…':r.status==='quiet'?'No speech detected':'Audio available')))
  a.append(jump,summary)
  if(r.status!=='typed'){
   const hear=el('button','Listen')
   hear.onclick=async()=>{
    v.pause();armed=false;release()
    try{
     const l=$('listen')
     if(l.src)URL.revokeObjectURL(l.src)
     l.src=URL.createObjectURL(await request('/audio/'+r.id));l.hidden=false;await l.play()
     hear.textContent='Playing…';l.onpause=()=>{hear.textContent='Listen'}
    }catch{hear.textContent='Retry audio'}
   }
   a.append(hear)
  }
  list.append(a)
 }
}
async function update(){
 try{
  const next=await request('/notes'),raw=JSON.stringify(next)
  if(raw!==oldList){oldList=raw;rows=next;renderNotes()}
  $('live').textContent='Live · '+rows.length+' items'
 }catch{$('live').textContent='Reconnecting…'}
 finally{setTimeout(update,5000)}
}
$('export').onclick=()=>{
 const a=el('a','Download')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}))
 a.download='Family films - notes.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
for(const id of ['filter','pass','quiet','finalOnly'])$(id).onchange=renderNotes
$('retry').onclick=()=>location.reload()
function mobileTip(){
 const tip=$('tip')
 if(!matchMedia('(max-width: 790px), (pointer: coarse) and (max-width: 1366px)').matches||!tip.showModal)return
 try{if(sessionStorage.getItem('films26-tip'))return}catch{}
 $('continue').onclick=()=>tip.close()
 tip.onclose=()=>{try{sessionStorage.setItem('films26-tip','seen')}catch{}}
 tip.showModal()
}
async function init(){
 if(!/^[a-zA-Z0-9_-]{43}$/.test(key)){$('message').textContent='Invitation required';return}
 try{
  const info=await request('/open',{})
  ticket=info.ticket;owner=info.owner
  await restore()
  mobileTip()
  $('filter').add(new Option('All versions',''))
  for(let i=1;i<=6;i++){
   const b=el('button',''),img=new Image(),s=el('span','')
   b.dataset.i=i;b.setAttribute('aria-label',label(i))
   b.onclick=()=>{if(keepDraft())select(i)}
   img.src=api+'/media/'+ticket+'/'+i+'.jpg';img.alt=''
   s.append(el('b','V'+i),names[i]);b.append(img,s);$('cuts').append(b)
   $('filter').add(new Option(label(i),String(i)))
  }
  $('gate').hidden=true;$('app').hidden=false
  if(owner){$('role').textContent='Owner · private';$('inbox').hidden=false;update()}
  const first=Number(new URLSearchParams(location.search).get('v'))
  select([1,2,3,4,5,6].includes(first)?first:1)
 }catch(e){$('message').textContent=e.message==='403'?'This invitation is invalid':'Unable to reach the screening room'}
}
init()
