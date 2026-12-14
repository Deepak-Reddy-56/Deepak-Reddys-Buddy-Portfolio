// Deterministic, browser-only teaching models. All records are synthetic.
// These functions illustrate selected repository rules, not complete backends.
export type Reservation={start:number;end:number;status:'RESERVED'|'PICKED_UP'|'CANCELLED'|'RETURNED'};
export function conflicts(start:number,end:number,bookings:Reservation[]){
 return bookings.some(b=>(b.status==='RESERVED'||b.status==='PICKED_UP')&&b.start<end&&b.end>start);
}
export function evidence(recalled:string[],canonical:string[],current:string){
 const known=new Set(canonical);
 return {linked:[...new Set(recalled.filter(c=>known.has(c)&&c!==current))].sort(),unlinked:[...new Set(recalled.filter(c=>!known.has(c)))].sort()};
}
export type LoginEvent={time:number;failed:boolean};
export function detect(events:LoginEvent[],now:number){
 const failed=events.filter(e=>e.failed&&e.time>=now-300&&e.time<=now).length;
 const recent=events.filter(e=>e.time>=now-60&&e.time<=now).length;
 return {failed,recent,rule:failed>=5?'Brute force':recent>=15?'High frequency':null};
}
// Selected local heuristic categories from script.js; no model or URL fetching.
const urgency=['urgent','immediately','now','asap','act now','final notice','last warning','suspend','suspended','verify now','limited time','expires','deadline'];
const credentials=['password','passcode','otp','one-time','one time','2fa','verification code','login','log in','sign in','credentials','account details'];
const money=['gift card','crypto','bitcoin','wire','bank transfer','western union','payment','invoice','refund','prize','lottery','cash','paypal','phonepe','gpay'];
export function signals(message:string){
 const lower=message.toLowerCase();
 return [{name:'Urgency cues',points:Math.min(urgency.filter(v=>lower.includes(v)).length*5,40)},{name:'Credential cues',points:Math.min(credentials.filter(v=>lower.includes(v)).length*5,30)},{name:'Payment cues',points:Math.min(money.filter(v=>lower.includes(v)).length*5,50)},{name:'Exclamation marks',points:Math.min((message.match(/!/g)||[]).length*2,20)}];
}
export function distanceMatrix(a:string,b:string){
 const d=Array.from({length:a.length+1},()=>Array<number>(b.length+1).fill(0));
 for(let i=0;i<=a.length;i++)d[i][0]=i;
 for(let j=0;j<=b.length;j++)d[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+Number(a[i-1]!==b[j-1]));
 return d;
}
export function priceOrder(quantity:number,inStock:boolean,authenticated:boolean){
 if(!authenticated)return {ok:false,reason:'Authentication required.',total:0};
 if(!inStock)return {ok:false,reason:'Product is out of stock.',total:0};
 if(!Number.isInteger(quantity)||quantity<1)return {ok:false,reason:'Invalid demo quantity.',total:0};
 // Synthetic catalog: 80 less 25% plus the route's shipping charge of 5.
 return {ok:true,reason:'Catalog price used. Client price ignored.',total:60*quantity+5};
}
