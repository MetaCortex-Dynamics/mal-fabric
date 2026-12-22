'use strict'
const fs=require('node:fs'),a=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path')
const dispatch=require('./agent.cjs')
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8')
const ids=[...html.matchAll(/\bid="([\w-]+)"/g)].map(m=>m[1])
a.equal(new Set(ids).size,ids.length)
const el=Object.fromEntries(ids.map(k=>[k,{value:'',setAttribute(key,value){this[key]=value},focus(){}}]))
const script=html.split('<script>')[1].split('</script>')[0]
let download
const env={crypto:globalThis.crypto,TextEncoder,structuredClone,Blob,URL:{createObjectURL:blob=>blob,revokeObjectURL(){}},setTimeout:fn=>fn(),
 document:{getElementById:id=>{a(el[id],id);return el[id]},createElement:name=>{a.equal(name,'a');return {click(){download=this.href}}}}}
vm.runInNewContext(script.replace(/\}\)\(\);\s*$/,'globalThis.check={ready,finite:()=>JSON.stringify([model,past,future]),dispatch};})();'),env)
const click=(key,ev={})=>el[key].onclick(ev)
const read=key=>el[key].textContent
const exportFile=async key=>{download=null;await click(key);a(download,key);return JSON.parse(await download.text())}
const save=()=>exportFile('sSave')
const file=async (data,key='sFile')=>{
 const raw=JSON.stringify(data)
 el[key].files=[{name:'fixture.json',size:raw.length,text:async()=>raw}]
 await el[key].onchange()
}
const sdk=require('../sdk.cjs'),cp=require('node:child_process')
const sha=x=>require('node:crypto').createHash('sha256').update(x).digest('hex')

const cli=(v,args=[],exit=0)=>{
 const result=cp.spawnSync(process.execPath,[path.join(__dirname,'agent.cjs'),...args],{input:JSON.stringify(v),encoding:'utf8'})
 a.equal(result.status,exit,result.stderr)
 return JSON.parse(result.stdout)
}
module.exports={a,fs,path,el,env,click,read,exportFile,file,sdk,cli,sha}
