import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {buildHandler,validPayload,inviteProof} from './handler.mjs';
const auth='10000000-0000-0000-0000-000000000001',rev='10000000-0000-0000-0000-000000000002',guest='10000000-0000-0000-0000-000000000003',unverified='10000000-0000-0000-0000-000000000004';
const tokens={testauthor:auth,testreviewer:rev,testguestuser:guest,testunverified:unverified};
const origin='https://fonomundi.com';
const il=t=>({pt:t,en:t,it:t});
const payload={schema:1,stories:{'card-073':[{kind:'evidence',question:il('Ache a pista'),hint:il('Volte ao texto'),sentence:3},{kind:'inference',question:il('Qual alternativa?'),hint:il('Volte ao texto'),choices:[il('Um'),il('Dois'),il('Três')],answer:1}]}};
test('revisão privada, publicações e acessos com SQL real',async()=>{
 const pg=new PGlite();
 try {
 await pg.exec(`create schema neon_auth; create table neon_auth."user" (id uuid primary key,name text,email text,image text,"emailVerified" boolean,"createdAt" timestamptz);
 insert into neon_auth."user" values
 ('${auth}','Autor','autor@example.com',null,true,now()),('${rev}','Revisora','review@example.com',null,true,now()),
 ('${guest}','Pessoa','member@example.com',null,true,now()),('${unverified}','Sem verificação','autor@example.com',null,false,now());`);
 await pg.exec(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
 await pg.exec(await readFile(new URL('./referrals.sql',import.meta.url),'utf8'));
 let now=Date.now()+1000;
 const proof=inviteProof('fixture-secret-for-invites-only-0123456789',()=>now);
 const db=async(parts,...values)=>(await pg.query(parts.reduce((s,p,i)=>s+(i?'$'+i:'')+p,''),values)).rows;
 const h=buildHandler({db,origin,author:'autor@example.com',reviewer:'review@example.com',referrals:proof,verify:async t=>{if(!tokens[t])throw Error();return {sub:tokens[t]}}});
 const call=(p,{token,body,site=origin}={})=>h.fetch(new Request(origin+p,{method:body===undefined?'GET':'POST',
  headers:{origin:site,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})}));
 for(const [token,code] of [[undefined,401],['notauthvalid',401],['testguestuser',403],['testunverified',403],['testauthor',200],['testreviewer',200]]){
   assert.equal((await call('/admin/me',{token})).status,code);
 }
 assert(validPayload(payload));assert.equal((await call('/admin/releases',{token:'testreviewer',body:{title:'Rascunho',payload}})).status,403);
 assert.equal((await call('/admin/releases',{token:'testauthor',site:'https://other.example',body:{title:'Rascunho',payload}})).status,403);
 const draft=await call('/admin/releases',{token:'testauthor',body:{title:'Rascunho',payload}});
 assert.equal(draft.status,201);const {id}=await draft.json();
 assert.deepEqual(await (await call('/public/release')).json(),{release:null});
 assert.equal((await call('/admin/releases/'+id,{token:'testguestuser'})).status,403);
 assert.deepEqual((await (await call('/admin/releases/'+id,{token:'testreviewer'})).json()).payload,payload);
 assert.equal((await call('/admin/releases/'+id+'/approve',{token:'testauthor',body:{}})).status,403);
 assert.equal((await call('/admin/releases/'+id+'/approve',{token:'testreviewer',body:{}})).status,200);
 assert.equal((await call('/admin/releases/'+id+'/approve',{token:'testreviewer',body:{}})).status,409);
 assert.deepEqual((await (await call('/public/release')).json()).release.payload,payload);
 await call('/visit',{token:'testguestuser',body:{}});await call('/visit',{token:'testguestuser',body:{}});
 const panel=await (await call('/admin/overview',{token:'testreviewer'})).json();
 assert.equal(panel.summary.registered,4); assert.equal(panel.summary.today_count,1);
 assert.equal(panel.users.find(u=>u.id===guest).days.length,1);
 const link=await (await call('/invite',{token:'testauthor',body:{}})).json();
 const link2=await (await call('/invite',{token:'testauthor',body:{}})).json();
 assert.equal(link.url,link2.url);
 const code=new URL(link.url).searchParams.get('convite');
 const touched=await (await call('/public/invite-touch',{body:{code}})).json();
 await call('/visit',{token:'testguestuser',body:{invite:touched.proof}});
 let m=await (await call('/admin/overview',{token:'testreviewer'})).json();
 assert.equal(m.summary.invited_count,0,'conta já existente não é atribuída');
 const newcomer='10000000-0000-0000-0000-000000000005';
 await db`insert into neon_auth."user"(id,name,email,"emailVerified","createdAt") values(${newcomer}::uuid,'Conta nova','new@example.com',true,${new Date(now+10).toISOString()}::timestamptz)`;
 tokens.testnewaccount=newcomer; now+=100;
 await call('/visit',{token:'testnewaccount',body:{invite:touched.proof.slice(0,-1)+(touched.proof.at(-1)==='a'?'b':'a')}});
 m=await (await call('/admin/overview',{token:'testreviewer'})).json();assert.equal(m.summary.invited_count,0);
 await call('/visit',{token:'testnewaccount',body:{invite:touched.proof}});
 await call('/visit',{token:'testnewaccount',body:{invite:touched.proof}});
 m=await (await call('/admin/overview',{token:'testreviewer'})).json();
 assert.equal(m.summary.invited_count,1); assert.equal(m.referrals[0].referrer,auth);assert.equal(m.referrals[0].referred,newcomer);
 assert.equal((await call('/admin/overview',{token:'testnewaccount'})).status,403);
 now+=8*86400000;assert.equal(proof.read(touched.proof),null);
 
 } finally {await pg.close()}
});
