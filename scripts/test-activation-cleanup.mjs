import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
import vm from 'node:vm'
import {randomUUID} from 'node:crypto'
const src=fs.readFileSync(new URL('../lib/challenge/cleanup.ts',import.meta.url),'utf8')
const {outputText}=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}})
const player=randomUUID(),date='2026-01-01',rows=Array.from({length:223},(_,i)=>({id:randomUUID(),user_id:player,challenge_date:date,proof_media_path:`${player}/${date}-${randomUUID()}.mp4`,verification_status:i%2?'proof_submitted':'verified',proof_expires_at:i===222?'2099-01-01':'2026-01-02'}))
let fail=true,batches=[]
const db={storage:{from(bucket){assert.equal(bucket,'challenge-proofs');return {remove:async paths=>{batches.push(paths.length);return {error:fail?Error('storage unavailable'):null}}}}},from(table){assert.equal(table,'daily_challenge_completions');let patch,match=()=>true,limit=Infinity;const filter=fn=>{const prev=match;match=r=>prev(r)&&fn(r);return q};const q={select:()=>q,order:()=>q,not:k=>filter(r=>r[k]!==null),lte:(k,v)=>filter(r=>r[k]<=v),limit:n=>{limit=n;return q},eq:(k,v)=>filter(r=>r[k]===v),in:(k,values)=>filter(r=>values.includes(r[k])),update:v=>{patch=v;return q},then(done){const data=rows.filter(match).slice(0,limit);if(patch)data.forEach(r=>Object.assign(r,patch));done({data,error:null})}};return q}}
let now = Date.parse('2026-01-03T03:00:00Z')
class BatchClock extends Date {
  constructor() { super(now) }
  static now() { return now }
}
const remove = db.storage.from('challenge-proofs').remove
db.storage.from = bucket => {
  assert.equal(bucket, 'challenge-proofs')
  return { remove(paths) { now += 50_000; return remove(paths) } }
}
const exports={};vm.runInNewContext(outputText,{exports,Date:BatchClock,require:id=>id==='server-only'?{}:{createAdminClient:()=>db}})
await assert.rejects(exports.clearExpiredProofs());assert(rows.every(r=>r.proof_media_path));fail=false;batches=[];assert.equal(await exports.clearExpiredProofs(),true);assert.deepEqual(batches,[100,100,22]);assert(rows.slice(0,222).every((r,i)=>!r.proof_media_path&&r.proof_deleted_at&&r.verification_status===(i%2?'expired_unreviewed':'verified')));assert(rows.at(-1).proof_media_path);await exports.clearExpiredProofs();assert.deepEqual(batches,[100,100,22]);console.log('PASS: 222 expired proofs in three batches, live proof untouched, badges preserved, failed deletion safely retried.')
