import { HttpError } from './async.js?v=56';
var base='https://ep-purple-hill-bd430ntu.neonauth.c-8.us-east-2.aws.neon.tech/fonomundi/auth';
var clientPromise;
export function client(){return clientPromise||(clientPromise=import('https://esm.sh/@neon/auth@0.8.2?bundle').then(function(m){return m.createAuthClient(base);}).catch(function(e){clientPromise=null;throw e;}));}
export async function request(path,body){var options={credentials:'include',cache:'no-store'};if(body!==undefined){options.method='POST';options.headers={'Content-Type':'application/json'};options.body=JSON.stringify(body);}var res=await fetch(base+path,options);if(!res.ok)throw new HttpError('Auth '+res.status,res.status);return res.json();}
