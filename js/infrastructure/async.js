export async function withDisabled(control,operation,onError){
 control.disabled=true;
 try{return await operation();}
 catch(error){onError(error);}
 finally{control.disabled=false;}
}
export class HttpError extends Error{
 constructor(message,status){super(message);this.name='HttpError';this.status=status;}
}
