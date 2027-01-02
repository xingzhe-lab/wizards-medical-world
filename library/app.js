const base=new URL('.',document.currentScript.src)
const $=id=>document.getElementById(id),article=document.querySelector("article")
const md=markdownit({breaks:true,html:false})
const byPath=new Map(),byName=new Map(),byId=new Map(),groups=new Map(),volumes=new Map()
let rows=[],results=[],page=0,download,version=0,prevGroup=null,books=[],selected=null,start=0,tab=0,catalog
const name=p=>p.split('/').pop().replace(/\.md$/i,'')
const label=s=>s.replace(/_md$/,'')
const link=(title,url)=>{let a=document.createElement('a');a.href=url;a.textContent=title;return a}
const make=(tag,cls,text='')=>{let e=document.createElement(tag);e.className=cls;e.textContent=text;return e}
const sections=['全部藏书','伤寒','经方','经方杂文','脑病','医话','中医','西医']
const routes={jingfangzawen:'经方杂文',brain:'脑病',yihua:'医话',zhongyi:'中医',xiyi:'西医'}
const shelfHash=()=>Object.keys(routes).find(key=>routes[key]===sections[tab])||''
const recent=()=>{try{return JSON.parse(localStorage.getItem('lastBooks')||'[]')}catch{return []}}
async function load(id){
 let res=await fetch(new URL('data/'+id+'.bin'+(id==='catalog'?'?v=8':''),base))
 if(!res.ok)throw Error(res.status)
 return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json()
}
function init(){
 return catalog??=load('catalog').then(data=>{
 rows=data
 for(const row of rows){
  const [p,k]=row,[g,f]=p.split('/')
  if(!groups.has(g))groups.set(g,new Set())
  groups.get(g).add(f);byId.set(k,row);byPath.set(p.replace(/\.md$/i,''),k)
  if(!['脑病','医话_md','中医','西医'].includes(g))byName.set(name(p),byName.has(name(p))?null:k)
  volumes.get(p.slice(0,p.lastIndexOf('/')))?.chapters.push(row)
 }
 for(const g of groups.keys())$('group').add(new Option(label(g),g))
 })
}
function card(b,index){
 const a=link('','#book-'+b.id);a.className='book';a.title=b.full
 const cover=make('div','cover'),spine=make('div','sew'),title=make('div','ticket',b.title.replace(/\s/g,''))
 cover.setAttribute('aria-hidden','true')
 const color=[0,1,2,4,3,5,4,2,3,5,0,1][index%12]
 cover.style.setProperty('--x',['0.3%','50%','99.7%'][color%3])
 cover.style.setProperty('--y',color<3?'0.5%':'99.5%')
 const size=title.textContent.length
 if(size>6)title.style.fontSize=Math.max(7.2,72/size)+'cqw'
 if(size>10){title.style.height='83%';title.style.maxWidth='65%';title.style.fontSize=(size>19?6.6:7.7)+'cqw'}
 for(let i=0;i<5;i++)spine.append(make('i',''))
 cover.append(spine,title)
 a.append(cover,make('div','caption',b.title),make('div','meta',(b.author||b.section)+' · '+b.count+'篇'))
 return a
}
function rack(){
 const q=$('find').value.trim().toLowerCase().split(/\s+/)
 const section=sections[tab]
 const yi=['医话','中医','西医'].includes(section)
 if(yi&&$('category').dataset.section!==section){
  const categories=new Map()
  for(const b of books.filter(b=>b.section===section)){
   const c=b.path.split('/')[1];categories.set(c,(categories.get(c)||0)+1)
  }
  $('category').dataset.section=section
  $('category').setAttribute('aria-label',section+'分类')
  $('category').replaceChildren(new Option('全部'+section+'分类',''))
  for(const [c,count] of [...categories].sort())$('category').add(new Option(c.replace(/^\d+[_ ]/,'')+' · '+count+'册',c))
 }
 $('find').placeholder=section==='西医'?'搜索专科、书名、作者':'搜索书名、作者'
 $('category').hidden=!yi
 const category=yi?$('category').value:''
 const matching=books.filter(b=>(!category||b.path.split('/')[1]===category)&&(!tab||b.section===sections[tab])&&q.every(t=>b.searchText.includes(t)))
 const cols=Number(getComputedStyle(document.documentElement).getPropertyValue('--cols'))
 const target=$('rack');target.replaceChildren()
 let row
 matching.slice(start,start+24).forEach((b,i)=>{
  if(i%cols===0){row=make('div','row');target.append(row)}
  row.append(card(b,i))
 })
 if(!matching.length){
  target.append('没有找到这本书。',link('在篇目中搜索 →','#search'))
 }
 $('pos').textContent=matching.length+' 册　'+(start/24+1)+' / '+Math.max(1,Math.ceil(matching.length/24))
 $('older').disabled=!start;$('newer').disabled=start+24>=matching.length
 for(const [i,el] of [...$('tabs').children].entries()){el.classList.toggle('active',tab===i);el.setAttribute('aria-pressed',tab===i)}
}
function update(){
 const g=$('group').value
 if(g!==prevGroup){
  prevGroup=g
  $('folder').replaceChildren(new Option('全部分类',''))
  for(const f of groups.get(g)||[])$('folder').add(new Option(f,f))
 }
 const q=$('q').value.trim().toLowerCase().split(/\s+/),f=$('folder').value
 const source=selected?selected.chapters:location.hash==='#recent'?recent().map(k=>byId.get(k)).filter(Boolean):rows
 results=source.filter(([p])=>(selected||location.hash==='#recent'||((!g||p.startsWith(g+'/'))&&(!f||p.startsWith(g+'/'+f+'/'))))&&q.every(t=>p.toLowerCase().includes(t)))
 page=0;draw()
}
function draw(){
 $('total').textContent=results.length.toLocaleString()+' 篇'
 $('list').replaceChildren()
 for(const [p,k] of results.slice(page*40,page*40+40)){
  const a=link(name(p),'#'+k),sub=document.createElement('small')
  sub.textContent=p.slice(0,p.lastIndexOf('/')).replaceAll('/',' › ')
  if(!selected)a.append(sub);$('list').append(a)
 }
 $('page').textContent=(page+1)+' / '+Math.max(1,Math.ceil(results.length/40))
 $('prev').disabled=!page;$('next').disabled=(page+1)*40>=results.length
}
function wiki(s){
 return s.replace(/\[\[([^\]\n]+)\]\]/g,(_,raw)=>{
  let [dest,alias]=raw.split('|'), path=dest.split('#')[0].trim().replace(/\.md$/i,'')
  let key=byPath.get(path)||byPath.get('医话_md/'+path)||byName.get(name(path)), title=(alias||name(path)||dest).replace(/[\[\]]/g,'')
  return key?'['+title+'](#'+key+')':title
 })
}

