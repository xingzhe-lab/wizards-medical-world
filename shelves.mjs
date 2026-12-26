import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
const books=new Map()
for(const [p,k] of JSON.parse(gunzipSync(fs.readFileSync('library/data/catalog.bin')))){
 const path=p.slice(0,p.lastIndexOf('/'))
 if(!books.has(path))books.set(path,{path,id:k,count:0})
 books.get(path).count++
}
const featured=['张仲景 伤寒论','张仲景 金匮要略','黄煌 经方方证','刘渡舟 伤寒论十四讲','胡希恕 以方类证','曹颖甫 伤寒发微','黄煌 中医十大类方','万友生 伤寒知要','尤在泾 伤寒贯珠集','黄煌 经方药证','姜建国 伤寒论讲稿','何庆勇 经方叠用']
const rank=b=>featured.findIndex(s=>b.path.endsWith('/'+s)||b.path.endsWith(') '+s))
const list=Array.from(books.values()).sort((a,b)=>(rank(a)<0?999:rank(a))-(rank(b)<0?999:rank(b)))
fs.cpSync('library','public/library',{recursive:true})
fs.writeFileSync('public/library/books.json',JSON.stringify(list))
const html=fs.readFileSync('library/index.html','utf8')
fs.writeFileSync('public/index.html',html.replaceAll('src="./','src="./library/').replaceAll('href="./shelf.css','href="./library/shelf.css').replace('../reading-note','./reading-note'))
