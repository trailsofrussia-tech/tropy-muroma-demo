/* Optional, private audition of an editor's own narration. No upload or auto-play.
   A Blob URL lasts only for the current document. IndexedDB retention is opt-in. */
const LocalClips=(()=>{
 const entries=new Map()
 let selectedId='bank',busy=false,db=null
 const key=o=>o.stopId||o.id
 const record=o=>entries.get(key(o))
 const src=o=>record(o)?.url||o.media.audio
 const item=id=>byId[id]||stepBy(id)||Quests.list(id?.split('-')[0]).find(t=>t.stopId===id)
 const title=o=>o.id?'Гид '+number2(o.guideOrder)+' · '+o.chapter:'Квест · этап '+number2(o.order)
 function detach(id){
  const old=entries.get(id)
  if(old){if($('#miniAudio .deck')?.dataset.key===id)releasePlayer('mini');URL.revokeObjectURL(old.url);entries.delete(id);markTab(tab)}
 }
 function attach(row,persistent){
  if(!item(row.id))return
  const url=URL.createObjectURL(row.file)
  detach(row.id)
  entries.set(row.id,{url,persistent,name:row.name,transcript:row.transcript})
 }
 function transact(fn){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('recordings','readwrite')
   const request=fn(tx.objectStore('recordings'))
   tx.oncomplete=()=>resolve(request.result)
   tx.onabort=tx.onerror=()=>reject(tx.error)
  })
 }
 async function init(){
  try{
   if(!window.indexedDB||!URL.createObjectURL)return
   db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open(uid+'.audio',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('recordings',{keyPath:'id'})
    req.onsuccess=()=>resolve(req.result)
    req.onerror=req.onblocked=reject
   })
   db.onversionchange=()=>{db.close();db=null}
   for(const row of await transact(store=>store.getAll()))attach(row,true)
   if(['recordings','reader','headphone','task','result'].includes(screen.split(':')[0])&&!$('#voiceFile')?.files?.length&&!$('audio'))renderPanel(true)
  }catch{db=null}
 }
 function page(id){
  if(item(id))selectedId=id
  if(running()&&!scenes().some(p=>p.id===id)&&!steps.filter(readyStep).some(t=>t.stopId===id))selectedId=target().anchor
  const o=item(selectedId),local=record(o)
  const options=arr=>arr.map(x=>`<option value="${key(x)}" ${key(x)===selectedId?'selected':''}>${src(x)?'● ':''}${title(x)}</option>`).join('')
  return `<h2>Своя озвучка</h2><p>Выберите готовую аудиозапись с устройства. Её услышите только вы, файл остаётся в этом браузере.</p>
   <label class="picker">Глава или этап<select id="clipSelect"><optgroup label="Гид">${options(scenes())}</optgroup><optgroup label="${Quests.title()}">${options(steps.filter(readyStep))}</optgroup></select></label>
   ${local?`<div class="mynote">${escapeHTML(local.name)}<small>${local.persistent?'Сохранено в этом браузере':'До закрытия или обновления страницы'}</small></div>${audioBox(o,true)}
   ${o.id?btn('read:'+o.id,'Открыть главу','primary','book'):target()===o?btn('task','К заданию','primary','book'):''}
   ${btn('removeClip:'+key(o),'Удалить местную копию','plain red')}`:`
   <form id="clipForm"><label class="picker">Запись с устройства<input id="voiceFile" type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.opus" required></label>
   <label class="picker">Текст этой записи <small>Если хотите добавить расшифровку</small><textarea id="voiceText" maxlength="16000" rows="3" placeholder="Необязательно"></textarea></label>
   ${db?'<label class="retain"><input type="checkbox" id="retain"> Хранить копию в этом браузере</label>':''}
   <small id="clipLife">По умолчанию запись доступна до закрытия или обновления страницы.</small>
   <button class="primary" type="submit">${icon('headphone')}Подключить запись</button></form>`}
   ${entries.size?'<h3>Мои записи</h3>'+[...entries.keys()].filter(id=>!running()||revealed(id)||steps.filter(readyStep).some(t=>t.stopId===id)).map(id=>row('clip:'+id,'headphone',title(item(id)),escapeHTML(entries.get(id).name))).join(''):''}
   <p class="smallprint">Удобнее всего использовать MP3. Для включения авторской записи в общую версию понадобится добавить её в исходники.</p>`
 }
 function bind(){
  $('#clipSelect').onchange=e=>openPanel('recordings:'+e.target.value,true)
  const form=$('#clipForm')
  if(!form)return
  if($('#retain'))$('#retain').onchange=e=>$('#clipLife').textContent=e.target.checked?'Копия сохранится на этом устройстве. Удалить её можно здесь.':'Запись останется только до закрытия или обновления страницы.'
  form.onsubmit=async e=>{
   e.preventDefault()
   if(busy||demo)return
   const id=selectedId,file=$('#voiceFile').files[0],retain=!!$('#retain')?.checked
   if(!file?.size||(!/^audio\//i.test(file.type)&&!/\.(mp3|wav|m4a|ogg|aac|opus)$/i.test(file.name))){toast('Выберите непустой аудиофайл.');return}
   const row={id,file,name:file.name,transcript:$('#voiceText').value.trim()}
   busy=true
   try{
    if(retain)await transact(store=>store.put(row))
    attach(row,retain);markTab(tab);delete s.tracks[id];save()
    if(form.isConnected)openPanel('recordings:'+id,true)
    toast('Запись подключена. Нажмите «Слушать».')
   }catch{toast('Не удалось подключить файл. Попробуйте небольшую запись без сохранения копии.')}
   finally{busy=false}
  }
 }
 async function remove(id){
  if(busy||demo||!entries.has(id))return
  busy=true
  try{
   if(entries.get(id).persistent)await transact(store=>store.delete(id))
   detach(id);delete s.tracks[id];save()
   if(screen==='removeClip:'+id)back()
   toast('Запись отключена. Файл на устройстве остался.')
  }catch{toast('Не удалось удалить копию. Откройте настройки ещё раз.')}
  finally{busy=false}
 }
 return {init,src,record,remove,page,bind}
})()