// Claim only horizontal drags. Never interrupt a pinch or a scrollable table.
const reader=$('read')
const swipeCue=$('swipeCue')
let swipe=null
function cancelSwipe(){
 swipe=null
 swipeCue.hidden=true
}
function canSwipe(){
 return !reader.hidden && !window.getSelection()?.toString() &&
  (window.visualViewport?.scale??1)<=1.05
}
function track(t){
 const dx=swipe.x-t.clientX,dy=Math.abs(swipe.y-t.clientY)
 if(!swipe.locked){
  if(Math.max(Math.abs(dx),dy)<7)return
  if(dx<0||dy>dx||Math.abs(scrollY-swipe.top)>12)return cancelSwipe()
  swipe.locked=true
 }
 swipe.ready=dx>=Math.max(50,Math.min(82,innerWidth*.14)) && dx>1.35*dy
 swipeCue.hidden=!swipe.ready
}
document.addEventListener('touchstart',event=>{
 cancelSwipe()
 if(event.touches.length!==1||!canSwipe())return
 const next=$('adj').querySelector('[rel="next"]')
 if(!next)return
 const t=event.touches[0]
 if(t.clientX<14||t.clientX>innerWidth-14)return
 if(event.target.closest('header,nav,button,input,select,textarea,img,video,audio,iframe,[contenteditable]'))return
 for(let el=event.target;el&&el!==document.body;el=el.parentElement){
  if(el.scrollWidth>el.clientWidth+2&&/auto|scroll/.test(getComputedStyle(el).overflowX))return
 }
 swipe={id:t.identifier,x:t.clientX,y:t.clientY,top:scrollY,next:next.hash}
},{passive:true})
document.addEventListener('touchmove',event=>{
 if(!swipe)return
 const t=event.touches[0]
 if(event.touches.length!==1||t.identifier!==swipe.id||!canSwipe())return cancelSwipe()
 track(t)
 if(swipe?.locked&&event.cancelable)event.preventDefault()
},{passive:false})
document.addEventListener('touchcancel',cancelSwipe,{passive:true})
document.addEventListener('touchend',event=>{
 if(!swipe)return
 const t=event.changedTouches[0]
 if(!t||event.touches.length||t.identifier!==swipe.id||!canSwipe())return cancelSwipe()
 track(t)
 const next=swipe?.ready&&swipe.next
 cancelSwipe()
 if(next){
  if(event.cancelable)event.preventDefault()
  location.hash=next
 }
},{passive:false})

