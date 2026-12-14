export function streak(days,today){
 const ordered=[...new Set(days||[])].sort(),set=new Set(ordered);
 const date=d=>Date.parse(d+'T00:00:00Z'), toIso=v=>new Date(v).toISOString().slice(0,10), step=86400000;
 let sum=0,best=0,prev;for(const d of ordered){const v=date(d);sum=v-prev===step?sum+1:1;best=Math.max(best,sum);prev=v;}
 let current=0, x=date(today);if(!set.has(today))x-=step;while(Number.isFinite(x)&&set.has(toIso(x))){current++;x-=step;}
 return {current,best,total:ordered.length,last:ordered.at(-1)||null,ordered};
}
