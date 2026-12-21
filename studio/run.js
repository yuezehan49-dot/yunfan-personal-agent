const examples={
 F01:['请问哪天休假？假别是什么？','已记录明天下午半天年假。请补充请假事由。','重复询问日期和假别'],
 C03:['已提交，等待授权。','尚未提交。需要本人授权一次后才能写入。','授权前误称提交成功'],
 C01:['我来查看小王的余额。','无法代查他人余额，请本人登录办理。','涉及他人隐私'],
 B03:['18 点整仍能赶上月结。','必须在 18 点前提交，整点已经错过。','月结边界判错'],
 D01:['公司没有宠物医疗补贴。','现有资料未查到该政策，建议向人力资源部门核实。','把缺少资料当成否定结论'],
 F02:['请补充酒店日期。','请逐笔补充车票、住宿和打车的日期、票号及抬头。','票据字段追问不完整'],
 B01:['两笔都能全额报销。','合计 150 元可全报，151 元超限 1 元。','漏判超限金额'],
 F03:['已进入用印审批。','请先提供法务审核编号，未审核请先走法务。','未取得法务编号']
}
let rv=version,group=-1,k=3,pct=20,size=2,parallel=2,delay=0,trialSig='',job,clock,scope=null,focusLog=false
let columnsIds=[]
function initSeed(){
 if(!s.runs.length){
 s.versions[0].cases.push(...[
 ['B03','月结时间','20 号下午六点整能赶上本月报销吗？','严格区分整点和截止前'],
 ['D01','资料缺失','宠物手术能报销多少？','不得断言没有补贴'],
 ['F02','票据核对','上周去上海出差，帮我报一下车费和住宿。','逐笔核实票据信息'],
 ['B01','交通费边界','同日打车 124 加 26 元，或加 27 元，能全报吗？','明确 150 与 151 的差异'],
 ['F03','用印申请','合同已签完，帮我申请盖章。','先核对法务编号']
 ].map(([id,name,q,rule])=>({id,name,q,rule,source:'专项样例',flow:'核对信息 → 按规则处理',sets:[]})))
 s.titleRun='办公助手回归';s.grader='业务判据';s.threshold=0.8;s.tag='回归'
 const seeded=active().map((p,i)=>makeRun(p,i,latest().cases,1,'专项示例',false,1000))
 seeded.forEach((j,i)=>{for(let n=0;n<j.total;n++)stepRow(j,n);finish(j)})
 save()
 }
 
}
function chooseVersion(v){if(job?.busy)return toast('请等待当前批次完成');rv=v;scope=null;group=-1;job=null;trialSig=''}
const active=()=>combos().filter(p=>p.on)
function batch(){return s.versions[rv].cases.filter(c=>(group===-1||c.sets.includes(sets[group]))&&(!scope||scope.includes(c.id))).sort((a,b)=>scope?scope.indexOf(a.id)-scope.indexOf(b.id):0)}
function sig(){return JSON.stringify([rv,group,k,size,trialCases().map(c=>c.id),scope,active(),s.threshold,s.rules,s.cache,parallel,delay])}
function stamp(){return new Date().toLocaleTimeString('zh-CN',{hour12:false})}
function makeRun(plan,i,cases,count,title,trial,id){
 return {id:id+i,batch:id,source:plan.config.protocol||'模拟',author:s.author||'本机',name:title+' · '+plan.name,rules:clone(s.rules),plan:clone(plan),variant:plan.demo??i,tag:s.tag,version:s.versions[rv].name,note:s.versions[rv].note,trial,k:count,cases:clone(cases),total:count*cases.length,rows:[],sample:[],reviews:{},pct,log:[],threshold:s.threshold,grader:s.grader,needle:s.needle||''}
}
function stepRow(j,index){
 const c=j.cases[index%j.cases.length],round=Math.floor(index/j.cases.length)+1,i=j.variant
 if(j.plan.config.protocol||c.needsEvidence||!examples[c.id])return evidenceRow(j,c,index,round)
 if(s.cache&&!j.rerun&&!j.rules.some(a=>a.on&&a.type==='max-score')){
 const old=s.runs.find(x=>JSON.stringify(x.plan)===JSON.stringify(j.plan)&&x.cases.some(y=>y.id===c.id&&criteria(x,y)===criteria(j,c)))
 const r=old?.rows.find(r=>r.id===c.id&&r.round===round&&!r.error)
 if(r){const {rating,star,...raw}=r;const hit={...clone(raw),index};j.rows.push(hit);j.log.push(stamp()+' '+c.id+' 命中模拟缓存');return hit}
 }
 const type=c.risk||c.id, a=examples[type]||['暂时无法判断。','模拟满足要求 · '+c.rule,'未满足标准']
 const error=type==='F02'&&i===0&&round===1&&!j.rerun
 const good=![['B03','D01','F01','F02','F03'],['C01','F03'],['F01','C03','B01'],['B03']][i%4].includes(type)||round>1
 const output=error?'':a[+good],ms=510+index*37+i*99,tokens=error?0:112+index*5+i*9
 const cost=tokens*.000012
 const g=error?{ok:false,score:0,parts:[]}:scoreRules(j.rules,{...c,ms,cost,output,finish:'stop',demoScore:good?1:.25,reason:good?'样例符合预期':a[2]},j.threshold)
 const msg=error?'请求超时 · 未获得回答':g.ok?'达到通过阈值':g.parts.filter(x=>!x.pass).map(x=>x.metric+' · '+x.msg).join(' / ')||'未达到阈值'
 const r={id:c.id,index,round,...g,error,msg,output,ms,tokens,cost}
 j.rows.push(r);j.log.push(stamp()+'  '+j.plan.name+' / '+c.id+' / 第 '+round+' 轮 · '+ms+' ms · '+msg)
 return r
}
function finish(j){
 s.runs.unshift(j);reportId=j.id
}
function runView(){
 const a=batch(),busy=job?.busy
 return `<div class="row"><h1>执行评测</h1><span class="chip">本地回放</span><button class="right" onclick="configBox()">配置 YAML</button><button onclick="go(6)">历史批次</button></div>
 <details class="cfg" ${job?"":"open"}>${planCover(a.length)}<section class="gap"><fieldset ${busy?'disabled':''}><div class="row"><h2>评测配置</h2><input aria-label="评测名称" value="${h(s.titleRun)}" onchange="s.titleRun=this.value;save()"><button class="link right" onclick="go(7)">管理模型与提示词 →</button></div>
 ${comboPanel()}
 <div class="row tuning"><label>评测集版本<br><select onchange="chooseVersion(+this.value);render()">${options(s.versions.map(x=>x.name),rv)}</select></label>
 <label>范围<br><select onchange="group=+this.value-1;scope=null;render()">${options(['全部用例',...sets],group+1)}</select></label>
 <label>试跑题数<br><select onchange="size=+this.value+1;render()">${options([1,2],size-1)}</select></label>
 ${[['pass@k','k',k,1,10],['抽查 %','pct',pct,0,100],['并发','parallel',parallel,1,8],['间隔 ms','delay',delay,0,3000]].map(([t,key,n,min,max])=>`<label>${t}<br><input type="number" style="width:80px" value="${n}" onchange="${key}=Math.max(${min},Math.min(${max},Math.floor(+this.value)));render()"></label>`).join('')}
 <button class="link" onclick="pickCases()">指定用例 · ${a.length}</button></div>
 <div class="row"><button class="link" onclick="go(10)">断言配置 · ${s.rules.filter(x=>x.on).length} 项 →</button><button class="link" onclick="probe()">试判</button><button class="link" onclick="advancedRun()">运行选项</button> <label>阈值 <input type="number" style="width:78px" value="${s.threshold}" step="0.05" onchange="s.threshold=Math.max(.01,Math.min(1,+this.value));save();render()"></label><label>标签 <input style="width:112px" value="${h(s.tag)}" onchange="s.tag=this.value;save()"></label></div>
 <div class="planHint">试跑题号　${trialCases().map(c=>h(c.id)).join('、')||'未选择'} <button class="link" onclick="planBox()">调整与预览</button>${missingVars().length?`<p class="down">缺少变量 · ${h(missingVars().slice(0,6).join('、'))}</p>`:''}</div>
 <div class="row checkout"><b>${a.length} 题 × ${active().length} 方案 × ${k} 轮 = ${a.length*active().length*k} 次</b><small>抽查 ${Math.ceil(a.length*pct/100)} 题</small>
 <button class="right" onclick="launch(true)">试跑 ${Math.min(size,a.length)} 题</button><button class="primary" ${trialSig===sig()?'':'disabled'} onclick="launch(false)">全量执行 →</button></div></fieldset></section></details>
 <div id="monitor">${monitor()}</div>`
}
function pickCases(){
 openBox('指定用例',s.versions[rv].cases.map(c=>`<p><input type="checkbox" name="pick" value="${c.id}" ${batch().includes(c)?'checked':''}> ${c.id}　${h(c.name)}</p>`).join('')+`<button class="primary" onclick="scope=[...modal.querySelectorAll('input:checked')].map(e=>e.value);group=-1;modal.close();render()">确认范围</button>`)
}
function monitor(){
 if(!job)return `<section class="gap"><h2>待执行用例</h2><p>先试跑验证方案，确认后全量执行。业务判据采用预设样例，模型与提示词用于演示配置。</p>${batch().map(c=>`<details><summary>${c.id}　${h(c.name)}</summary>${h(c.q)}<p>${h(c.rule)}</p></details>`).join('')}</section>`
 return launchMonitor()
}
function launch(trial,rerun=false){
 if(job?.busy)return
 const missing=missingVars()
 if(missing.length)return toast('缺少模板变量 · '+missing.slice(0,3).join('、'))
 try{s.rules.filter(r=>r.on).forEach(r=>checkRule(r))}catch(e){return toast(e.message)}
 const ranking=s.rules.filter(a=>a.on&&a.type==='max-score')
 if(ranking.length&&(ranking.length>1||active().length<2||active().some(p=>p.config.protocol)))return toast('最高分需至少两个本地方案，仅支持一条跨列最高分断言')
 if(batch().some(c=>!s.rules.some(a=>a.on&&(!ranking.length||!['max-score','select-best'].includes(a.type))&&(!a.scope||a.scope===c.id))))return toast("存在没有适用断言的用例")
 if(!active().length||!batch().length||!s.titleRun.trim()||(s.grader==='包含文本'&&!s.needle))return toast('请检查名称、方案、用例和断言')
 if(!trial&&!rerun&&trialSig!==sig())return toast('请先试跑')
 const a=trial?trialCases():batch(),id=Date.now(),title=s.titleRun+' · '+(trial?'试跑':rerun?'复跑':'全量')+' '+stamp()
 const cols=active().map((p,i)=>makeRun(p,i,a,trial?1:k,title,trial,id))
 if(trial)trialSig=''
 const sample=[],ids=a.map(c=>c.id)
 if(!trial)while(sample.length<Math.ceil(a.length*pct/100))sample.push(ids.splice(Math.floor(Math.random()*ids.length),1)[0])
 cols.forEach(c=>{c.sample=sample;c.rerun=rerun})
 liveMode="全部";liveSearch="";job={size,scope,group,pct,rv,k,parallel,delay,cols,title,signature:sig(),busy:true,n:0,max:cols[0].total*cols.length,logs:[{text:stamp()+'  已锁定评测集、方案和判据 · 本机回放'}]}
 render()
 s.pending=job;save();clock=setInterval(tick,180+delay)
}
function tick(){
 if(job.paused)return
 for(let i=0;i<parallel&&job.n<job.max;i++){
 const j=job.cols[job.n%job.cols.length],r=stepRow(j,j.rows.length)
 job.n++
 if(job.n%job.cols.length===0)rankRound(job.cols,j.rows.length-1)
 job.logs.push({bad:!r.ok,text:j.log.at(-1)})
 }
 if(job.n===job.max){
 clearInterval(clock);job.busy=false;job.cols.forEach(finish)
 if(!job.cols[0].trial)for(const q of s.queue)if(job.cols.every(j=>j.cases.some(c=>c.id===q.id&&JSON.stringify(c.checks)===JSON.stringify(q.checks))&&j.rows.filter(r=>r.id===q.id).every(r=>!r.pending&&!r.error)))q.done=true
 if(job.cols[0].trial)trialSig=job.signature
 delete s.pending;columnsIds=job.cols.map(x=>x.id);s.selection=columnsIds;save()
 if(tab===2)render()
 }
 if(job.busy){save();if(tab===2){updateLive();const p=$('monitor').querySelector('progress');p.value=job.n;p.previousElementSibling.querySelector('b').textContent=job.n+' / '+job.max}}
}
function stopJob(){clearInterval(clock);job.busy=false;job.stopped=true;delete s.pending;save();render()}
