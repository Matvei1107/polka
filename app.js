'use strict'
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const motion=matchMedia('(prefers-reduced-motion: reduce)')
$$('svg:not(#chart)').forEach(s=>s.setAttribute('aria-hidden','true'))
const menu=$('#menu'),burger=$('.burger')
function toggle(open){
 menu.classList.toggle('open',open)
 burger.setAttribute('aria-expanded',open)
 if(open)menu.querySelector('a').focus()
}
burger.onclick=()=>toggle(!menu.classList.contains('open'))
document.addEventListener('click',e=>{if(!burger.contains(e.target))toggle(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.classList.contains('open')){toggle(false);burger.focus()}})
menu.onfocusout=()=>requestAnimationFrame(()=>{if(!menu.contains(document.activeElement)&&burger!==document.activeElement)toggle(false)})
$$('[data-view]').forEach(button=>button.onclick=()=>{
 const before=button.dataset.view==='0'
 $$('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b===button))
 $('#listing').classList.toggle('before',before)
 $('#name').textContent=before?'Кружка синяя':'Термокружка с крышкой, 450 мл'
 $('#explain').textContent=before?'На фото нет размеров. По названию даже неясно, держит ли кружка тепло.':'Диаметр дна виден на первом фото. Покупателю не придётся искать его в отзывах.'
})
const fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:2})
const money=n=>fmt(n)+' ₽'
const download=(name,text,mime='text/plain')=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\uFEFF',text],{type:mime+';charset=utf-8'}))
 a.download=name;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
const fields=[['Закупка',650],['Упаковка',30],['Доставка',100],['Комиссия',20,true],['Реклама на заказ',0],['Налог от цены',0,true],['Доля возвратов',0,true],['Расход на возврат',0]]
fields.forEach(([label,v,rate],i)=>{
 const l=document.createElement('label')
 l.textContent=label+(rate?', %':', ₽')
 const input=document.createElement('input')
 Object.assign(input,{id:'val'+i,name:['cost','package','shipping','fee','ads','tax','returns','loss'][i],autocomplete:'off',type:'number',inputMode:'decimal',min:0,max:rate?100:1000000,step:'any',defaultValue:v})
 l.append(input);$(i<4?'#fields':'#extra').append(l)
})
const nums=$$('.inputs input[type=number]'),slide=$('#slide')
const colors=['#2443d8','#9b6ad6','#ff8a45','#248d98','#d24e84','#59489b','#98713c','#91c831']
let previous,values
function showValue(amount){
 const box=$('#result')
 if(previous!==undefined&&amount!==previous&&!motion.matches){
  box.animate([{transform:'translateY(4px)',opacity:.7},{transform:'none',opacity:1}],{duration:225,easing:'ease-out'})
 }
 previous=amount;box.textContent=money(amount)
}
function update(){
 const wrong=nums.filter(n=>!n.value||!n.validity.valid||Math.abs(n.valueAsNumber*100-Math.round(n.valueAsNumber*100))>1e-6)
 for(const n of nums)n.setAttribute('aria-invalid',wrong.includes(n))
 $('#table').disabled=!!wrong.length
 $('#alert').textContent=wrong.length?('Проверьте поле «'+wrong[0].parentNode.textContent+'». Введите число от '+wrong[0].min+' до '+wrong[0].max+' с точностью до сотых.'):''
 const chart=$('#chart')
 $('#lines').replaceChildren();chart.replaceChildren()
 if(wrong.length){
  $('#outcome').classList.remove('gain');$('#percent').textContent=$('#result').textContent='—';$('#outcome').textContent='Нет расчёта';return
 }
 const [s,cost,wrap,shipping,fee,ads,tax,ret,loss]=nums.map(n=>+n.value)
 slide.max=Math.max(4000,Math.ceil(s/100)*100)
 slide.value=s
 const costArr=[cost,wrap,shipping,s*fee/100,ads,s*tax/100,ret*loss/100].map(x=>Math.round(x*100))
 const price=Math.round(s*100),spent=costArr.reduce((a,b)=>a+b,0),rest=price-spent
 const labels=['Закупка','Упаковка','Доставка','Комиссия','Реклама','Налог','Резерв на возвраты']
 values=[['Цена продажи',price],...labels.map((l,i)=>[l,costArr[i]]),['Остаток',rest]]
 $('#outcome').textContent=rest<0?'Убыток':'Остаток'
 $('#result').style.color=rest<0?'#ab171f':''
 $('#outcome').classList.toggle('gain',rest>0);showValue(rest/100)
 const fraction=rest/price*100
 $('#percent').textContent=Math.abs(fraction)>999?'< −999%':fmt(Math.round(fraction*10)/10)+'%'
 let offset=0
 ;[...costArr,Math.max(rest,0)].forEach((value,i)=>{
  if(value===0)return
  const part=value/Math.max(price,spent)*100
  const c=document.createElementNS('http://www.w3.org/2000/svg','circle')
  for(const [k,v] of Object.entries({cx:60,cy:60,r:51,pathLength:100,stroke:colors[i],'stroke-width':15,'stroke-dasharray':part+' '+(100-part),'stroke-dashoffset':-offset}))c.setAttribute(k,v)
  chart.append(c);offset+=part
  if(i<labels.length){
   const line=document.createElement('div')
   line.className='row'
   line.innerHTML='<span class="key"><i style="background:'+colors[i]+'"></i>'+labels[i]+'</span><b>'+money(value/100)+'</b>'
   $('#lines').append(line)
  }
 })
}
nums.forEach(n=>n.oninput=update)
slide.oninput=()=>{$('#sale').value=slide.value;update()}
$('#reset').onclick=()=>{nums.forEach(n=>n.value=n.defaultValue);update()}
$('#table').onclick=()=>download('Полка — расчёт.csv',['Статья;Сумма в рублях',...values.map(([k,v])=>k+';'+(v/100).toFixed(2).replace('.',','))].join('\r\n'),'text/csv')
update()
const checks=['Сравнить цены похожих товаров','Найти частую жалобу в отзывах','Уточнить стоимость закупки и доставки','Посчитать остаток после расходов','Показать размер товара на фото','Проверить карточку на телефоне']
const items=checks.map(t=>{const label=document.createElement('label'),c=document.createElement('input')
 c.type='checkbox';c.name='ready'+checks.indexOf(t);label.append(c,t);$('#list').append(label);return c})
