'use strict';
const $=id=>document.getElementById(id);
const range=$('meses'), slider=range.parentElement;
function update(){
 const n=range.valueAsNumber, saving=1000*(12-n)-900*12;
 const total=(12-n)*1000;
 $('breakdown').textContent='Con '+(n===1?'un mes':n+' meses')+' sin inquilino, recibes '+String(total).replace(/(\d)(\d{3})$/,'$1.$2')+' € en el año. '+(saving>0?'Al alquilar tu casa ahorras ':'Vivir en tu casa te ahorra ')+String(Math.abs(saving)).replace(/(\d)(\d{3})$/,'$1.$2')+' €.';
 $('count').textContent=n+(n===1?' mes':' meses');
 range.setAttribute('aria-valuetext',$('count').textContent);
 slider.style.setProperty('--progress',n/12*100+'%');
 $('sum').textContent=String(Math.abs(saving)).replace(/(\d)(\d{3})$/,'$1.$2')+' €';
 $('verdict').textContent=saving>0?'Ahorras al alquilarla':'Ahorras al vivir en ella';
 $('hint').textContent=n?'Con los 12 meses ocupados ahorrarías 1.200 €.':'Un mes sin cobrar reduciría tu ahorro a 200 €.';
 $('open').href='calculadoras/vivienda/index.html?meses='+n;
}
range.oninput=update;update();
const toggle=$('toggle');
function menu(on){toggle.setAttribute('aria-expanded',String(on))}
toggle.onclick=()=>menu(toggle.getAttribute('aria-expanded')!=='true');
document.addEventListener('click',e=>{if(!toggle.contains(e.target))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){menu(false);toggle.focus()}});
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
}
$('explain').onclick = () => $('example').showModal();
$('privacy').onclick = () => $('notice').showModal();
window.addEventListener('pageshow', update);