let listKey='',shelfY=0
let closeFlow=()=>{}
function continuous(chapters,start,token,firstData){
 if(start<0)return
 const tail=make('div',''),items=[],hint=$('swipeHint')
 article.append(tail)
 let index=start,active=start,chunk=chapters[start][2],data=firstData,busy=false,frame=0,saveTimer,dead=false
 const valid=()=>!dead&&version===token
 const pos=id=>'readingOffset:'+id
 const current=()=>items[active-start]
 const save=()=>{if(!valid())return;try{localStorage.setItem(pos(current().id),Math.max(0,Math.round(-current().node.getBoundingClientRect().top)))}catch{}}
 function select(item){
  active=item.index
  history.replaceState(null,'','#'+item.id)
  document.title=name(item.path)+' · 经方书库'
  try{localStorage.setItem('lastBooks',JSON.stringify([item.id,...recent().filter(x=>x!==item.id)].slice(0,30)))}catch{}
  if(download)URL.revokeObjectURL(download)
  download=URL.createObjectURL(new Blob([item.text],{type:'text/plain;charset=utf-8'}))
  $('download').href=download;$('download').download=item.path.split('/').pop()
  $('adj').replaceChildren()
  if(active>0)$('adj').append(link('← 上一篇','#'+chapters[active-1][1]))
  if(active+1<chapters.length){const next=link('下一篇 →','#'+chapters[active+1][1]);next.rel='next';$('adj').append(next)}
 }
 function update(){
  frame=0;if(!valid())return
  let j=active-start,line=innerHeight*0.26
  while(j+1<items.length&&items[j+1].node.getBoundingClientRect().top<=line)j++
  while(j>0&&items[j].node.getBoundingClientRect().top>line)j--
  if(items[j]!==current())select(items[j])
  clearTimeout(saveTimer);saveTimer=setTimeout(save,220)
 }
 function queue(){if(!frame)frame=requestAnimationFrame(update)}
 const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))appendNext()},{rootMargin:'0px 0px 550px 0px'})
 function watch(){if(index+1<chapters.length)observer.observe(tail);else tail.textContent='本书已读至末篇'}
 async function appendNext(){
  if(!valid()||busy||index+1>=chapters.length)return
  busy=true;observer.unobserve(tail);tail.textContent='正在加载下一篇…'
  try{
   const [path,id,n]=chapters[index+1]
   if(chunk!==n){data=await load(n);chunk=n}
   if(!valid())return
   const text=data[id];if(typeof text!=='string')throw Error('Missing chapter')
   const node=make('section',''),heading=make('h2','',name(path)),body=make('div','')
   node.style.cssText='margin-top:3em;border-top:1px solid currentColor;padding-top:1.5em;overflow-wrap:anywhere'
   const html=path.endsWith('.html')?text:md.render(wiki(text))
   body.innerHTML=DOMPurify.sanitize(html,{USE_PROFILES:{html:true},FORBID_TAGS:['style','form','input','button'],FORBID_ATTR:['style','id','name']})
   for(const img of body.querySelectorAll('img'))img.loading='lazy'
   for(const a of body.querySelectorAll('a'))if(a.origin!==location.origin){a.target='_blank';a.rel='noopener noreferrer'}
   node.append(heading,body);tail.before(node);items.push({node,path,id,text,index:++index});tail.textContent='';queue();watch()
  }catch(e){if(valid()){const retry=make('button','','下一篇读取失败，点击重试');retry.onclick=appendNext;tail.replaceChildren(retry)}}finally{busy=false}
 }
 const [path,id]=chapters[start];items.push({node:article,path,id,text:data[id],index:start})
 hint.textContent='向下滚动连续阅读，左滑跳至下一篇';hint.hidden=start+1>=chapters.length
 tail.style.cssText='min-height:2px;text-align:center;margin-top:2em;font-size:.85em'
 addEventListener('scroll',queue,{passive:true});addEventListener('pagehide',save)
 closeFlow=()=>{save();dead=true;observer.disconnect();removeEventListener('scroll',queue);removeEventListener('pagehide',save);cancelAnimationFrame(frame);clearTimeout(saveTimer);closeFlow=()=>{}}
 try{const offset=Number(localStorage.getItem(pos(id)));if(offset>0)scrollTo(0,article.getBoundingClientRect().top+scrollY+Math.min(offset,Math.max(0,article.offsetHeight-innerHeight/2)))}catch{}
 watch()
}
async function route(){
 closeFlow()
 cancelSwipe()
 $('swipeHint').hidden=true
 const token=++version,k=location.hash.slice(1)
 if(!$('shelf').hidden)shelfY=scrollY
 $('shelf').hidden=$('browse').hidden=$('read').hidden=true
 $('status').hidden=true
 document.title='经方藏书阁 · wizards的医学世界'
 for(const a of document.querySelectorAll('.menu a'))a.classList.toggle('on',a.getAttribute('href')==='#'+k)
 if(!k||Object.hasOwn(routes,k)){
  const next=k?sections.indexOf(routes[k]):shelfHash()?0:tab
  if(next!==tab){start=0;tab=next}
  $('home').classList.add('on')
  $('shelf').hidden=false;rack();window.scrollTo(0,shelfY);return}
 $('status').hidden=false
 await init()
 if(token!==version)return
 $('status').hidden=true
 const row=byId.get(k)
 if(!row){
  selected=books.find(b=>'book-'+b.id===k)
  if(selected&&Object.values(routes).includes(selected.section))tab=sections.indexOf(selected.section)
  document.querySelector('.return').href='#'+shelfHash()
  const special=!!selected||k==='recent'
  $('group').hidden=$('folder').hidden=special
  $('heading').textContent=selected?selected.full:k==='recent'?'最近阅读':'篇目检索'
  document.title=$('heading').textContent+' · 经方藏书阁'
  $('q').placeholder=selected?'在本书中搜索篇名':'搜索篇名、方名或书名'
  $('browse').hidden=false
  if(listKey!==k||k==='recent'){
   $('q').value=k==='search'?$('find').value:''
   if(k==='search')$('group').value=''
   listKey=k;update()
  }
  if(k==='recent'&&!results.length)$('total').textContent='还没有阅读记录。打开一篇文章后，会在这台设备上保留最近阅读的 30 篇。'
  scrollTo(0,0);return
 }
 $('read').hidden=false
 const volume=volumes.get(row[0].slice(0,row[0].lastIndexOf('/')))
 $('back').href='#book-'+volume.id
 const chapters=volume.chapters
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
  try{localStorage.setItem('lastBooks',JSON.stringify([k,...recent().filter(x=>x!==k)].slice(0,30)))}catch{}
  let i=chapters.indexOf(row)
  if(i>0)$('adj').append(link('← 上一篇','#'+chapters[i-1][1]))
  if(i>=0&&i+1<chapters.length){
   const next=link('下一篇 →','#'+chapters[i+1][1])
   next.rel='next'
   $('adj').append(next)
   $('swipeHint').hidden=false
  }
  continuous(chapters,i,token,data)
 }catch(e){article.textContent='读取失败，请刷新重试。';console.error(e)}
}