function progress(){$('#progress').textContent='Готово '+items.filter(c=>c.checked).length+' из '+items.length}
$('#list').onchange=progress;progress()
$('#save').onclick=()=>download('Полка — чек-лист.txt',['Перед первой публикацией','',...items.map((c,i)=>(c.checked?'[x] ':'[ ] ')+checks[i]),'',$('#progress').textContent].join('\r\n'))
const dialog=$('dialog'), panel=$('#panel'),home=$('#home'),form=$('form'),done=$('#done')
let from
$$('[data-open]').forEach(btn=>btn.onclick=()=>{
 from=btn;dialog.append(panel);dialog.showModal()
 ;(done.hidden?(matchMedia('(pointer:coarse)').matches?$('#formTitle'):form.elements.first):done).focus()
})
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
dialog.onclose=()=>{home.append(panel);from?.focus({preventScroll:true});from=null}
const validate=input=>{
 const first=input.name==='first',v=input.value.trim()
 const msg=(first?!v:!input.validity.valid||!/^.+@[^@\s]+\.[^@\s]+$/.test(v))?(first?'Укажите имя.':'Проверьте адрес, например name@example.com.'):''
 $('#'+input.name+'Error').textContent=msg
 input.setAttribute('aria-invalid',!!msg)
 return !msg
}
form.oninput=e=>{if(e.target.getAttribute('aria-invalid')==='true')validate(e.target);$('#errors').textContent=''}
form.onsubmit=async e=>{
 e.preventDefault()
 const bad=[...form.querySelectorAll('input')].filter(n=>!validate(n))
 if(bad.length){$('#errors').textContent=bad.length===2?'Заполните оба поля.':'';bad[0].focus();return}
 if(form.hasAttribute('data-local')){
  const button=form.querySelector('button')
  if(button.disabled)return
  const body=JSON.stringify({name:form.elements.first.value.trim(),email:form.elements.email.value.trim()})
  button.disabled=true;button.textContent='Сохраняем…'
  try{
   const r=await fetch('/register',{method:'POST',headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(8000)})
   if(!r.ok||!(await r.json()).ok)throw Error()
   done.querySelector('h3').textContent='Заявка сохранена'
   done.querySelector('p').textContent='Тестовая запись добавлена в локальную базу. Письмо не отправлялось.'
  }catch{ $('#errors').textContent='Не удалось сохранить заявку. Проверьте локальный сервер и повторите попытку.';return }
  finally{button.disabled=false;button.textContent='Сохранить заявку'}
 }
 form.reset();form.hidden=true;done.hidden=false;if(dialog.open||!from)done.focus()
}
$('#again').onclick=()=>{form.hidden=false;done.hidden=true;form.elements.first.focus()}
if('IntersectionObserver' in window&&!motion.matches){
 const appear=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
  if(isIntersecting){target.classList.add('play');appear.unobserve(target)}
 }))
 $$('h2,.listing,.receipt').forEach(t=>appear.observe(t))
}

