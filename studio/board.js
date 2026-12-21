let boardFilter='全部',found=[]
const heartIcon=(on)=>`<svg width="19" height="19" viewBox="0 0 24 24" fill="${on?'currentColor':'none'}" stroke="currentColor" stroke-width="2"><path d="M12 21 4 13C-3 5 7 0 12 6 17 0 27 5 20 13Z"/></svg>`
const navigation=[['工作台',16],['评测设计',0],['全流程图',13],['评测集库',1],['执行评测',2],['结果对比',5],['报告中心',3]]
const symbols=['M3 10 12 3 21 10V21H15V14H9V21H3Z','M4 3H14 M3 3V21H21V12 M9 16L10 12 19 3 22 6 13 15Z','M9 2H15V8H9Z M2 16H8V22H2Z M16 16H22V22H16Z M12 8V12H5V16 M12 12H19V16','M12 2 2 7 12 12 22 7Z M2 12 12 17 22 12 M2 17 12 22 22 17','M5 3 21 12 5 21Z','M3 4H21V20H3Z M12 4V20 M3 9H21','M3 3V21H22 M8 16V10 M13 16V4 M18 16V8','M3 5H21 M3 12H21 M3 19H21']
function rail(){
 $('nav').innerHTML=[...navigation,['全部功能',-1]].map(([title,i],n)=>`<button class="${tab===i?'on':''}" title="${title}" onclick="${i===-1?'menuBox()':'go('+i+')'}"><svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.9"><path d="${symbols[n]}"/></svg><span>${title}</span></button>`).join('')
 $('crumb').textContent=names[tab];pagePin()
}
function menuBox(){
 openBox('全部功能',`<div class="menuGrid">${[['设计与用例',[13,0,1,10,11]],['运行与分析',[2,5,6,3,15,4]],['配置与管理',[14,7,8,12,9]]].map(([title,keys])=>`<div><b>${title}</b>${keys.map(i=>`<button onclick="modal.close();go(${i})">${names[i]}</button>`).join('')}</div>`).join('')}</div><div class="line"></div><small>云帆 V9　·　Promptfoo 0.128.0　·　本地原型</small><button class="link right" onclick="resetDemo()">重置本地数据</button>`)
}
function createBox(){
 openBox('创建',[[0,'评测设计','从 PRD 逐步确认业务流程和用例'],[2,'评测任务','选择模型与提示词，先试跑再全量执行'],[10,'断言','新增规则、LLM 裁判或组合断言'],[14,'Agent','配置接口映射或导入离线结果']].map(([i,t,d])=>`<button class="newItem" onclick="modal.close();go(${i});${i===0?'newPrd()':i===10?'ruleBox(-1)':i===14?'connectBox()':''}"><b>＋　${t}</b><small>${d}</small></button>`).join(''))
}
function globalFind(q){
 const list=names.map((name,i)=>({name,cat:'功能',open:()=>go(i)}))
 s.versions.forEach((v,i)=>v.cases.forEach(c=>list.push({name:c.id+' · '+c.name,detail:c.q+' '+c.rule,cat:v.name,open:()=>{version=i;query=c.id;filter=-1;go(1);editCase(c.id)}})))
 s.runs.forEach(j=>list.push({name:j.name,cat:'报告',open:()=>{reportId=j.id;go(3)}}))
 s.models.forEach(m=>list.push({name:m.name,cat:'Agent',open:()=>go(14)}))
 found=list.filter(x=>(x.name+' '+(x.detail||'')).toLowerCase().includes(q.trim().toLowerCase())).slice(0,14)
 $('findings').hidden=false
 $('findings').innerHTML=found.map((x,i)=>`<button onclick="openMatch(${i})">${h(x.name)}<small>${h(x.cat)}</small></button>`).join('')||'<p>没有找到结果</p>'
}
function openMatch(i){$('findings').hidden=true;$('omnibox').value='';found[i]?.open()}
function boardInit(){
 s.pins??=[]
 document.addEventListener('click',e=>{if(!e.target.closest('.omni'))$('findings').hidden=true})
 document.addEventListener('keydown',e=>{if(e.key==='Escape')$('findings').hidden=true;if(e.key==='/'&&!modal.open&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)){e.preventDefault();$('omnibox').focus()}})
}
function fav(i){s.pins=s.pins.includes(i)?s.pins.filter(v=>v!==i):[...s.pins,i];save();if(tab===16)render();else pagePin();toast(s.pins.includes(i)?'已收藏到本机':'已取消收藏')}
function svg(height,body){return `<svg viewBox="0 0 320 ${height}" width="100%" aria-hidden="true">${body}</svg>`}
function sail(){return svg(285,`<rect width="320" height="285" fill="#fedab7"/><circle cx="224" cy="84" r="54" fill="#ff754f"/><path d="M0 154Q45 76 78 121T158 135Q199 105 234 130T320 90V221H0" fill="#d68d6d"/><path d="M0 192Q52 115 119 176T225 158T320 154V222H0" fill="#965358"/><path fill="#263f50" d="M0 176Q70 157 171 176T320 162V285H0"/><path fill="#ec342b" d="M69 190 151 30 153 190Z"/><path d="M161 65 216 186 161 186Z" fill="#fffbea"/><path fill="#fff2d4" d="M50 198H235L211 213H80Z"/><path d="M0 227Q80 206 156 225T320 211V285H0" fill="#487a83"/><path d="M0 261Q54 229 151 254T320 236V285H0" fill="#142f40"/><g stroke="#ffc9a5" stroke-width="3" stroke-linecap="round"><path d="M108 221H185 M133 230H201 M110 238H146 M165 246H185 M215 197H270 M21 187H47"/></g><path d="M32 57q8-5 16 4 5-11 15-9 M60 79q7-3 12 4 3-8 11-7" stroke="#573841" stroke-width="2.5" fill="none"/>`)}
function tinyFlow(){
 return svg(242,`<rect width="320" height="242" fill="#d8e7fd"/><g stroke="#4567af" fill="none" stroke-width="2.5"><path d="M112 38V201 M158 111H260V40H165 M158 202H259"/><path d="M174 34l-9 6 9 6 M106 157l6 8 6-8 M210 196l9 6-9 6"/></g><rect x="58" y="20" width="108" height="37" rx="18" fill="#213d80"/><path d="M112 70 173 111 112 152 51 111Z" fill="#fff" stroke="#527bcb" stroke-width="2"/><rect x="214" y="91" width="88" height="40" rx="11" fill="#4467c6"/><rect x="56" y="182" width="112" height="40" rx="11" fill="#fff"/><circle cx="257" cy="202" r="22" fill="#1d467a"/><path d="m247 201 7 7 13-14" stroke="white" fill="none" stroke-width="3"/><g text-anchor="middle" font-weight="600" font-size="14"><text x="112" y="44" fill="white">收到申请</text><text x="112" y="116" fill="#233d76">信息齐全？</text><text x="258" y="116" fill="white">追问补齐</text><text x="112" y="207" fill="#233d76">继续核验</text></g>`)
}
function pie(){
 const j=getRun(900),a=j.rows.filter(x=>x.ok).length,b=j.rows.filter(x=>x.pending).length
 return svg(304,`<rect width="320" height="304" fill="#1d2423"/><g transform="rotate(-90 160 141)" fill="none" stroke-width="28">${[["#fa947c",100],["#edd4a5",100*(a+b)/j.total],["#b9e8a7",100*a/j.total]].map(([color,n])=>`<circle cx="160" cy="141" r="95" pathLength="100" stroke="${color}" stroke-dasharray="${n} 100"/>`).join('')}</g><text x="160" y="145" text-anchor="middle" fill="white" font-size="38" font-weight="650">${ratio(j.rows)}</text><text x="160" y="168" text-anchor="middle" fill="#d1d7d4" font-size="13">严格通过率</text>${['通过 '+a,'待核 '+b,'未过 '+(j.total-a-b)].map((t,i)=>`<circle cx="${39+i*92}" cy="277" r="5" fill="${['#b9e8a7','#edd4a5','#fa947c'][i]}"/><text x="${50+i*92}" y="282" fill="#fff" font-size="13">${t}</text>`).join('')}`)
}
function visualCells(){
 const js=cols().slice(0,6),w=250/js.length
 return svg(224,`<rect width="320" height="224" fill="#e5f0df"/>${js.map((j,i)=>j.rows.slice(0,6).map((r,n)=>`<rect x="${36+i*w}" y="${24+n*30}" width="${w-6}" height="23" rx="6" fill="${r.pending||r.error?'#e7b356':r.ok?'#267464':'#df6d4f'}"/><text x="${33+i*w+w/2}" y="${41+n*30}" text-anchor="middle" fill="#fff" font-size="15">${r.pending||r.error?'?':r.ok?'✓':'×'}</text>`).join('')).join('')}`)
}
function reviewCover(){return svg(244,`<rect width="320" height="244" fill="#ffe0df"/><g transform="rotate(-8 150 100)"><rect x="33" y="37" width="240" height="102" rx="18" fill="white"/><circle cx="61" cy="64" r="10" fill="#ed263f"/><text x="82" y="70" font-weight="600" fill="#542330">C03 · 授权确认</text><text x="51" y="109" font-size="18" fill="#242424">“ 已提交，等待授权。”</text></g><g transform="rotate(5 196 172)"><rect x="80" y="139" width="212" height="65" rx="19" fill="#ba1834"/><text x="186" y="178" text-anchor="middle" font-size="17" fill="white" font-weight="600">真的提交了吗？</text></g>`)}
function miniCards(n){
 return svg(245,`<rect width="320" height="245" fill="${n?'#faeabf':'#eae3fa'}"/>${[-12,10,0].map((angle,i)=>`<g transform="rotate(${angle} 160 120) translate(${(i-1)*17} ${i*7})"><rect x="72" y="25" width="175" height="172" rx="15" fill="${[n?'#eaad45':'#7354b9',n?'#bf622b':'#b99ceb','white'][i]}"/></g>`).join('')}<text x="108" y="79" font-weight="700" font-size="17">${n?'评测断言':'Case Library'}</text>${[0,1,2].map(i=>`<circle cx="111" cy="${107+i*33}" r="8" fill="${n?'#e39b2c':'#8654c2'}"/><path d="M107 ${107+i*33}l3 3 6-7" stroke="white" stroke-width="2" fill="none"/><rect x="130" y="${103+i*33}" width="${[88,68,93][i]}" height="8" rx="4" fill="#dedde2"/>`).join('')}`)
}
function robot(){return svg(210,`<rect width="320" height="210" fill="#c8e8ee"/><path d="M160 64V33" stroke="#1c3a51" stroke-width="6"/><circle cx="160" cy="29" r="10" fill="#fa5653"/><rect x="46" y="86" width="228" height="51" rx="22" fill="#376778"/><rect x="62" y="53" width="196" height="122" rx="40" fill="white"/><rect x="80" y="71" width="160" height="85" rx="30" fill="#193d50"/><g fill="#84eff0"><rect x="112" y="94" width="17" height="27" rx="9"/><rect x="191" y="94" width="17" height="27" rx="9"/></g><path d="M143 128Q160 146 177 128" stroke="#84eff0" fill="none" stroke-width="5" stroke-linecap="round"/>`)}
function board(){
 const j=getRun(900)
 const cards=[
 [13,s.title,'流程设计','查看完整业务流程与节点覆盖',tinyFlow()],
 [900,'办公专项 · 历史复核','结果复盘',j.cases.length+' 题　·　'+j.total+' 轮合成示例',pie()],
 [2,'发起组合评测','执行评测',active().length+' 个组合　·　'+batch().length+' 道已选用例',sail()],
 [15,'授权前的提交表述','结果复盘','C03　·　逐轮核对裁判证据',reviewCover()],
 [1,'评测集库','流程设计',latest().name+'　·　'+latest().cases.length+' 道用例',miniCards(false)],
 [5,'逐题结果对比','结果复盘',cols().length+' 个方案　·　首 6 轮预览',visualCells()],
 [14,'Agent 接入中心','执行评测',s.models.length+' 个对象　·　配置与离线导入',robot()],
 [10,'断言与判分标准','流程设计',s.rules.filter(x=>x.on).length+' 项已启用　·　支持试判',miniCards(true)],...otherBoards()]
 const items=cards.filter(([id,t,cat])=>boardFilter==='全部'||boardFilter===cat||boardFilter==='已收藏'&&s.pins.includes(id))
 return `<div class="homeHeading"><div><small>${h(s.workspace)}　/　本地原型</small><h1>评测工作台</h1></div><button class="primary" onclick="createBox()">＋ 创建</button></div>
 <div class="pinTabs">${['全部','流程设计','执行评测','结果复盘','配置管理','已收藏'].map(k=>`<button class="${boardFilter===k?'chosen':''}" onclick="boardFilter='${k}';render()">${k}${k==='已收藏'?' '+s.pins.length:''}</button>`).join('')}</div>
 <div class="pinGrid">${items.map(([id,title,cat,caption,svg])=>`<div class="pinCard"><button class="pinCover" onclick="enterBoard(${id})" aria-label="${h(title)}">${svg}</button><div class="pinInfo"><button onclick="enterBoard(${id})"><b>${h(title)}</b><small>${h(caption)}</small></button><button class="heart ${s.pins.includes(id)?'liked':''}" aria-label="${s.pins.includes(id)?'取消收藏':'收藏'}${h(title)}" onclick="fav(${id})">${heartIcon(s.pins.includes(id))}</button></div></div>`).join('')}</div>${items.length?'':'<section>点击图板下方的心形按钮，把常用页面收藏到这里。</section>'}`
}
function enterBoard(i){
 if(i===900){reportId=i;go(3);return}
 if(i===1){version=s.versions.length-1;filter=-1;query=''}
 go(i)
}