function fail(e){console.error(e);$('status').hidden=false;$('status').textContent='书目加载失败，请刷新重试。'}
fetch(new URL('books.json?v=8',base)).then(r=>r.json()).then(data=>{
 books=data
 for(const b of books){
  b.section=label(b.path.split('/')[0])
  b.full=b.path.split('/').pop().replace(/^(?:\(\d+\)\s*|\d+[_ ])/,'')
  const m=b.full.startsWith('急性病证妙谛 ')?null:b.full.match(/^([一-鿿]{2,4})\s+(.+)$/)
  b.title=m?m[2]:b.full;b.author=m?m[1]:''
  if(b.section==='脑病'&&b.path.split('/').length===2)b.author='专题合集'
  if(['医话','中医','西医'].includes(b.section)&&!b.author)b.author=b.path.split('/')[1].replace(/^\d+[_ ]/,'')
  b.searchText=(b.section==='西医'?b.path:b.full).toLowerCase()
  if(b.section==='西医'){
   const parts=b.path.split('/')
   const topic=parts[1].replace(/^\d+_/,'')
   if(parts.length>3)b.author=parts[2].replace(/^\d+_/,'')
   b.full=topic+' · '+b.full
  }
  b.chapters=[];volumes.set(b.path,b)
 }
 $('stats').textContent='藏书 '+books.length+' 册　·　收录 '+books.reduce((a,b)=>a+b.count,0).toLocaleString('en-US')+' 篇'
 sections.forEach((s,i)=>{let btn=make('button','',s);btn.onclick=()=>{
   tab=i;start=0;$('find').value='';$('category').value=''
   history.replaceState(null,'',location.pathname+location.search+(shelfHash()?'#'+shelfHash():''))
   rack()
  };$('tabs').append(btn)})
 $('category').onchange=()=>{start=0;rack()}
 $('find').oninput=()=>{start=0;rack()}
 for(const id of ['group','folder','q'])$(id).oninput=update
 $('older').onclick=()=>{start-=24;rack();$('tabs').scrollIntoView()}
 $('newer').onclick=()=>{start+=24;rack();$('tabs').scrollIntoView()}
 $('prev').onclick=()=>{page--;draw();scrollTo(0,0)}
 $('next').onclick=()=>{page++;draw();scrollTo(0,0)}
 window.onresize=()=>{if(!$('shelf').hidden)rack()}
 history.scrollRestoration='manual'
 window.onhashchange=()=>route().catch(fail)
 return route()
}).catch(fail)

