import {createRemoteJWKSet,jwtVerify} from 'jose';
import pg from 'pg';
import {buildHandler,inviteProof} from './handler.mjs';
const base=new URL(process.env.NEON_AUTH_BASE_URL);
const jwks=createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL),{timeoutDuration:4000});
const database=new URL(process.env.EDITOR_DATABASE_URL);
database.pathname='/fonomundi';
const pool=new pg.Pool({connectionString:database.href,max:3,idleTimeoutMillis:10000,connectionTimeoutMillis:6000});
pool.on('error',e=>console.error('editor db pool',e.code||e.name));
const sql=async(parts,...values)=>(await pool.query(parts.reduce((s,p,i)=>s+(i?'$'+i:'')+p,''),values)).rows;
export default buildHandler({
 origin:'https://fonomundi.com',author:String(process.env.EDITOR_AUTHOR||'').toLowerCase(),
 reviewer:String(process.env.EDITOR_REVIEWER||'').toLowerCase(),db:sql,
 referrals:inviteProof(process.env.EDITOR_INVITE_SECRET),
 verify:async token=>{const {payload}=await jwtVerify(token,jwks,{
  issuer:base.origin,audience:base.origin,algorithms:['EdDSA'],requiredClaims:['sub','exp'],clockTolerance:5
 });if(payload.banned===true)throw Error('Conta bloqueada.');return payload;},
 log:code=>console.error('FONO_EDITOR_DATABASE_ERROR '+String(code||'unknown').slice(0,60))
});
