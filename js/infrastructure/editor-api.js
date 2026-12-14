const endpoint='https://br-lively-firefly-bdrdrh9h-editor.compute.c-8.us-east-2.aws.neon.tech';
export async function editorRequest(token,path,body,publicRoute=false){
 const opt={credentials:'omit',cache:'no-store',headers:{accept:'application/json'}};
 if(!publicRoute){if(!token)throw Error('Entre novamente na sua conta.');opt.headers.authorization='Bearer '+token;}
 if(body!==undefined){opt.method='POST';opt.headers['content-type']='application/json';opt.body=JSON.stringify(body);}
 const res=await fetch(endpoint+path,opt);
 if(res.status===204)return null;
 const v=await res.json();
 if(!res.ok){const e=Error(v.error||'Não foi possível acessar.');e.status=res.status;throw e;}
 return v;
}
