'use strict'
const a=require('node:assert/strict'),cp=require('node:child_process')
const suites=["studio","joint-ui","service","transition","interpret","analyze","ownership","commitment","contacts","continuation","arrivals","grounding","distinction","coverage","refusal","representation","position","individuation","locality","confinement","access","delegation","binding","fidelity","resolution","dependence","interposition","provision","allocation"]
for (const args of [['Studio/build.cjs','--check'],['Studio/build.cjs','--without-library'],['check-sdk.cjs'],['check-receiving.cjs'],['incidence/test.cjs'],['ground/test.cjs'],['Studio/check-walk.cjs'],...suites.map(k=>['Studio/check-'+k+'.cjs'])]){
 const p=cp.spawnSync(process.execPath,args,{cwd:__dirname,encoding:'utf8'})
 console.log(args.join(' '),p.stdout.trim())
 a.equal(p.status,0,p.stderr||String(p.error))
}
console.log('IF_THEN · SDK, CLI and Studio')
