import {createHmac,timingSafeEqual} from 'node:crypto';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX=65536;
const LOCALES=['pt','en','it'];
class HttpError extends Error{constructor(status,message){super(message);this.status=status}}
const e=(status,message)=>{throw new HttpError(status,message)};
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const cap=(s,min,max)=>typeof s==='string'&&s.trim().length>=min&&s.length<=max;
function texts(x,min=1,max=220){return object(x)&&Object.keys(x).length===3&&LOCALES.every(l=>cap(x[l],min,max))}
export function validPayload(p){
 if(!object(p)||p.schema!==1||!object(p.stories)||Object.keys(p).some(k=>!['schema','stories'].includes(k)))return false;
 const stories=Object.entries(p.stories);
 return stories.length>0&&stories.length<=50&&stories.every(([id,stages])=>
 /^card-[0-9]{2,5}$/.test(id)&&Array.isArray(stages)&&stages.length===2&&stages.every((s,i)=>{
  if(!object(s)||s.kind!==['evidence','inference'][i]||!texts(s.question,3,250)||!texts(s.hint,3,300))return false;
  const keys=i===0?['kind','question','hint','sentence']:['kind','question','hint','choices','answer'];
  if(Object.keys(s).length!==keys.length||!Object.keys(s).every(k=>keys.includes(k)))return false;
  return i===0?Number.isInteger(s.sentence)&&s.sentence>=0&&s.sentence<40:
   Array.isArray(s.choices)&&s.choices.length===3&&s.choices.every(x=>texts(x,1,200))&&
      Number.isInteger(s.answer)&&s.answer>=0&&s.answer<3;
 }));
}
async function read(req){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))e(415,'Envie JSON.');
 const len=Number(req.headers.get('content-length')||0);
 if(len>MAX)e(413,'Arquivo acima de 64 KB.');
 const reader=req.body?.getReader();if(!reader)e(400,'Falta o conteúdo.');
 const chunks=[];let n=0;
 for(;;){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>MAX){void reader.cancel();e(413,'Arquivo acima de 64 KB.');}chunks.push(value)}
 try{return JSON.parse(Buffer.concat(chunks,n).toString('utf8'))}catch{e(400,'JSON inválido.')}
}
function safeRole(email, author, reviewer, verified) {
 const normalized=String(email??'').toLowerCase();
 return verified===true&&normalized===author?'author':
  verified===true&&normalized===reviewer?'reviewer':null;
}
const MAX_INVITE_AGE=7*86400000;
export function inviteProof(secret,clock=()=>Date.now()){
 if(typeof secret!=='string'||secret.length<32)throw Error('Chave de convite indisponível.');
 const sign=s=>createHmac('sha256',secret).update(s).digest('base64url');
 return {
  issue(code){const t=String(clock()),raw=code.toLowerCase()+'.'+t;return raw+'.'+sign(raw)},
  read(value){
   if(typeof value!=='string'||value.length>120)return null;
   const [code,t,sig,...tail]=value.split('.');
   if(tail.length||!UUID.test(code)||!/^\d{12,14}$/.test(t)||!/^[A-Za-z0-9_-]{43}$/.test(sig))return null;
   const time=Number(t),delta=clock()-time;
   if(delta<0||delta>MAX_INVITE_AGE)return null;
   const expected=Buffer.from(sign(code+'.'+t),'ascii');
   if(!timingSafeEqual(expected,Buffer.from(sig,'ascii')))return null;
   return {code,time};
  }
 };
}
export function buildHandler({db,verify,origin,author,reviewer,referrals,log=()=>{}}){
 if(!db||!verify||!origin||!author||!reviewer||author===reviewer)throw Error('Configuração editorial incompleta.');
 let publicCache;
 return {async fetch(req){
  const o=req.headers.get('origin');
  const method=req.method,path=new URL(req.url).pathname.replace(/\/$/,'')||'/';
  const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
  if(o===origin)Object.assign(headers,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'authorization, content-type'});
  const reply=(data,status=200)=>Response.json(data,{headers,status});
  try{
   if(o&&o!==origin)e(403,'Origem não autorizada.');
   if(method==='OPTIONS')return new Response(null,{status:o===origin?204:403,headers});
   if(method==='GET'&&path==='/health')return reply({ok:true});
   if(method==='GET'&&path==='/public/release'){
    if(!publicCache||Date.now()>publicCache.until){const [r]=await db`select id::text, payload from fono_editor.releases where kind='story-accordion' and status='approved' order by reviewed_at desc,id desc limit 1`;publicCache={until:Date.now()+12000,value:r??null};}
    return reply({release:publicCache.value});
   }
   if(method==='POST'&&path==='/public/invite-touch'){
    if(o!==origin)e(403,'Origem não autorizada.');
    const b=await read(req);if(!referrals||!object(b)||!UUID.test(b.code??''))e(400,'Convite inválido.');
    return reply({proof:referrals.issue(b.code)});
   }
   if(path!=='/progress'&&!path.startsWith('/admin/')&&!(method==='POST'&&['/visit','/invite'].includes(path)))e(404,'Recurso não encontrado.');
   if(method==='POST'&&o!==origin)e(403,'Origem não autorizada.');
   const token=/^Bearer ([a-zA-Z0-9_.-]{10,8192})$/.exec(req.headers.get('authorization')||'')?.[1];
   if(!token)e(401,'Entre na sua conta.');
   let sub;try{sub=(await verify(token))?.sub}catch{e(401,'Sessão inválida ou expirada.')}
   if(!UUID.test(sub??''))e(401,'Sessão inválida ou expirada.');
   if(path==='/progress'){
    if(!['GET','POST'].includes(method))e(405,'Método não permitido.');
    const [account]=await db`select id from neon_auth."user" where id=${sub}::uuid and "emailVerified" is true`;
    if(!account)e(403,'Conta não autorizada.');
   }
   if(path==='/progress'&&method==='GET'){
    const [row]=await db`select solved,last_story as last,revision::text from fono_progress.records where owner=${sub}::uuid`;
    return reply({progress:row||{solved:[],last:null,revision:'0'}});
   }
   if(path==='/progress'&&method==='POST'){
    const b=await read(req),p=b?.payload,story=x=>typeof x==='string'&&/^card-[0-9]{2,5}$/.test(x);
    if(!object(b)||!UUID.test(b.id??'')||b.type!=='progress.merge'||!object(p)||!Array.isArray(p.solved)||p.solved.length>100||!p.solved.every(story)||!(p.last===null||story(p.last)))e(400,'Progresso inválido.');
    const [result]=await db`with receipt as (
      insert into fono_progress.receipts(owner,operation) select ${sub}::uuid,${b.id}::uuid where not exists(select 1 from fono_progress.erased where owner=${sub}::uuid)
      on conflict do nothing returning owner
    ) insert into fono_progress.records(owner,solved,last_story,revision)
      select owner,array(select distinct jsonb_array_elements_text(${JSON.stringify(p.solved)}::jsonb)),${p.last},1 from receipt
      on conflict(owner) do update set solved=array(select distinct unnest(fono_progress.records.solved||excluded.solved)),
      last_story=coalesce(excluded.last_story,fono_progress.records.last_story),revision=fono_progress.records.revision+1 returning owner`;
    if(!result){const [erased]=await db`select owner from fono_progress.erased where owner=${sub}::uuid`;if(erased)e(410,'Sincronização desativada para esta conta.');}
    return reply({id:b.id,accepted:true});
   }
   if(method==='POST'&&path==='/invite'){
    const [created]=await db`insert into fono_editor.invite_codes(owner)
      select id from neon_auth."user" where id=${sub}::uuid and "emailVerified" is true on conflict do nothing returning code::text`;
    const row=created||(await db`select i.code::text from fono_editor.invite_codes i join neon_auth."user" u on u.id=i.owner
      where u.id=${sub}::uuid and u."emailVerified" is true`)[0];
    if(!row)e(403,'Confirme o e-mail da conta antes de gerar um link.');
    return reply({url:origin+'/?convite='+row.code});
   }
   if(method==='POST'&&path==='/visit'){
    const body=await read(req);
    if(!object(body))e(400,'Registro inválido.');
    await db`insert into fono_editor.visits(user_id,day) select id,(now() at time zone 'America/Sao_Paulo')::date from neon_auth."user" where id=${sub}::uuid on conflict do nothing`;
    const clue=referrals?.read(body.invite);
    if(clue)await db`insert into fono_editor.referrals(referred,referrer)
      select u.id,i.owner from neon_auth."user" u join fono_editor.invite_codes i on i.code=${clue.code}::uuid
      where u.id=${sub}::uuid and u.id<>i.owner and u."emailVerified" is true
        and u."createdAt">=to_timestamp(${clue.time}::double precision/1000.0)
        and i.created_at<=to_timestamp(${clue.time}::double precision/1000.0)
      on conflict(referred) do nothing`;
    return new Response(null,{headers,status:204});
   }
   const [user]=await db`select id::text,email,"emailVerified" as verified from neon_auth."user" where id=${sub}::uuid`;
   const role=user?safeRole(user.email,author,reviewer,user.verified):null;
   if(!role)e(403,'Esta conta não tem acesso à Administração.');
   if(method==='GET'&&path==='/admin/me')return reply({role});
   if(method==='GET'&&path==='/admin/overview'){
    const [summary]=await db`select (select count(*)::int from neon_auth."user") as registered,
        (select count(*)::int from fono_editor.referrals) as invited_count,
        (select count(*)::int from fono_editor.visits where day=(now() at time zone 'America/Sao_Paulo')::date) as today_count,
        (now() at time zone 'America/Sao_Paulo')::date::text as today`;
    const list=await db`with recent as (
      select id,name,email,"emailVerified" as verified,image,"createdAt" as created_at
      from neon_auth."user" order by "createdAt" desc, id limit 200)
      select r.id::text,r.name,r.email,r.verified,r.image,r.created_at,
        coalesce(v.days,'[]'::json) as days,
        coalesce(w.total,0)::int as authored, coalesce(w.bytes,0)::int as editorial_bytes,
        (select count(*)::int from fono_editor.referrals where referrer=r.id) as invited,
        (select referrer::text from fono_editor.referrals where referred=r.id) as brought_by
      from recent r left join lateral (
        select json_agg(l.day::text order by l.day) as days from
         (select day from fono_editor.visits where user_id=r.id order by day desc limit 366) l
      ) v on true left join lateral (
        select count(*) as total,sum(octet_length(payload::text)) as bytes from fono_editor.releases where author=r.id
      ) w on true order by r.created_at desc,r.id`;
    const releases=await db`select id::text,title,status,kind,author::text,reviewer::text,created_at,reviewed_at,note
      from fono_editor.releases order by id desc limit 40`;
    const referrals=await db`select r.referrer::text,r.referred::text,r.recorded_at,a.name as referrer_name,b.name as referred_name
      from fono_editor.referrals r join neon_auth."user" a on a.id=r.referrer join neon_auth."user" b on b.id=r.referred
      order by r.recorded_at desc limit 100`;
    return reply({role,summary,users:list,releases,referrals});
   }
   if(method==='POST'&&path==='/admin/releases'){
    if(role!=='author')e(403,'Somente o autor envia alterações.');
    const b=await read(req);
    if(!object(b)||!cap(b.title,3,120)||!validPayload(b.payload))e(400,'Estrutura do acordeão inválida.');
    const [row]=await db`insert into fono_editor.releases(kind,title,payload,author) values
     ('story-accordion',${b.title.trim()},${JSON.stringify(b.payload)}::jsonb,${sub}::uuid)
     returning id::text,status`;
    return reply(row,201);
   }
   const m=/^\/admin\/releases\/([1-9][0-9]{0,17})(?:\/(approve|return))?$/.exec(path);
   if(m){
    if(method==='GET'&&!m[2]){
     const [row]=await db`select id::text,title,status,payload,created_at,note from fono_editor.releases where id=${m[1]}::bigint`;
     if(!row)e(404,'Alteração não encontrada.');
     return reply(row);
    }
    if(method==='POST'&&m[2]){
     if(role!=='reviewer')e(403,'Somente a revisora decide sobre a publicação.');
     const b=await read(req);
     if(!object(b)||(b.note!==undefined&&!cap(b.note,0,1200)))e(400,'Comentário inválido.');
     const status=m[2]==='approve'?'approved':'returned';
     const [row]=await db`update fono_editor.releases set status=${status},reviewer=${sub}::uuid,reviewed_at=clock_timestamp(),
         note=${String(b.note||'').trim()||null} where id=${m[1]}::bigint and status='new' and author<>${sub}::uuid
         returning id::text,status`;
     if(!row)e(409,'Essa alteração já foi revisada ou não pode ser aprovada por esta conta.');
     publicCache=undefined;
     return reply(row);
    }
   }
   e(404,'Recurso não encontrado.');
  }catch(error){if(error instanceof HttpError)return reply({error:error.message},error.status);
   log(error?.code??'unexpected');return reply({error:'Administração indisponível no momento.'},503);
  }
 }};
}
