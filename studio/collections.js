// Artwork stays independent of the data and controls.
function collectionArt(i){
 const art=[
 '<circle cx="61" cy="55" r="43" fill="#ffcd52"/><path d="M61 16 72 42 101 45 79 65 85 94 61 79 36 94 42 65 20 45 50 42Z" fill="#ed8616"/><path d="M61 16 61 60 20 45 50 42Z" fill="#fff7ca"/>',
 '<path fill="#1b7763" d="M60 5 102 20V51Q102 85 60 106 18 85 18 51V20Z"/><path d="M60 5V106Q102 85 102 51V20Z" fill="#3a9a7a"/><path d="M38 54 54 70 83 38" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="10" fill="none"/>',
 '<g transform="rotate(13 60 56)"><rect x="22" y="10" width="78" height="94" rx="9" fill="#ed7370"/><rect x="15" y="7" width="78" height="90" rx="8" fill="#fffaf4"/><path stroke="#ef4649" stroke-width="8" stroke-linecap="round" d="M40 27 68 55 M68 27 40 55"/><path d="M34 72H75 M34 82H62" stroke="#f6adaa" stroke-width="5"/></g>',
 '<circle cx="85" cy="52" r="27" fill="#fff7d8"/><path d="M0 99 42 43 61 69 78 51 120 99Z" fill="#8571cc"/><path d="M42 43 61 69 78 51 80 99H42" fill="#584295"/><path d="M42 44V7" stroke="#30275d" stroke-width="4"/><path d="M44 7 77 17 44 27Z" fill="#fa5041"/>'
 ]
 return `<svg class="collectionArt" viewBox="0 0 120 112" aria-hidden="true">${art[i]}</svg>`
}
function planCover(n){
 return `<summary><span>执行计划</span><b>${n} 题 × ${active().length} 个组合 × ${k} 轮</b><span class="runTotal">全量 ${n*active().length*k} 次</span></summary>`
}
function reportDial(n,total){
 return `<div class="reportDial" style="--amount:${total?100*n/total:0}%"><div><b>${n} / ${total}</b>通过轮次</div></div>`
}

const studioRoutes=['design','library','run','report','changes','compare','history','assets','security','coverage','rules','data','settings','flow','agents','review','home']
function initPages(){
 if(typeof location==='undefined')return
 const current=()=>studioRoutes.indexOf(location.hash.slice(1))
 if(current()>=0)tab=current()
 window.addEventListener('hashchange',()=>{
  if(modal.open)modal.close()
  tab=current()<0?16:current()
  render();scrollTo(0,0)
 })
}
function routePage(i){
 if(typeof location==='undefined'||!studioRoutes[i])return
 try{history.replaceState(null,'','#'+studioRoutes[i])}catch{}
}
