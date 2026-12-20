(()=>{
'use strict';
const $=id=>document.getElementById(id);
const moneyOpts={
  EUR:['€',1],USD:['$',1],MXN:['$',12],COP:['$',1200],ARS:['$',700],
  CLP:['$',550],PEN:['S/',2],DOP:['$',30],GBP:['£',1]
};
const fields=[
  ['received','primary','Alquiler neto que cobrarías',1000,0,3000,10,'money'],
  ['paid','primary','Alquiler que pagarías',850,0,3000,10,'money'],
  ['extra','primary','Gastos extra por alquilarla',50,0,500,5,'money'],
  ['emptyMonths','primary','Meses sin inquilino al año',0,0,12,1,'month'],
  ['instalment','direct','Cuota de la hipoteca',600,0,3500,10,'money'],
  ['price','mortgageRows','Precio de compra',150000,0,600000,1000,'capital'],
  ['cash','mortgageRows','Entrada',30000,0,200000,1000,'capital'],
  ['interest','mortgageRows','Interés anual fijo',3.5,0,20,.1,'rate'],
  ['term','mortgageRows','Plazo de la hipoteca',25,1,40,1,'year'],
  ['maintenance','shared','Mantenimiento habitual',100,0,500,5,'money'],
  ['horizon','years','Tiempo que quieres comparar',1,1,30,1,'year']
];
const cn=new Intl.NumberFormat('es-ES',{useGrouping:'always',maximumFractionDigits:2});
const fmt=n=>cn.format(n).replace(/^(\d)(\d{3})(?=,|$)/,'$1.$2');
const cents=x=>Math.round(x*100)/100;
let code='EUR',model,annual=false,computed=false,liveTimer=0,frame=0;
const scenarios=new Map(),refs={};
const scaled=type=>type==='money'||type==='capital';
const unit=()=>moneyOpts[code][0],factor=()=>moneyOpts[code][1];
const asMoney=n=>{const x=cents(n),s=fmt(x);return Number.isInteger(x)?s:s.replace(/,(\d)$/,all=>all+'0')};
const cash=n=>asMoney(n)+'\u00a0'+unit();
const periods=(n,s,p)=>fmt(n)+' '+(n===1?s:p);
const years=n=>periods(n,'año','años');
const months=n=>periods(n,'mes','meses');
const valOf=(v,t)=>scaled(t)?cash(v):t==='rate'?fmt(v)+' %':t==='month'?months(v):years(v);
function initial(){
  const o={};
  for(let [key,,,def,,,,kind] of fields)o[key]=def*(scaled(kind)?factor():1);
  return o
}
function showHelp(title,body){
  $('dialogTitle').textContent=title;
  $('dialogContent').innerHTML=body;
  $('dialog').showModal();$('ok').focus({preventScroll:true})
}
// Los ejemplos se generan al abrir cada ayuda con las cifras actuales.
function explanation(key){
  const m=model,r=compare(m,computed);
  const bold=n=>'<strong>'+cash(n)+'</strong>';
  const loan=bold(m.price-m.cash);
  const period=m.horizon===1?5:m.horizon;
  const diff=Math.abs(r.delta);
  const annualRent=bold(r.rent);
  const help={
    received:[
      'Escribe cuánto te queda de un mes completo de alquiler después de impuestos. La calculadora descuenta aparte los gastos extra y los meses sin inquilino.',
      'Si cobras '+bold(m.received)+' al mes durante '+months(r.occupied)+', recibes '+annualRent+' al año.'
    ],
    paid:[
      'Escribe lo que pagarías cada mes por vivir en otra casa. Seguirías pagándolo aunque tu propiedad estuviera vacía.',
      'Con un alquiler de '+bold(m.paid)+' al mes, pagarías '+bold(m.paid*12)+' al año.'
    ],
    extra:[
      'Suma solo los gastos que aparecen al alquilar tu casa, como la comisión de una agencia o un seguro adicional. Si tienes una cifra anual, divídela entre 12.',
      'Con '+bold(m.extra)+' al mes, reservamos '+bold(m.extra*12)+' al año, incluso si hay meses sin inquilino.'
    ],
    emptyMonths:[
      'Elige cuántos meses al año crees que tu casa estará vacía. Esos meses dejas de cobrar, pero sigues pagando tus gastos y el alquiler de la otra casa.',
      m.emptyMonths===0?'Con un mes vacío, cobrarías 11 meses y recibirías '+bold(m.received)+' menos al año.':'Con '+months(m.emptyMonths)+' sin inquilino, cobras durante '+months(r.occupied)+' y recibes '+annualRent+' al año.'
    ],
    instalment:[
      'Si ya sabes cuánto pagas al banco cada mes, escribe aquí esa cantidad. Si aún no lo sabes, elige <strong>Calcular cuota</strong> para estimarla. Si tu casa ya está pagada, pon 0.',
      'Si tu cuota sube '+bold(100*factor())+', las dos opciones te cuestan '+bold(100*factor())+' más al mes. El ahorro entre ellas sigue igual.'
    ],
    price:[
      'Escribe el precio total de la casa antes de descontar la entrada. Deja fuera los impuestos y los gastos de compra.',
      'Si la casa cuesta '+bold(m.price)+' y aportas '+bold(m.cash)+', necesitas pedir '+loan+' al banco.'
    ],
    cash:[
      'La entrada es lo que pagas con tus ahorros al comprar. Si compras al contado, pon aquí el precio completo de la vivienda.',
      'Con una entrada de '+bold(m.cash)+', el préstamo sería de '+loan+'.'
    ],
    interest:[
      'Es el porcentaje anual que cobra el banco por el dinero que aún debes. En esta simulación se mantiene fijo durante todo el préstamo.',
      'Si el interés anual fuera del 3,5 %, escribe <strong>3,5</strong>. La calculadora lo aplica al calcular la cuota mensual.'
    ],
    term:[
      'Es el tiempo que tienes para devolver el préstamo al banco. Con el mismo préstamo e interés, un plazo más largo reduce la cuota mensual.',
      'Una hipoteca puede durar <strong>25 años</strong> aunque solo quieras comparar los gastos de <strong>1 año</strong>.'
    ],
    maintenance:[
      'Incluye lo que pagarías por tu casa tanto si vives en ella como si la alquilas, por ejemplo, la comunidad o el seguro básico. Pon solo una vez cada gasto.',
      'Tu cuota de '+bold(r.mortgage)+' más '+bold(m.maintenance)+' de mantenimiento suman '+bold(r.common)+' al mes en ambas opciones.'
    ],
    horizon:[
      'Elige durante cuántos años quieres sumar el ahorro. Suponemos que los alquileres, los gastos y los meses sin inquilino se repiten cada año. El plazo de la hipoteca se elige aparte.',
      diff?'Con una diferencia de '+bold(diff)+' al año, en '+years(period)+' ahorrarías '+bold(diff*period)+(r.delta>0?' al alquilar tu casa.':' al vivir en tu casa.'):'Con tus cifras hay un empate. Si las cantidades se mantienen, ambas opciones seguirán costando lo mismo.'
    ],
    payment:[
      'Es lo que pagarías al banco cada mes. Usamos el precio de la casa, la entrada, el interés fijo y el plazo. Si ya conoces tu cuota, elige <strong>Sé mi cuota</strong>.',
      'La cuota estimada de '+bold(r.mortgage)+' se incluye en ambas opciones. El mantenimiento se suma aparte.'
    ],
    balance:[
      'Empatas cuando lo que cobras cubre justo el alquiler de la otra casa y los gastos extra. Si cobras más, te conviene alquilar tu casa. Si cobras menos, te conviene vivir en ella.',
      'En un año cobras '+annualRent+' y necesitas '+bold(r.otherCosts)+' para cubrir esos gastos. '+
        (r.totalB<0?'También cubres la hipoteca y el mantenimiento, y te quedan '+bold(-r.totalB)+'.':
         r.delta>0?'Eso reduce en '+bold(diff)+' lo que pones de tu bolsillo.':
         r.delta<0?'Si alquilas tu casa, tienes que poner '+bold(diff)+' más de tu bolsillo.':
         'Por eso aportas lo mismo en ambos casos.')
    ]
  };
  const [main,example]=help[key];
  return '<p>'+main+'</p><p class="example">'+example+'</p>'+
    (key==='balance'?'<p>La hipoteca y el mantenimiento se pagan en ambos casos. Aquí comparamos cuánto sale de tu bolsillo con el alquiler neto que indicas. Para medir la rentabilidad total de la inversión hacen falta más datos.</p>':'')
}
function addHint(parent,key,label){
  const btn=document.createElement('button');
  btn.type='button';btn.className='hint';btn.id='hint-'+key;
  btn.setAttribute('aria-label','Ayuda sobre '+label.toLowerCase());
  btn.setAttribute('aria-haspopup','dialog');btn.setAttribute('aria-controls','dialog');
  btn.innerHTML='<svg aria-hidden="true" class="icon"><use href="#info"/></svg>';
  btn.onclick=()=>showHelp(label,explanation(key));
  parent.append(btn)
}
function row([key,container,label,def,min,max,step,type]){
  const el=document.createElement('div');
  el.className='entry';
  el.innerHTML='<div class="rowHead"><div class="label"><label for="'+key+'">'+label+'</label>'+
    '</div><div class="control"><input type="text" inputmode="'+(type==='rate'?'decimal':'numeric')+'" autocomplete="off" spellcheck="false" maxlength="24" id="'+key+'" aria-describedby="unit-'+key+'"><b id="unit-'+key+'"></b></div></div>'+
    '<input type="range" id="'+key+'-bar" aria-label="'+label+'"><div class="msg" role="status" hidden></div>';
  $(container).append(el);
  const text=$(key),range=$(key+'-bar'),box=el.querySelector('.control'),unitLabel=$('unit-'+key),msg=el.querySelector('.msg');
  const r={text,range,box,unitLabel,type,min,max,step,msg,label};refs[key]=r;
  addHint(el.querySelector('.label'),key,label);
  box.addEventListener('click',e=>{if(e.target!==text)text.focus()});
  text.addEventListener('focus',()=>{
    text.dataset.original=String(model[key]);
    text.value=String(model[key]).replace('.',',');text.select();
  });
  text.addEventListener('mouseup',e=>{if(text.selectionEnd-text.selectionStart===text.value.length)e.preventDefault()});
  text.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key==='Escape'){
      e.preventDefault();
      if(e.key==='Escape')text.value=text.dataset.original;
      text.blur()
    }
  });
  function parse(){
    let value=text.value.trim().replace(/\s/g,'');
    if(scaled(type))value=value.replace(/[.,](?=\d{3}(?:[.,]|$))/g,'');
    if(!/^\d+([.,]\d{0,2})?$/.test(value))return NaN;
    const n=Number(value.replace(',','.'));
    return type==='rate'||scaled(type)?cents(n):Number.isInteger(n)?n:NaN;
  }
  function message(str=''){
    box.classList.toggle('invalid',!!str);text.setAttribute('aria-invalid',String(!!str));
    msg.textContent=str;msg.hidden=!str
  }
  text.addEventListener('input',()=>{
    const n=parse();
    if(!Number.isFinite(n)||n<min||n>limit(key)){
      message(text.value===''?'':'Escribe una cifra entre '+fmt(min)+' y '+fmt(limit(key))+'.');
      return
    }
    message();update(key,n,true)
  });
  text.addEventListener('blur',()=>{
    const n=parse();
    if(Number.isFinite(n)&&n>=min&&n<=limit(key))update(key,n);
    else if(key==='cash'&&n>model.price)update(key,model.price);
    message();sync(key);refresh();
  });
  range.addEventListener('input',()=>{
    message();
    const jump=pickStep(key),n=Number(range.value);
    const v=n===Number(range.max)?n:Math.round(n/jump)*jump;
    update(key,Math.min(limit(key),Math.max(min,cents(v))));
  });
  range.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowDown','ArrowUp','ArrowRight','PageDown','PageUp'].includes(e.key))return;
    e.preventDefault();
    let delta=pickStep(key)*(/Left|Down/.test(e.key)?-1:1)*(e.key.startsWith('Page')?10:1);
    update(key,cents(Math.min(Number(range.max),Math.max(min,model[key]+delta))));
  })
}
function limit(key){
  if(key==='cash')return model.price;
  const r=refs[key];return scaled(r.type)?(r.type==='money'?1e8:1e11):r.max
}
function pickStep(key){
  const r=refs[key];
  if(!scaled(r.type))return r.step;
  if(key==='cash'&&model.price<100*factor())return 1;
  if(key==='cash'&&model.price<25000*factor())return Math.max(1,Math.round(model.price/100));
  return Math.max(1,r.step*factor())
}
function sync(key,editing=false){
  const {text,range,type,box,min,max,unitLabel}=refs[key],v=model[key];
  const baseMax=scaled(type)?max*factor():max;
  if(key==='cash')range.max=Math.max(.01,model.price);
  else if(Number(range.max)<v||!range.hasAttribute('max'))range.max=Math.max(baseMax,Math.min(limit(key),Math.ceil(1.25*v)));
  if(!scaled(type))range.max=max;
  range.min=min;
  range.step=scaled(type)||type==='rate'?'.01':'1';
  range.disabled=key==='cash'&&model.price===0;
  range.value=v;
  range.setAttribute('aria-valuetext',valOf(v,type)+(type==='money'?' al mes':''));
  range.style.setProperty('--progress',((v-min)/(Number(range.max)-min)*100)+'%');
  if(!editing)text.value=scaled(type)?asMoney(v):fmt(v);
  box.style.setProperty('--n',Math.max(type==='money'?5:type==='capital'?7:3.3,(scaled(type)?asMoney(v):fmt(v)).length*.91+.75)+'ch');
  unitLabel.textContent=type==='rate'?'%':scaled(type)?unit()+(type==='money'?'/mes':''):type==='month'?(v===1?'mes':'meses'):(v===1?'año':'años')
}
function update(k,v,editing=false){
  model[k]=v;sync(k,editing);
  if(k==='price'){
    if(editing)model.cash=Math.min(Number(refs.price.text.dataset.cashStart??model.cash),v);
    else model.cash=Math.min(model.cash,v);
    sync('cash')
  }
  refresh()
}
function monthlyPayment(price,down,rate,term){
  const loan=Math.max(0,price-down),interest=rate/1200,count=term*12;
  if(!interest)return loan/count;
  return loan*interest/-Math.expm1(-count*Math.log1p(interest))
}
function compare(m,calc){
  const mortgage=calc?cents(monthlyPayment(m.price,m.cash,m.interest,m.term)):m.instalment;
  const occupied=12-m.emptyMonths;
  const common=mortgage+m.maintenance;
  // La hipoteca se paga en ambos casos. Se opera en céntimos en los flujos que sí cambian.
  const rent=Math.round(m.received*100)*occupied;
  const further=(Math.round(m.paid*100)+Math.round(m.extra*100))*12;
  const delta=(rent-further)/100;
  const totalA=Math.round(common*100)*12;
  // Si el empate cae entre dos céntimos, mostramos el primer precio que da ventaja.
  const exact=occupied>0&&further%occupied===0;
  const threshold=occupied?Math.ceil(further/occupied)/100:null;
  return {mortgage,common,occupied,delta,totalA:totalA/100,totalB:(totalA-rent+further)/100,
    otherCosts:further/100,threshold,exact,rent:rent/100}
}
function setMode(){
  $('known').setAttribute('aria-pressed',!computed);
  $('estimate').setAttribute('aria-pressed',computed);
  $('direct').hidden=computed;$('mortgage').hidden=!computed;
  $('monthly').setAttribute('aria-pressed',!annual);$('annual').setAttribute('aria-pressed',annual)
}
function adjustType(){
  const x=$('gain');x.style.fontSize='';
  const available=x.parentElement.clientWidth-10;
  if(x.scrollWidth>available){
    const size=parseFloat(getComputedStyle(x).fontSize)*available/(x.scrollWidth+3);
    x.style.fontSize=Math.max(17,Math.floor(size))+'px'
  }
}
function compact(){
  const box=$('answer').getBoundingClientRect();
  const top=$('costs').getBoundingClientRect().top;
  const last=document.documentElement.scrollHeight-innerHeight-scrollY<42;
  $('mini').hidden=innerWidth>940||box.bottom>=80||top<Math.max(170,innerHeight-415)||last||$('dialog').open
}
function schedule(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;compact()})
}
function truth(m,r){
  const n=r.occupied,action=$('testBalance');
  const price='<strong>'+cash(r.threshold??0)+'</strong> al mes durante '+months(n);
  let desc;
  if(!n)desc=r.otherCosts?'Si tu casa está vacía todo el año, tú pagas el otro alquiler y los gastos extra sin recibir nada.':'Sin ingresos por alquiler ni gastos adicionales, las dos opciones empatan.';
  else if(!r.otherCosts)desc='Como no pagas otro alquiler ni gastos extra, empiezas a ahorrar en cuanto cobras por tu casa.';
  else if(r.exact)desc='Empatas si cobras '+price+'. Así cubres justo tu otro alquiler y los gastos extra.';
  else desc='Si cobras al menos '+price+', cubres tu otro alquiler y los gastos extra y empiezas a ahorrar.';
  $('breakText').innerHTML=desc;
  // Para diferencias muy pequeñas, la media mensual se redondearía a cero.
  const perYear=annual||cents((r.totalB<0?-r.totalB:Math.abs(r.delta))/12)===0;
  const period=perYear?' al año':' al mes'+(n>0&&n<12?' de media':'');
  const amount=v=>cash(v/(perYear?1:12));
  let outcome;
  if(r.totalB<0)outcome='<strong>Al alquilarla cubres todos estos gastos.</strong> Además, te quedan '+amount(-r.totalB)+period+'.';
  else if(!r.delta)outcome='<strong>Pones lo mismo de tu bolsillo en ambos casos.</strong>'+(n&&r.otherCosts?' Si cobras más, te conviene alquilarla.':'');
  else {
    const choice=r.delta>0?'Te conviene alquilarla y vivir en otra.':'Te conviene vivir en tu casa.';
    const explain=n&&r.otherCosts&&m.received&&r.exact;
    const why=explain?'Como cobras '+cash(m.received)+', ':'';
    outcome=why+'<strong>'+(explain?choice.toLowerCase():choice)+'</strong> Pones '+amount(Math.abs(r.delta))+' menos de tu bolsillo'+period+'.'
  }
  $('pocket').innerHTML=outcome;
  action.hidden=!m.received&&!m.emptyMonths;
  let next=m.emptyMonths===0?1:0;
  if(!next)action.textContent='Probar con inquilino todo el año';
  else action.textContent='Probar con 1 mes sin inquilino';
  action.onclick=()=>update('emptyMonths',next);
}
function flexibility(m,r){
  const keep=cents(r.rent/12-m.extra);
  if(keep<0)return '<p>Lo que cobras ni siquiera cubre los gastos extra de alquilar tu propiedad.</p>';
  const total=Math.round(r.otherCosts*100);
  const need=total===0?0:m.received?Math.ceil(total/Math.round(m.received*100)):13;
  let info=need>12?'Incluso si cobras los 12 meses, gastarías más al vivir en otra casa.':need===0?'':'Si mantienes los dos alquileres, necesitas cobrar al menos <strong>'+months(need)+'</strong> al año para no gastar más.';
  return '<p>Con los cobros previstos, el alquiler mensual que podrías pagar por la otra vivienda para empatar es de <strong>'+cash(keep)+'</strong>.</p>'+(info?'<p>'+info+'</p>':'')
}
function detail(m,r){
  const line=(k,v,klass='')=>'<div class="mathLine '+klass+'"><span>'+k+'</span><b>'+v+'</b></div>';
  $('mathContent').innerHTML=line('Hipoteca al mes',cash(r.mortgage))+line('Mantenimiento al mes',cash(m.maintenance))+
    line('Vivir en tu casa durante un año',cash(r.totalA),'total')+
    line('Alquiler que pagas en 12 meses','+ '+cash(m.paid*12))+
    line('Gastos extra en 12 meses','+ '+cash(m.extra*12))+
    line('Alquiler que cobras en '+months(r.occupied),'− '+cash(r.rent))+
    (r.totalB<0?line('Te queda tras cubrir los pagos del año',cash(-r.totalB),'total'):
      line('Alquilarla y vivir en otra, al año',cash(r.totalB),'total'))+
    (m.emptyMonths>0?'<p>En un mes sin inquilino, necesitas <strong>'+cash(cents(r.common+m.paid+m.extra))+'</strong> para cubrir la hipoteca, los gastos y el alquiler de la otra casa.</p>':'')+
    flexibility(m,r)+'<p>La hipoteca y el mantenimiento ya están incluidos en ambas opciones. Los gastos continúan todo el año.</p>'+
    (m.horizon>1?'<p>La diferencia de '+cash(Math.abs(r.delta))+' al año se multiplica por '+years(m.horizon)+'. Aunque termines de pagar la hipoteca, esa diferencia es la misma si los alquileres y los demás gastos no cambian.</p>':'')+
    '<p>Son desembolsos estimados. Se excluyen otros impuestos, entrada, gastos de compra, cambios de valor y gastos que no hayas incluido.</p>'
}
function refresh(){
  const m=model,r=compare(m,computed);
  const win=r.delta>0,loss=r.delta<0,tie=!r.delta;
  const mode=win?'let':loss?'owner':'tie';
  const unitTime=m.horizon===1?'al año':'en '+years(m.horizon);
  const surplus=r.totalB<0;
  const headline=surplus?'Ventaja al alquilarla':win?'Ahorras al alquilarla':loss?'Ahorras al vivir en ella':'Las dos opciones empatan';
  const money=cash(Math.abs(r.delta)*m.horizon);
  document.body.dataset.mode=mode;
  $('winner').textContent=headline;
  $('gain').textContent=money;
  $('gainUnit').textContent=(tie?'de diferencia ':'')+unitTime;
  $('average').textContent=tie?'Gastas lo mismo.':Math.abs(r.delta)<.06?'Menos de un céntimo al mes':cash(Math.abs(r.delta)/12)+(surplus?' a tu favor':' menos')+' al mes'+(m.emptyMonths>0&&m.emptyMonths<12?' de media':'');
  $('base').textContent=cash(r.common)+'/mes';
  $('period').textContent=years(m.horizon);
  $('payment').textContent=cash(r.mortgage);
  $('aCost').textContent=cash(r.totalA/(annual?1:12));
  $('bCost').textContent=cash(Math.max(0,r.totalB)/(annual?1:12));
  let scale=Math.max(r.totalA,r.totalB);
  const pct=v=>(scale?Math.max(0,100*v/scale):0)+'%';
  $('barA').style.width=pct(r.totalA);$('barB').style.width=pct(r.totalB);
  const note=$('costNote');
  note.hidden=annual||!m.emptyMonths||m.emptyMonths===12;
  note.textContent='Media mensual del año, incluidos los meses sin inquilino.';
  truth(m,r);detail(m,r);adjustType();
  $('miniLabel').textContent=tie?'Sin diferencia':headline;
  $('miniNumber').textContent=money+' '+unitTime;
  $('mini').setAttribute('aria-label',headline+'. '+money+' '+unitTime+'. Ver los dos costes');
  schedule();
  clearTimeout(liveTimer);
  liveTimer=setTimeout(()=>{$('announcer').textContent=headline+'. '+money+' '+unitTime+'. Vivir en tu casa, '+$('aCost').textContent+'. Alquilarla y vivir en otra, '+$('bCost').textContent+(annual?' al año. ':' al mes. ')+$('breakText').textContent+' '+$('pocket').textContent},320)
}
function restore(){
  for(const key of Object.keys(refs)){
    const row=refs[key];row.range.removeAttribute('max');row.msg.hidden=true;row.box.classList.remove('invalid');row.text.removeAttribute('aria-invalid');sync(key)
  }
  $('currency').value=code;$('abbr').textContent=code;
  setMode();refresh()
}
for(const f of fields)row(f);
addHint(document.querySelector('.subtotal .label'),'payment','Cuota mensual estimada');
addHint(document.querySelector('#threshold h3'),'balance','Punto de equilibrio');
refs.price.text.addEventListener('focus',()=>refs.price.text.dataset.cashStart=model.cash);
$('resetBtn').onclick=()=>{
  annual=false;computed=false;model=initial();
  for(let id of ['timeDetails','homeDetails','math'])$(id).open=false;
  restore()
};
$('currency').onchange=e=>{
  scenarios.set(code,{model,computed});
  code=e.target.value;
  const prev=scenarios.get(code);
  model=prev?.model||initial();computed=prev?.computed||false;
  restore()
};
$('monthly').onclick=()=>{annual=false;setMode();refresh()};
$('annual').onclick=()=>{annual=true;setMode();refresh()};
$('estimate').onclick=()=>{computed=true;setMode();refresh()};
$('known').onclick=()=>{computed=false;setMode();refresh()};
$('mini').onclick=()=>$('costs').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
$('helpBtn').onclick=()=>showHelp('Cómo funciona',
  '<p><strong>La misma casa, dos opciones.</strong> Vives en tu propiedad o se la alquilas a otra persona y pagas un alquiler para vivir en otro lugar.</p>'+
  '<p><strong>Mueve las barras o toca las cifras.</strong> Prueba con un mes sin inquilino. Solo cobras 11 meses, pero sigues pagando el tuyo los 12.</p>'+
  '<p><strong>¿Qué hace que ahorres?</strong> Si lo que cobras al año supera tu propio alquiler y los gastos adicionales, pones menos dinero al alquilarla. Si es igual, estás en el punto de equilibrio.</p>'+
  '<p><strong>Hipoteca y mantenimiento.</strong> Puedes escribir tu cuota o estimarla con el precio, la entrada, los años y el interés fijo. La estimación usa cuotas mensuales constantes sin comisiones.</p>'+
  '<p><strong>Un ejemplo por moneda.</strong> Al cambiar de moneda se abre otro ejemplo, sin convertir divisas. Si vuelves a la anterior, recuperarás tus cifras mientras siga abierta la página.</p>'+
  '<p>Esta herramienta compara pagos aproximados. Usa el alquiler neto. La calculadora no calcula impuestos. Los ejemplos son ficticios. El cálculo se realiza en tu dispositivo y se borra al recargar la página.</p>');
$('exit').onclick=$('ok').onclick=()=>$('dialog').close();
$('dialog').addEventListener('click',e=>{if(e.target===$('dialog')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close()}});
$('dialog').addEventListener('close',schedule);
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('resize',()=>{adjustType();schedule()});
for(const el of document.querySelectorAll('details'))el.addEventListener('toggle',schedule);
model=initial();
const vacio=new URLSearchParams(location.search).get('meses');
if(vacio!==null&&/^(?:[0-9]|1[012])$/.test(vacio))model.emptyMonths=Number(vacio);
restore();
document.fonts.ready.then(adjustType);
})();
