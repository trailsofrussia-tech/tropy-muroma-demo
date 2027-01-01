'use strict'
// A destination is always a fixed landmark. No device position or personal data in links.
const Visit=(()=>{
 const photos={
  bank:['view20c.webp','Набережная с высоты. Старт на дорожке у Оки. Точное место показано меткой.'],
  emb:['view20c.webp','Набережная Оки со смотровой площадки'],
  park:['rotunda.webp','Ротонда в Окском парке'],
  hill:['view20b.webp','Вид со смотровой площадки над Окой'],
  ilya:['view21a.webp','Памятник Илье Муромцу на смотровой площадке'],
  asc:['view03b.webp','Вознесенская церковь на Московской, 15А. Ориентир — белая колокольня.'],
  kalach:['view02b.webp','Скульптура калачника с калачом в руке'],
  exhibit:['view04b.webp','Здание выставочного центра на Московской'],
  merchant:['view05c.webp','Скульптурная группа на Московской'],
  plaza:['view07b.webp','Здание администрации'],
  square:['view11b.webp','Ориентир на площади — памятник Петру и Февронии. Старт на дорожке со стороны Первомайской, примерно в 65 м от памятника.'],
  troits:['view09b.webp','Купола Троицкого монастыря'],
  couple:['view10b.webp','Памятник Петру и Февронии'],
  ann:['view11c.webp','Благовещенский монастырь'],
  zv:['view14b.webp','Памятник Владимиру Зворыкину'],
  arcades:['view15b.webp','Арки торговых рядов'],
  gate:['view16b.webp','Вход в Окский парк'],
  avenue:['view18b.webp','Аллея Героев в парке'],
  may:['view19b.webp','Фрагмент мемориального щита'],
  kosma:['view23b.webp','Церковь Космы и Дамиана на берегу'],
  smol:['view24b.webp','Смоленская церковь'],
  spas:['view25c.webp','Часовня у Спасо-Преображенского монастыря'],
  prison:['view27b.webp','Здание на площади Революции'],
  loaf:['view29c.webp','Памятник калачу на Ленина'],
  ermak:['view31c.webp','Памятник Ермакову в сквере'],
  tower:['view32b.webp','Кирпичная водонапорная башня'],
  victory:['view34b.webp','Мемориал на площади Победы'],
  theater:['view35b.webp','Здание городского театра']
 }
 const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 function photo(id,open=false){
  if(!photos[id])return ''
  const [src,cap]=photos[id]
  return `<details class="look24" ${open?'open':''}><summary>Как выглядит точка</summary><figure><img alt="${esc(cap)}" src="${src}" loading="lazy"><figcaption>${esc(cap)}</figcaption></figure></details>`
 }
 const url=p=>`https://yandex.ru/maps/?rtext=~${p.lat},${p.lon}&rtt=pd`
 function route(p,label='Построить маршрут'){
  return `<a class="directions24" href="${url(p)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${icon('forward')}<span>${label}<small>В Яндекс Картах · пешком</small></span></a>`
 }
 function report(place,where=''){
  return `<button type="button" class="report24" data-feedback="${esc(place)}" data-where="${esc(where)}">${icon('flag')}Сообщить о проблеме</button>`
 }
 const reasons=['Не найден ориентир','Проход закрыт','Ошибка в тексте','Не сработала геолокация','Другое']
 function feedback(place,where){
  const d=document.createElement('dialog');d.className='send24';d.setAttribute('aria-labelledby','sendTitle')
  d.innerHTML=`<div class="top24"><h2 id="sendTitle">Сообщить о проблеме</h2><button aria-label="Закрыть" type="button">${icon('close')}</button></div><b>${esc(place)}</b><label>Что произошло?<select>${reasons.map(r=>`<option>${r}</option>`).join('')}</select></label><label>Подробности, если нужны<textarea rows="3" maxlength="700" placeholder="Например, где перекрыт проход"></textarea></label><p>Откроется черновик письма команде «Троп Мурома». Координаты телефона и записи дневника не прикладываются.</p><a class="compose24">Открыть почту ${icon('forward')}</a><button type="button" class="copy24">Скопировать обращение</button><small role="status">trailsofrussia@gmail.com</small>`
  document.body.append(d)
  const q=k=>d.querySelector(k),email='trailsofrussia@gmail.com'
  const note=()=>['Тропы Мурома',where,place,q('select').value,q('textarea').value.trim()].filter(Boolean).join('\n')
  const update=()=>q('a').href='mailto:'+email+'?subject='+encodeURIComponent('Тропы Мурома · '+q('select').value)+'&body='+encodeURIComponent(note())
  update();d.oninput=d.onchange=update;d.onclose=()=>d.remove()
  q('.top24 button').onclick=()=>d.close()
  q('.copy24').onclick=async()=>{
   try{await navigator.clipboard.writeText(email+'\n\n'+note());q('small').textContent='Адрес и текст скопированы'}
   catch{const a=document.createElement('textarea');a.readOnly=true;a.value=email+'\n\n'+note();q('small').replaceChildren(a);a.select()}
  }
  d.showModal()
 }
 document.addEventListener('click',e=>{const b=e.target.closest('[data-feedback]');if(b)feedback(b.dataset.feedback,b.dataset.where)})
 return {photo,photos,route,report}
})()

