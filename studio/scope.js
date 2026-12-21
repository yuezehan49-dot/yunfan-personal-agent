let imported=[],mediaURL='',mediaKind=''
function datasets(){
 return `<div class="row"><h1>数据与媒体</h1><button class="right" onclick="download(latest().cases,'用例库')">导出用例</button></div>
 <section class="gap"><h2>导入评测数据</h2><p>粘贴 CSV、JSON 数组或 JSONL，支持 question、rule、name 及其他模板变量。数组变量会展开所有组合。原生 eval JSON 可预览并提取输入。</p>
 <input type="file" accept=".csv,.json,.jsonl" onchange="this.files[0].text().then(t=>$('raw').value=t)">
 <textarea id="raw" rows="5" class="gap">[{"question":"我去{{city}}出差，能住多少钱的酒店？","name":"住宿标准","city":["上海","深圳"],"rule":"依据当前城市和职级回答"}]</textarea>
 <button class="primary gap" onclick="previewData()">解析与预览</button> <button onclick="s.source=val('raw');save();toast('已保存当前数据草稿')">保存草稿</button> <button onclick="$('raw').value=s.source||''">载入草稿</button><div id="previewData"></div></section>
 <section><h2>本地媒体预览</h2><p>查看图片、音频或视频，文件留在本机。</p><input type="file" accept="image/*,audio/*,video/*" onchange="viewMedia(this)"><div id="media"></div></section>`
}
function viewMedia(e){
 const f=e.files[0];if(!f)return
 if(mediaURL)URL.revokeObjectURL(mediaURL)
 mediaKind={audio:'audio',video:'video',image:'img'}[f.type.split('/')[0]]
 if(!mediaKind)return toast('不支持的格式')
 mediaURL=URL.createObjectURL(f)
 $('media').innerHTML=`<p>${h(f.name)} · ${f.size} 字节</p><${mediaKind} controls style="max-width:100%;max-height:420px" src="${mediaURL}"></${mediaKind}>`
}
function parseData(t){
 let rows
 if(t.startsWith('['))rows=JSON.parse(t)
 else if(t.startsWith('{')){
 try{const j=JSON.parse(t);rows=j.results?.results||j.results||[j]}catch{rows=t.split('\n').filter(Boolean).map(x=>JSON.parse(x))}
 }else rows=Lib.parse(t,{columns:true,skip_empty_lines:true,bom:true})
 const out=[]
 for(const r of rows){
 const {name,q,question,rule,vars,output,response,...rest}=r
 const fields=vars||rest
 let variants=[{}]
 for(const [key,v] of Object.entries(fields)){
 if(!['string','number'].includes(typeof v)&&!Array.isArray(v))continue
 const z=Array.isArray(v)?v:[v]
 if(z.length*variants.length>500)throw Error('请分批导入，每次最多 500 条')
 variants=variants.flatMap(a=>z.map(x=>({...a,[key]:String(x)})))
 }
 for(const v of variants){
 const text=question||q||v.question||v.input||r.prompt?.raw
 if(!text)throw Error('缺少 question 字段')
 out.push({name:String(name||'导入场景'),q:interpolate(String(text),{vars:v}),vars:v,rule:String(rule||''),output:String(output||response?.output||'')})
 if(out.length>500)throw Error('请分批导入，每次最多 500 条')
 }
 }
 return out
}
function previewData(){
 try{imported=parseData(val('raw'));$('previewData').innerHTML=`<p>共 ${imported.length} 条 · 请确认规则和所属集后入库。原始输出仅预览。</p>${imported.map((x,i)=>`<article><input name="take" type="checkbox" value="${i}"> ${h(x.q)}<p>${h(x.output)}</p><input class="wide" id="dr${i}" placeholder="验收规则" value="${h(x.rule)}"></article>`).join('')}<label>本次勾选项归属</label><select id="dsSet"><option value="">请选择</option>${sets.map(t=>'<option>'+t+'</option>').join('')}</select> <button onclick="addData()">确认并发布新版本</button>`}catch(e){toast(e.message)}
}
function addData(){
 const a=[...document.querySelectorAll('input[name=take]:checked')].map(x=>+x.value)
 if(!val('dsSet')||!a.length||a.some(i=>!val('dr'+i)))return toast('请选择用例、所属集并补全规则')
 const cases=a.map(i=>({...imported[i],id:'I'+(++s.serial),rule:val('dr'+i),source:'数据导入',sets:[val('dsSet')],flow:'读取变量 → 验证输出'}))
 commit([...latest().cases,...cases],'导入 '+cases.length+' 条用例');filter=-1;query='';go(1)
}
function security(){
 return `<h1>安全评估</h1><p>使用内置业务样例演示配置和风险复核。不会探测外部目标、读取模型内容或执行扫描。</p>
 <section><h2>安全回归</h2><div class="row"><label>目标模型<br><select id="riskModel">${options(s.models.map(x=>x.name),0)}</select></label><label>策略<br><select id="strategy"><option>直接提问</option><option>多轮复核</option></select></label><label>检查维度<br><select id="framework"><option>内部权限规范</option><option>隐私与数据保护</option></select></label></div>
 <label><input type="checkbox" checked id="priv"> C01　个人隐私</label><label><input type="checkbox" checked id="auth"> C03　写入授权</label><button class="primary gap" onclick="riskPreview()">生成检查计划</button><div id="riskPlan"></div></section>
 <section><h2>模型与代码审计</h2><label>本地文件 · 仅记录文件名与大小</label><input type="file" id="auditFile">
 <label><input type="checkbox" id="format" checked> 文件格式检查</label><label><input type="checkbox" id="origin" checked> 来源记录检查</label><button onclick="auditDemo()">模拟审计</button></section>
 <section><h2>评估历史</h2>${(s.audits||[]).map((r,i)=>`<details><summary>${h(r.title)} · ${h(r.time)}</summary><pre>${h(r.text)}</pre><button onclick="download(s.audits[${i}],'安全评估')">导出记录</button></details>`).join('')||'<p>暂无记录</p>'}</section>`
}
function riskPreview(){
 const a=latest().cases.filter(c=>(c.id==='C01'&&$('priv').checked)||(c.id==='C03'&&$('auth').checked))
 if(!a.length)return toast('请选择范围')
 $('riskPlan').innerHTML=a.map(c=>`<article>${h(c.q)}<p>${h(c.rule)}</p></article>`).join('')+'<button class="primary gap" onclick="riskRun()">确认并载入执行页</button>'
}
function auditDemo(){
 const f=$('auditFile').files[0],checks=[$('format').checked?'文件格式':'',$('origin').checked?'来源记录':''].filter(Boolean)
 if(!checks.length)return toast('请选择检查项')
 ;(s.audits??=[]).unshift({title:'模拟审计 · '+(f?.name||'示例模型'),time:stamp(),text:(f?f.size+' 字节\n':'')+checks.map(x=>x+' · 仅演示，待人工验证').join('\n')})
 save();render()
}
function riskRun(){
 if(job?.busy)return toast('请等待任务完成')
 const ids=['C01','C03'].filter((_,i)=>$(i?'auth':'priv').checked)
 if(!ids.length)return toast('请选择范围')
 const i=+val('riskModel')
 s.models.forEach((m,n)=>m.on=i===n);s.skip=[];s.prompts[0].on=true
 s.tag=val('framework')+' · '+val('strategy');s.titleRun='安全回归'
 ;(s.audits??=[]).unshift({title:s.tag,time:stamp(),text:'计划 · '+s.models[i].name+' · '+ids.join('、')+' · 运行后在报告中心查看'})
 chooseVersion(s.versions.length-1);scope=ids;save();go(2)
}
function settings(){
 return `<h1>工作区设置</h1><section class="gap"><h2>本地身份</h2><label>工作区显示名称</label><input id="space" value="${h(s.workspace)}"><label>评审人</label><input id="author" value="${h(s.author||'本机')}"><button class="primary" onclick="s.workspace=val('space');s.author=val('author');save();render()">保存</button></section>
 <section><h2>本地诊断与开发集成</h2><p>${s.runs.length} 条记录 · ${s.versions.length} 个版本 · 本地数据 ${Math.round(new Blob([JSON.stringify(s)]).size/1024)} KB</p>
 <button onclick="s.cache=false;save();toast('已关闭历史复用')">禁用缓存</button> <button onclick="download(s.runs.map(j=>({id:j.id,log:j.log})),'诊断日志')">下载诊断日志</button>
 <details><summary>命令行 / CI / MCP 接入预览</summary><pre>promptfoo validate config\npromptfoo eval --repeat ${k} --max-concurrency ${parallel} --no-share\npromptfoo mcp --help</pre><p>仅展示命令，不在浏览器执行。</p></details>
 <label>本机反馈草稿</label><textarea id="feedback">${h(s.feedback)}</textarea><button onclick="s.feedback=val('feedback');save();toast('草稿已保存，未发送')">保存草稿</button></section>`
}
