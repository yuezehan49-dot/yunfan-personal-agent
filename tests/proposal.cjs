const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const html=fs.readFileSync('docs/proposal.html','utf8')
assert.equal(html.match(/<details>/g).length,8)
assert.equal(html.match(/<td>[A-F]0[123]<\/td>/g).length,18)
const elements={}
const el=id=>elements[id]??={replaceChildren(...nodes){this.nodes=nodes}}
const context={document:{getElementById:el,querySelectorAll:()=>[],createElement:()=>({})}}
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],context)
const walk=(path,state,num)=>{
 context.go(0)
 for(const i of path)el('options').nodes[i].onclick()
 assert.equal(el('state').textContent,state)
 assert(el('record').textContent.includes(' '+num+' 次'))
}
walk([0,0,1],'已停止',0)
walk([0,0,2],'待补充',0)
walk([0,0,0,0],'已提交',1)
walk([0,0,0,1,0],'已提交',1)
walk([0,0,0,1,1],'转人工核查',1)
walk([0,0,0,2],'未完成',1)
console.log('提案 8 章、18 题、6 条交互路径通过')
