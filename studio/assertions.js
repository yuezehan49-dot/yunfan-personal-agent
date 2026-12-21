function wordLimits(v,t){
 const b=v===''?{max:t}:JSON.parse(v)
 const range=typeof b==='number'?{min:b,max:b}:b
 if(!range||!['min','max'].some(k=>range[k]!=null)||['min','max'].some(k=>k in range&&(!Number.isInteger(range[k])||range[k]<0))||range.min>range.max)throw Error('词数应为非负整数或有效的 min / max 区间')
 return range
}
function distanceTo(a,b){
 if(a.length*b.length>4000000)throw Error('文本过长，无法在页面计算距离')
 const row=Array.from({length:b.length+1},(_,i)=>i)
 for(let i=1;i<=a.length;i++){
 let last=row[0];row[0]=i
 for(let j=1;j<=b.length;j++){
 const old=row[j];row[j]=Math.min(old+1,row[j-1]+1,last+Number(a[i-1]!==b[j-1]));last=old
 }}
 return row[b.length]
}
function maxOptions(v){
 const o=JSON.parse(v||'{}')
 if(!o||Array.isArray(o)||typeof o!=='object'||!['sum','average',undefined].includes(o.method)||o.threshold!=null&&!Number.isFinite(o.threshold)||o.weights!=null&&(typeof o.weights!=='object'||Array.isArray(o.weights)||!Object.values(o.weights).every(Number.isFinite)))throw Error('检查最高分聚合方式、权重与最低分')
 return o
}
function checkRule(a,inside=false){
 if(!a.metric?.trim()||!Number.isFinite(a.weight)||a.weight<0||!Number.isFinite(a.threshold)||a.threshold<0||a.demoScore!=null&&(!Number.isFinite(a.demoScore)||a.demoScore<0||a.demoScore>1))throw Error('检查指标名称、权重与阈值')
 if(!a.weight&&a.hard)throw Error('仅记录指标与必过不能同时选择')
 if(a.neg&&['assert-set','max-score','select-best','human'].includes(a.type))throw Error('此类型不支持反向')
 if(a.type==='word-count')wordLimits(a.value,a.threshold)
 if(a.type==='max-score'){if(inside)throw Error('跨列最高分需单独添加');maxOptions(a.value)}
 if(a.type==='regex')new RegExp(a.value,'u')
 if(['contains-json','is-json'].includes(a.type)&&a.value)new Lib.Ajv({strict:false}).compile(JSON.parse(a.value))
 if(/^(i?contains(-all|-any)?|regex|starts-with|finish-reason)$/.test(a.type)&&!a.value.trim())throw Error(a.metric+' 的预期值不能为空')
 if(a.type==='assert-set'){
 if(!a.assert?.length||a.threshold>1)throw Error('请添加子断言，并将组阈值设在 0–1')
 a.assert.forEach(x=>checkRule(x,true))
 }
 return a
}
const ruleHints={'word-count':'按空白分词。填 3 表示恰好三词，或填 {"min":2,"max":5}。','levenshtein':'填入目标文本，阈值为最大编辑距离。','finish-reason':'如 stop 或 length，忽略大小写。','max-score':'对同题同轮的列做比较，平分时选第一列。至少两列并保留一项基础断言。','assert-set':'组内按权重计算，权重为 0 时只记录指标。可从现有规则导入副本。','select-best':'需模型裁判，当前仅模拟分数，不执行跨列择优。'}
function groupEditor(){
 return `<div id="childrenPanel"></div><div class="row"><button onclick="addChild()">＋ 子断言</button><select id="borrow"><option value="">复制现有规则…</option>${s.rules.map((r,i)=>r.type==='max-score'?'':`<option value="${i}">${h(r.metric)}</option>`).join('')}</select><button onclick="if(val('borrow'))addChild(+val('borrow'))">复制到组内</button></div>`
}
function childRules(){const list=JSON.parse(val('expect'));if(!Array.isArray(list))throw Error('需要 JSON 数组');return list.map(normalize)}
function drawChildren(list){
 try{
 list=list||childRules()
 $('expect').value=JSON.stringify(list,null,2)
 $('childrenPanel').innerHTML=list.map((a,i)=>`<article class="subrule"><div class="row"><b>${i+1}</b><select aria-label="子断言类型" onchange="replaceChild(${i},newRule(this.value))">${types.filter(x=>x!=='max-score'&&(x!=='assert-set'||x===a.type)).map(x=>`<option value="${x}" ${a.type===x?'selected':''}>${h(labelOf(x))}</option>`).join('')}</select><button class="right" onclick="replaceChild(${i},null)">移除</button></div>
 <div class="row">${[['metric','指标','text'],['weight','权重','number'],['threshold','阈值','number']].map(([key,title,type])=>`<label>${title}<br><input type="${type}" step="any" value="${h(a[key])}" oninput="childField(${i},'${key}',${type==='number'?'+':''}this.value)"></label>`).join('')}
 <label><input type="checkbox" ${a.hard?'checked':''} onchange="childField(${i},'hard',this.checked)"> 必过</label>
 <label><input type="checkbox" ${a.neg?'checked':''} onchange="childField(${i},'neg',this.checked)"> 反向</label></div>
 ${a.type==='assert-set'?'<small>嵌套组请展开 JSON 编辑</small>':`<textarea rows="2" placeholder="预期值或判据" oninput="childField(${i},'value',this.value)">${h(a.value)}</textarea>`}</article>`).join('')
 }catch(e){$('childrenPanel').textContent='请先修正 JSON · '+e.message}
}
function childField(i,key,v){const a=JSON.parse(val('expect'));a[i][key]=v;$('expect').value=JSON.stringify(a,null,2)}
function replaceChild(i,r){const a=childRules();a.splice(i,1,...(r?[r]:[]));drawChildren(a)}
function addChild(i){const a=childRules(),r=i==null?newRule():clone(s.rules[i]);r.scope='';r.on=true;drawChildren([...a,r])}
function highest(rows,a){
 const opt=maxOptions(a.value)
 const scores=rows.map(r=>{
 if(!r||r.error||r.pending||!r.parts.length)return null
 let total=0,sum=0
 for(const p of r.parts){if(['max-score','select-best'].includes(p.type))continue
 const w=opt.weights?.[p.type]??1;sum+=p.score*w;total+=w}
 return opt.method==='sum'?sum:total>0?sum/total:0
 })
 const best=Math.max(...scores.filter(x=>x!=null)),winner=scores.indexOf(best)
 return scores.map((n,i)=>({metric:a.metric,type:a.type,weight:a.weight,hard:a.hard,score:Number(i===winner&&best>=(opt.threshold??-Infinity)),pass:i===winner&&best>=(opt.threshold??-Infinity),msg:n==null?'无可比输出':'跨列得分 '+n.toFixed(3)+' · 最高 '+best.toFixed(3)+(best<opt.threshold?' · 未达到最低分':' · 第 '+(winner+1)+' 列胜出')}))
}
function rankRound(runs,index){
 const rows=runs.map(j=>j.rows[index])
 const a=runs[0].rules.find(r=>r.on&&r.type==='max-score'&&(!r.scope||r.scope===rows[0].id))
 if(!a)return
 const results=highest(rows,a)
 rows.forEach((r,i)=>{
 if(r.error||r.pending)return
 r.parts.push(results[i])
 Object.assign(r,aggregate(r.parts,runs[i].threshold))
 r.msg=(r.ok?'通过':'未过')+' · '+results[i].msg
 runs[i].log.push(r.id+' #'+r.round+' · '+r.msg)
 })
}
