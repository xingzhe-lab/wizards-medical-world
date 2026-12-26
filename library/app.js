const $=id=>document.getElementById(id), article=document.querySelector("article")
const md=markdownit({breaks:true,html:false})
const byPath=new Map(),byName=new Map(),byId=new Map(), groups=new Map()
let rows=[],results=[],page=0,download,version=0,prevGroup=null
const name=p=>p.split('/').pop().replace(/\.md$/i,''), group=p=>p.split('/')[0]
const label=s=>s.replace(/_md$/,'')
const link=(title,url)=>{let a=document.createElement('a');a.href=url;a.textContent=title;return a}
async function load(id){
 let res=await fetch('data/'+id+'.bin')
 if(!res.ok)throw Error(res.status)
 return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json()
}
function update(){
 const g=$('group').value
 if(g!==prevGroup){
  prevGroup=g
  $('folder').replaceChildren(new Option('全部分类',''))
  for(const f of groups.get(g)||[])$('folder').add(new Option(f,f))
 }
 const q=$('q').value.trim().toLowerCase().split(/\s+/),f=$('folder').value
 results=rows.filter(([p])=>(!g||p.startsWith(g+'/'))&&(!f||p.startsWith(g+'/'+f+'/'))&&q.every(t=>p.toLowerCase().includes(t)))
 page=0;draw()
}
function draw(){
 $('total').textContent=results.length.toLocaleString()+' 篇'
 $('list').replaceChildren()
 for(const [p,k] of results.slice(page*40,page*40+40)){
  const a=link(name(p),'#'+k),sub=document.createElement('small')
  sub.textContent=p.slice(0,p.lastIndexOf('/')).replaceAll('/',' › ')
  a.append(sub);$('list').append(a)
 }
 $('page').textContent=(page+1)+' / '+Math.max(1,Math.ceil(results.length/40))
 $('prev').disabled=!page;$('next').disabled=(page+1)*40>=results.length
}
function wiki(s){
 return s.replace(/\[\[([^\]\n]+)\]\]/g,(_,raw)=>{
  let [dest,alias]=raw.split('|'), path=dest.split('#')[0].trim().replace(/\.md$/i,'')
  let key=byPath.get(path)||byName.get(name(path)), title=(alias||name(path)||dest).replace(/[\[\]]/g,'')
  return key?'['+title+'](#'+key+')':title
 })
}
async function route(){
 let token=++version,k=location.hash.slice(1),row=byId.get(k)
 $('status').hidden=true;$('browse').hidden=!!row;$('read').hidden=!row
 document.title='经方书库 · wizards的医学世界'
 if(!row){window.scrollTo(0,0);return}
 let [p,,n]=row
 $('title').textContent=name(p);document.title=name(p)+' · 经方书库'
 $('where').textContent=p.slice(0,p.lastIndexOf('/')).replaceAll('/',' › ')
 article.textContent='正在读取…';$('adj').replaceChildren();$('download').hidden=true;window.scrollTo(0,0)
 try{
  let data=await load(n);if(token!==version)return
  const text=data[k];if(typeof text!=='string')throw Error()
  if(download)URL.revokeObjectURL(download)
  download=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
  $('download').href=download;$('download').download=p.split('/').pop();$('download').hidden=false
  const html=p.endsWith('.html')?text:md.render(wiki(text))
  article.innerHTML=DOMPurify.sanitize(html,{USE_PROFILES:{html:true},FORBID_TAGS:['style','form','input','button'],FORBID_ATTR:['style','id','name']})
  for(const img of article.querySelectorAll('img')) img.loading='lazy'
  for(const a of article.querySelectorAll('a'))if(a.origin!==location.origin){a.target='_blank';a.rel='noopener noreferrer'}
  let i=results.indexOf(row)
  if(i>0)$('adj').append(link('← 上一篇','#'+results[i-1][1]))
  if(i>=0&&i+1<results.length)$('adj').append(link('下一篇 →','#'+results[i+1][1]))
 }catch(e){article.textContent='读取失败，请刷新重试。';console.error(e)}
}
load('catalog').then(data=>{
 rows=data
 for(const row of rows){
  const [p,k]=row,[g,f]=p.split('/')
  if(!groups.has(g))groups.set(g,new Set())
  groups.get(g).add(f);byId.set(k,row);byPath.set(p.replace(/\.md$/i,''),k)
  byName.set(name(p),byName.has(name(p))?null:k)
 }
 for(const g of groups.keys())$('group').add(new Option(label(g),g))
 $('summary').textContent=Array.from(groups.keys(),label).join(' · ')+'　共 '+rows.length.toLocaleString()+' 篇'
 for(const id of ['group','folder','q'])$(id).oninput=update
 $('prev').onclick=()=>{page--;draw();scrollTo(0,0)}
 $('next').onclick=()=>{page++;draw();scrollTo(0,0)}
 window.onhashchange=route;update();route()
}).catch(e=>{$('status').textContent='书目加载失败，请使用新版浏览器刷新重试。';console.error(e)})
