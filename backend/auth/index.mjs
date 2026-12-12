const base="https://ep-purple-hill-bd430ntu.neonauth.c-8.us-east-2.aws.neon.tech/fonomundi/auth";
const origin="https://fonomundi.com", host="https://auth.fonomundi.com";
const routes=new Map([["/get-session","GET"],["/sign-in/social","POST"],["/sign-in/magic-link","POST"],["/sign-out","POST"],["/callback/google","GET"],["/magic-link/verify","GET"]]);
export default {async fetch(req){
 const u=new URL(req.url), o=req.headers.get("origin");
 const headers=new Headers({"Cache-Control":"no-store","Vary":"Origin","X-Content-Type-Options":"nosniff"});
 if(o===origin){headers.set("Access-Control-Allow-Origin",origin);headers.set("Access-Control-Allow-Credentials","true");headers.set("Access-Control-Allow-Methods","GET, POST, OPTIONS");headers.set("Access-Control-Allow-Headers","Content-Type");}
 if(u.pathname==="/health")return Response.json({ok:true,service:"fonomundi-auth"},{headers});
 if(req.method==="OPTIONS")return new Response(null,{status:o===origin?204:403,headers});
 if(routes.get(u.pathname)!==req.method)return new Response("Not found",{status:404,headers});
 if((req.method==="POST"||u.pathname==="/get-session")&&o!==origin)return new Response("Forbidden",{status:403,headers});
 const h=new Headers({"accept":"application/json","origin":origin,"x-forwarded-host":"auth.fonomundi.com","x-forwarded-proto":"https"});
 if(req.headers.has("cookie"))h.set("cookie",req.headers.get("cookie"));
 let body;
 if(req.method==="POST"){try{const data=await req.json();if(u.pathname==="/sign-in/social"){body=JSON.stringify({provider:"google",callbackURL:origin+"/"});}else if(u.pathname==="/sign-in/magic-link"){if(typeof data.email!=="string"||data.email.length>254)return new Response("Invalid email",{status:400,headers});body=JSON.stringify({email:data.email,callbackURL:origin+"/"});}else body="{}";h.set("content-type","application/json");}catch{return new Response("Invalid request",{status:400,headers});}}
 try{const r=await fetch(base+u.pathname+u.search,{method:req.method,headers:h,body,redirect:"manual"});
 for(const c of r.headers.getSetCookie())headers.append("Set-Cookie",c.replace(/;\s*Domain=[^;]*/ig,"").replace(/;\s*Path=[^;]*/ig,"; Path=/"));
 const loc=r.headers.get("location");if(loc){const target=new URL(loc,base);if(target.origin===new URL(base).origin&&target.pathname.startsWith(new URL(base).pathname+"/"))headers.set("Location",host+target.pathname.slice(new URL(base).pathname.length)+target.search);else if(target.origin===origin||target.origin==="https://accounts.google.com")headers.set("Location",target.href);else return new Response("Unexpected redirect",{status:502,headers});}
 headers.set("Content-Type",r.headers.get("content-type")||"application/json");
 return new Response(r.body,{status:r.status,headers});
 }catch{return new Response("Authentication service unavailable",{status:502,headers});}
}};