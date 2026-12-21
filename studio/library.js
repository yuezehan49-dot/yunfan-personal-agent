let filter=-1,query='',editing
function setBoxes(a,action){
 return `<div class="row">${sets.map((t,i)=>`<label><input type="checkbox" ${a.includes(t)?'checked':''} onchange="${action.replace('INDEX',i)}"> ${t}</label>`).join('')}</div>`
}
function library(){
 const v=s.versions[version]
 return `<div class="row"><h1>评测集库</h1><select onchange="version=+this.value;render()">${options(s.versions.map(x=>x.name),version)}</select><button onclick="go(4)">版本记录</button><button class="primary right" onclick="chooseVersion(${version});go(2)">用此版本评测 →</button></div>
 <p>${h(v.note)}　·　${v.cases.length} 道独立用例　·　同题可属于多个集</p>
 <div class="stats collections">${sets.map((t,i)=>`<button aria-pressed="${filter===i}" class="panel ${filter===i?'selected':''}" onclick="filter=filter===${i}?-1:${i};render()">${collectionArt(i)}<strong>${t}</strong><b>${v.cases.filter(x=>x.sets.includes(t)).length}</b>${['核心回归','放行门槛','历史缺陷','边界探索'][i]}</button>`).join('')}</div>
 <section><div class="row"><button onclick="filter=-1;render()" class="${filter===-1?'selected':''}">全部用例</button><button class="${filter===4?'selected':''}" onclick="filter=4;query='';render()">待确认归属 · ${v.cases.filter(x=>!x.sets.length).length}</button><input class="right" placeholder="搜索题号、场景或判据" value="${h(query)}" oninput="query=this.value;$('table').innerHTML=caseTable()"></div>
 <div id="table" class="scroll">${caseTable()}</div>
 <small>历史复核与模拟题面分开保存。原型中的归属一律由你确认，修改后生成新版本。</small></section>`
}
function caseTable(){
 const a=s.versions[version].cases.filter(x=>(filter===-1|| (filter===4?!x.sets.length:x.sets.includes(sets[filter])))&&JSON.stringify(x).toLowerCase().includes(query.toLowerCase()))
 return `<table><tr><th>用例</th><th>场景与评测标准</th><th>所属评测集</th><th>来源</th><th>操作</th></tr>${a.map(x=>`<tr><td>${x.id}</td><td><b>${h(x.name)}</b><br>${h(x.rule)}</td><td>${badges(x.sets)}</td><td>${h(x.source)}</td><td><button class="link" onclick="editCase('${x.id}')">${version===s.versions.length-1?'维护':'查看'}</button></td></tr>`).join('')}</table>${a.length?'':'<p>此范围内暂无用例，可在「待确认归属」中选择用例。</p>'}`
}
function editCase(id,from='',old=''){
 const v=from?latest():s.versions[version],x=v.cases.find(c=>c.id===id)||s.versions[0].cases.find(c=>c.id===id),readonly=v!==latest()
 editing={...clone(x),from,original:clone(x),checks:clone(x.checks||splitRules(x.rule))}
 openBox(id+' · '+x.name,`<p>${h(x.q)}</p><div class="flow">${flow(x.flow)}</div>
 ${from?`<div class="note">来源　${h(from)}<br>当时标准　${h(old)}<br>修改仅影响新版本，原报告和原始分数保留。</div>`:''}
 <label>${v.cases.includes(x)?v.name+" 当前标准":"历史专项 · 首次引入当前库"}</label><pre>${h(x.rule)}</pre>
 ${readonly?badges(x.sets):`<div id="checkForm">${caseChecks(editing,'editing')}</div><label>所属评测集 · 请确认</label>${setBoxes(x.sets,'editing.sets=this.checked?[...editing.sets,sets[INDEX]]:editing.sets.filter(t=>t!==this.parentElement.textContent.trim())')}
 <label>变更原因</label><input id="reason" class="wide" placeholder="例如：修复重复追问的漏判"><button class="primary gap" onclick="approveChange()">预览并同步至新版本 v1.${s.versions.length-1}</button>`}`)
}
function changes(){return `<h1>变更记录</h1>${queueView()}<p>每次发布均保留旧版本。可从对应版本重新发起评测。</p>${[...s.versions].reverse().map((v,i)=>`<section><div class="row"><h2>${v.name}</h2><small>${h(s.events.find(e=>e.name===v.name)?.time||'初始样例')}</small><button class="right" onclick="version=${s.versions.length-i-1};filter=-1;query='';go(1)">检查版本 →</button></div><pre>${h(v.note)}</pre></section>`).join('')}`}
