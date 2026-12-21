let stickyHead=true,prettyJson=false,richText=false,breakChars=true,clipAt=0,imgWidth=240,imgHeight=180
function outputTools(){
 return `<div class="row">${[['clipAt','回答截断字数（0 默认）',clipAt],['imgWidth','图片最大宽度',imgWidth],['imgHeight','图片最大高度',imgHeight]].map(([k,t,v])=>`<label>${t}<br><input type="number" min="${k==='clipAt'?0:1}" max="10000" style="width:130px" value="${v}" onchange="this.value=${k}=Math.max(${k==='clipAt'?0:1},Math.min(10000,Math.floor(+this.value)));repaint()"></label>`).join('')}</div><p>展开全文优先于截断。Markdown 支持标题、粗体、行内代码与列表。仅显示内嵌的 PNG、JPEG、GIF、WebP 图片。</p>`
}
function formatAnswer(r,base,i){
 const src=String(r.output||'')
 if(/^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i.test(src))return `<img src="${src}" alt="内嵌图片" style="max-width:min(100%,${imgWidth}px);max-height:${imgHeight}px">`
 const format=x=>{
 let s=String(x||'')
 if(prettyJson&&/^\s*[\[{]/.test(s))try{s=JSON.stringify(JSON.parse(s),null,2)}catch{}
 const chars=clipAt&&!showFull?Array.from(s):null
 return chars&&chars.length>clipAt?chars.slice(0,clipAt).join('')+'…':s
 }
 const text=diffOutput({output:format(src)},{output:format(base?.output)},i)
 if(!richText||prettyJson&&/^\s*[\[{]/.test(src))return text
 return text.replace(/^#{1,6}\s+(.+)$/gm,'<strong>$1</strong>').replace(/^\s*[-*]\s+/gm,'• ').replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>').replace(/`([^`\n]+)`/g,'<code>$1</code>')
}
