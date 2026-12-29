const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const ts = require('typescript')
let session = null, allowed = false, calls = []
const project = { id: 'p', name: 'Shoot', shortCode: 'code', isPublic: true, ownerId: 'owner', owner: { name: 'Owner' } }
let visible = { contracts: [{ id: 'c', title: 'Public contract', content: 'Visible contract body' }] }
const publicProfile = { name: 'Test Studio', brandingImage: '/banner.jpg', ownedProjects: [
  { shortCode: 'call', name: 'Call', casting: { code: 'active', text: 'Brief', budgetCents: 0 } },
  { shortCode: 'open', name: 'Open', coverHidden: true, brandingImage: '/hidden.jpg' },
] }
const cache = new Map()
function load(file) {
 const filename = ['', '.ts', '.tsx', '.json'].map(ext => path.resolve(file + ext)).find(fs.existsSync)
 if (filename.endsWith('.json')) return JSON.parse(fs.readFileSync(filename, 'utf8'))
 if (cache.has(filename)) return cache.get(filename).exports
 const mod = new Module(filename, module); mod.filename=filename; mod.paths=module.paths
 mod.require = id => id === 'server-only' ? {} : id === '@/auth' ? {auth: async()=>session}
 : id.endsWith('.css') ? {}
 : id === '@/lib/user-profile' ? {getPublicProfile: async id => id === 'published' ? publicProfile : null}
 : id === '@/lib/prisma' ? {__esModule:true,default:{project:{findUnique:async q=>{calls.push(q);return calls.length===1?project:visible}}}}
 : id === '@/lib/permissions' ? {canAccessProject:async()=>allowed}
 : id === 'next/headers' ? {cookies:async()=>({get:()=>undefined})}
 : id === 'next/navigation' ? {redirect:()=>{throw Error('redirect')},notFound:()=>{throw Error('notFound')}}
 : id.startsWith('@/components/') ? new Proxy({}, {get:(_t,key)=>key==='__esModule'?true:key})
 : id.startsWith('@/') ? load('src/'+id.slice(2)) : require(id)
 cache.set(filename,mod)
 mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,filename)
 return mod.exports
}
function elements(node) {
 if(!node || typeof node!=='object')return []
 if(Array.isArray(node))return node.flatMap(elements)
 return [node,...elements(node.props?.children)]
}
async function main(){
 const profile=load('src/app/u/[id]/page').default
 await assert.rejects(()=>profile({params:Promise.resolve({id:'disabled'})}),/notFound/)
 const listing=elements(await profile({params:Promise.resolve({id:'published'})}))
 assert.deepEqual(listing.filter(e=>e.props?.href).map(e=>e.props.href),['/p/call?casting=active#casting','/p/open#casting'])
 assert.deepEqual(listing.filter(e=>e.type==='img').map(e=>e.props.src),['/banner.jpg'])
 const page=load('src/app/p/[shortCode]/page').default
 project.showContractsPublicly=true
 const tree=await page({params:Promise.resolve({shortCode:'code'})})
 assert.equal(calls.length,2)
 for(const key of ['moodboardLinks','participants','appointmentSlots','callsheet','resultImages','selectionImages','_count'])assert.equal(calls[1].include[key],false)
 assert.deepEqual(calls[1].include.contracts.select,{id:true,title:true,content:true})
 assert.ok(elements(tree).some(e=>e.props?.children==='Visible contract body'))
 async function visit(casting) {
   calls=[]
   return elements(await page({params:Promise.resolve({shortCode:'code'}),searchParams:Promise.resolve({casting})}))
 }
 const links = nodes => nodes.filter(e=>e.props?.href).map(e=>e.props.href)
 session={user:{id:'outsider'}}
 project.showSelectionPublicly=true
 visible={_count:{selectionImages:0},selectionImages:[],contracts:[]}
 assert.deepEqual(links(await visit()),[],'Empty galleries have no links')
 visible._count.selectionImages=86
 const selection=await visit()
 assert.deepEqual(links(selection),['/p/code/selection'],'An outsider must stay on the public page')
 assert.equal(calls[1].include.selectionImages.take,3)
 assert.ok(selection.some(e=>e.props?.children?.includes?.('Bildauswahl ansehen')))
 project.allowGuestSelection=true
 assert.ok((await visit()).some(e=>e.props?.children?.includes?.('Bilder auswählen')))
 project.showResultsPublicly=true
 visible._count.resultImages=24
 assert.deepEqual(links(await visit()),['/p/code/results','/p/code/selection'])
 project.casting={code:'active',budgetCents:0,text:'Brief'}
 project.showMoodboardPublicly=true
 visible.moodboardLinks=[{group:{id:'group',name:'Ideas',images:[{id:'one',path:'/idea.jpg'}]}}]
 const cast=await visit('active')
 const form=cast.find(e=>e.type==='ApplicationForm').props
 assert.equal(form.castingCode,'active')
 assert.equal(decodeURIComponent(form.loginHref),'/login?callbackUrl=/p/code?casting=active#casting')
 assert.equal(cast.find(e=>e.type==='CastingBudget').props.cents,0)
 assert.deepEqual(links(cast),['/p/code/results','/p/code/selection'])
 assert.ok(cast.some(e=>e.props?.limit===4))
 for (const invalid of ['expired',['active','active']]) {
   await assert.rejects(visit(invalid),/notFound/)
   assert.equal(calls.length,1)
 }
 for (const flag of ['isArchived','isTemplate']) {
   project[flag]=true
   await assert.rejects(visit('active'),/notFound/)
   assert.ok(!(await visit()).some(e=>e.type==='ApplicationForm'))
   project[flag]=false
 }
 project.casting=null
 project.allowApplications=true
 assert.equal((await visit()).find(e=>e.type==='ApplicationForm').props.castingCode,undefined)
 project.isPublic=false;calls=[]
 await page({params:Promise.resolve({shortCode:'code'})})
 assert.equal(calls.length,1,'Private outsider must never load module payloads')
 session=null;calls=[]
 await assert.rejects(()=>page({params:Promise.resolve({shortCode:'code'})}),/redirect/)
 assert.equal(calls.length,1)
 console.log('PASS: public visibility, gallery links, casting actions and outsider navigation.')
}
main().catch(e=>{console.error(e);process.exitCode=1})
