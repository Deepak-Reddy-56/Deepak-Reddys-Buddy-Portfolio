import {useState,cloneElement,type ReactNode,type ReactElement} from 'react';
import type {Project} from '../../content/projects';
import type {CaseStudy} from '../../content/caseStudies';
import {conflicts,evidence,nearestEligibleRider,signals,distanceMatrix,priceOrder,type Reservation,type DispatchRider} from './experimentRules';
import s from './ProjectXRay.module.css';
import l from './ProjectExperiment.module.css';

type Inspect=(id:string)=>void;
type Props={project:Project;study:CaseStudy;onInspect:Inspect};
const textHour=(h:number)=>String(h).padStart(2,'0')+':00';
function Shell({title,description,children,reset,note,source}:{title:string;description:string;children:ReactNode;reset:()=>void;note:string;source:string}){
 return <section className={s.lab} aria-label="Project experiment"><div className={s.labHead}><div><span className={s.mono}>EXPERIMENT / LOCAL MODEL</span><h3>{title}</h3><p>{description}</p></div><button type="button" className={s.button} onClick={reset}>Reset experiment</button></div>{children}<p className={s.note}>{note} <a href={source} target="_blank" rel="noopener noreferrer">Inspect implementation ↗</a></p></section>;
}
function Result({title,children}:{title:string;children:ReactNode}){
 return <div className={s.terminal} aria-live="polite"><div className={s.termHead}><span>{title}</span><span>LOCAL MODEL</span></div>{children}</div>;
}
function Line({name,value}:{name:string;value:ReactNode}){return <div className={s.log}><span>{name}</span><strong>{value}</strong></div>}
function Field({name,children}:{name:string;children:ReactElement<{'aria-label'?:string}>}){return <label>{name}{cloneElement(children,{'aria-label':name})}</label>}
function Booking({project,study,onInspect}:Props){
 const [bookings,setBookings]=useState<Reservation[]>([{start:10,end:13,status:'RESERVED'}]);
 const [start,setStart]=useState(11),[end,setEnd]=useState(14),[result,setResult]=useState('Select a pickup and return interval.');
 const invalid=start>=end,blocked=!invalid&&conflicts(start,end,bookings);
 const reserve=()=>{if(invalid)setResult('INVALID WINDOW / pickup must precede return');else if(blocked)setResult('SOLD_OUT / overlapping active reservation');else{setBookings(b=>[...b,{start,end,status:'RESERVED'}]);setResult('RESERVED / new interval committed');}onInspect('rules');};
 return <Shell title="Reserve a vehicle." description="Choose a time window. Try overlapping the existing reservation, then book a non-overlapping interval." reset={()=>{setBookings([{start:10,end:13,status:'RESERVED'}]);setStart(11);setEnd(14);setResult('Select a pickup and return interval.');}} note="Illustrative single-vehicle availability check, based on the server’s strict interval overlap and active-status filter. This does not model concurrent database writes." source={project.repo+'/blob/'+study.branch+'/backend/server_v2.js'}>
  <div className={l.hours}><div className={l.hourLabels}>{Array.from({length:10},(_,i)=><span key={i}>{i+8}</span>)}</div><div className={l.track} aria-label="Existing reservations">{Array.from({length:10},(_,i)=><i key={i} data-active={conflicts(i+8,i+9,bookings)}/>)}</div><div className={l.track} aria-label="Requested reservation">{Array.from({length:10},(_,i)=><i key={i} data-request={i+8>=start&&i+8<end}/>)}</div><div className={l.legend}>Solid = reserved · Outline = requested · Demo day, 08:00–18:00</div></div>
  <div className={s.labGrid}><div className={s.inputs}><Field name="Pickup"><select value={start} onChange={e=>setStart(+e.target.value)}>{Array.from({length:10},(_,i)=><option key={i} value={i+8}>{textHour(i+8)}</option>)}</select></Field><Field name="Return"><select value={end} onChange={e=>setEnd(+e.target.value)}>{Array.from({length:10},(_,i)=><option key={i} value={i+9}>{textHour(i+9)}</option>)}</select></Field><button className={s.execute} type="button" onClick={reserve}>Reserve vehicle <span>↗</span></button></div><Result title="AVAILABILITY / BOOKING"><Line name="Proposed interval" value={textHour(start)+' – '+textHour(end)}/><Line name="Overlap check" value={invalid?'Invalid':blocked?'Conflict':'Available'}/><Line name="Response" value={result}/>{bookings.map((b,i)=><Line key={i} name={'Booking '+(i+1)} value={textHour(b.start)+' – '+textHour(b.end)}/>)}</Result></div>
 </Shell>;
}
const known=['LOT-DEMO-01','LOT-DEMO-02','LOT-DEMO-03'];
const candidates=[...known,'LOT-UNLINKED-99'];
function Memory({project,study,onInspect}:Props){
 const [chosen,setChosen]=useState<string[]>([known[0],known[1],candidates[3]]);
 const [checked,setChecked]=useState(false);
 const report=evidence(chosen,known,known[0]);
 return <Shell title="Validate recalled evidence." description="Select memory references. Canonical SQL must confirm them before they can become historical evidence." reset={()=>{setChosen([known[0],known[1],candidates[3]]);setChecked(false);}} note="Synthetic case codes demonstrate the documented evidence boundary: recalled but unlinked codes cannot be cited, and the current case is excluded from historical evidence. No Hindsight service is called." source={project.repo+'/blob/'+study.branch+'/backend/app/services/investigation_service.py'}>
  <div className={s.labGrid+' '+l.space}><div className={s.inputs}><div className={s.component}><span className={s.mono}>CANONICAL CURRENT CASE</span><strong>{known[0]}</strong><small>Manufacturing defect / synthetic</small></div>{candidates.map(id=><label key={id} className={l.check}><input type="checkbox" checked={chosen.includes(id)} onChange={e=>{setChosen(v=>e.target.checked?[...v,id]:v.filter(x=>x!==id));setChecked(false);}}/>{id}</label>)}<button type="button" className={s.execute} onClick={()=>{setChecked(true);onInspect('db');}}>Validate evidence <span>↗</span></button></div><Result title="EVIDENCE PACKET">{checked?<><Line name="Historical evidence" value={report.linked.join(', ')||'None'}/><Line name="Unlinked / excluded" value={report.unlinked.join(', ')||'None'}/><Line name="Current case" value={chosen.includes(known[0])?'Excluded from historical evidence':'Not recalled'}/><Line name="Decision authority" value="Human review required"/></>:<Line name="Ready" value="Select candidate references and validate."/>}</Result></div>
 </Shell>;
}
const demoRiders:DispatchRider[]=[
 {id:'Rider A',distance:.3,online:true,active:2,pending:0,capacity:2},
 {id:'Rider B',distance:.8,online:true,active:0,pending:0,capacity:2},
 {id:'Rider C',distance:1.2,online:false,active:0,pending:0,capacity:2},
];
function Dispatch({project,study,onInspect}:Props){
 const [riders,setRiders]=useState(demoRiders);
 const [result,setResult]=useState('Ready to dispatch a new synthetic order.');
 const candidate=nearestEligibleRider(riders);
 const pending=riders.find(r=>r.pending>0&&r.online);
 const reserve=()=>{
  if(!candidate){setResult('No eligible rider / retry later');onInspect('outbox');return;}
  setRiders(v=>v.map(r=>r.id===candidate.id?{...r,pending:r.pending+1}:r));
  setResult('OFFER RESERVED / '+candidate.id);onInspect('dispatch');
 };
 const accept=()=>{
  if(!pending)return;
  setRiders(v=>v.map(r=>r.id===pending.id?{...r,pending:r.pending-1,active:r.active+1}:r));
  setResult('ASSIGNED / '+pending.id);onInspect('db');
 };
 return <Shell title="Dispatch an order." description="The closest rider may be full or offline. Reserve offers for the nearest eligible rider and watch pending reservations consume capacity before acceptance." reset={()=>{setRiders(demoRiders);setResult('Ready to dispatch a new synthetic order.');}} note="Illustrative nearest-first model with synthetic riders and distances. The actual service also uses database transactions, row locks, expiry, route batching and surge policies; this browser exercise does not test concurrent writes or contact the backend." source={project.repo+'/blob/'+study.branch+'/src/modules/dispatch/dispatchOfferService.ts'}>
  <div className={l.metrics}>{riders.map(r=><div key={r.id}><span>{r.id} · {r.distance} km</span><strong>{r.active+r.pending} / {r.capacity}</strong><div className={l.meter}><i style={{width:(r.active+r.pending)/r.capacity*100+'%'}}/></div><small>{r.active} active · {r.pending} pending</small><label className={l.check}><input type="checkbox" checked={r.online} onChange={e=>{const online=e.target.checked;setRiders(v=>v.map(x=>x.id===r.id?{...x,online}:x));setResult('Presence updated / '+r.id);onInspect('redis');}}/>Online</label></div>)}</div>
  <div className={s.labGrid+' '+l.space}><div className={s.inputs}><button type="button" className={s.execute} onClick={reserve}>Reserve next offer <span>↗</span></button><button type="button" className={s.button} disabled={!pending} onClick={accept}>Accept an online rider’s offer</button></div><Result title="DISPATCH / CAPACITY"><Line name="Next eligible rider" value={candidate?candidate.id+' · '+candidate.distance+' km':'None'}/><Line name="Pending offers" value={riders.reduce((sum,r)=>sum+r.pending,0)}/><Line name="Active deliveries" value={riders.reduce((sum,r)=>sum+r.active,0)}/><Line name="Latest result" value={result}/></Result></div>
 </Shell>;
}
function Phishing({project,study,onInspect}:Props){
 const initial='Please review the invoice when convenient.';
 const [message,setMessage]=useState(initial),[report,setReport]=useState<ReturnType<typeof signals>|null>(null);
 const total=report?.reduce((sum,r)=>sum+r.points,0)??0;
 return <Shell title="Inspect a message." description="Change a synthetic message and see how selected local heuristic categories contribute to its score." reset={()=>{setMessage(initial);setReport(null);}} note="Selected scoring categories are adapted from script.js. This is a partial heuristic score, not the full risk rating; URL checks, brand checks and optional Gemini analysis are intentionally omitted. No message leaves the browser." source={project.repo+'/blob/'+study.branch+'/script.js'}>
 <div className={s.labGrid+' '+l.space}><div className={s.inputs}><Field name="Example message"><textarea value={message} maxLength={600} rows={5} onChange={e=>{setMessage(e.target.value);setReport(null);}}/></Field><button type="button" className={s.button} onClick={()=>{setMessage('URGENT! Verify your account now. Do not share your password or OTP.');setReport(null);}}>Load cue-rich sample</button><button type="button" className={s.execute} onClick={()=>{setReport(signals(message));onInspect('local');}}>Analyze message <span>↗</span></button></div><Result title="LOCAL HEURISTICS">{report?<><Line name="Partial score" value={total}/>{report.map(r=><Line key={r.name} name={r.name} value={'+'+r.points}/>)}</>:<Line name="Ready" value="Analyze a sample to view score contributions."/>}</Result></div>
 </Shell>;
}
function Campus({project,study,onInspect}:Props){
 const [input,setInput]=useState('evnts'),[target,setTarget]=useState('events');
 const a=input.toLowerCase(),b=target.toLowerCase(),matrix=distanceMatrix(a,b),dist=matrix[a.length][b.length];
 return <Shell title="Explore edit distance." description="Type a misspelled command. The dynamic programming matrix updates as you type." reset={()=>{setInput('evnts');setTarget('events');}} note="Levenshtein distance uses the same insertion, deletion and substitution recurrence as src/algorithms.py. This demonstrates the matching algorithm, not the complete intent dispatcher." source={project.repo+'/blob/'+study.branch+'/src/algorithms.py'}>
 <div className={s.labGrid+' '+l.space}><div className={s.inputs}><Field name="Input command"><input value={input} maxLength={12} onChange={e=>{setInput(e.target.value);onInspect('algo');}}/></Field><Field name="Compare with"><select value={target} onChange={e=>{setTarget(e.target.value);onInspect('algo');}}>{['events','fees','schedule','map','students'].map(v=><option key={v}>{v}</option>)}</select></Field><div className={s.component}><span className={s.mono}>MINIMUM EDITS</span><strong>{dist}</strong><small>Insertions, deletions or substitutions</small></div></div><div className={l.matrixWrap}><table className={l.matrix} aria-label="Levenshtein distance matrix"><thead><tr><th></th><th>∅</th>{Array.from(b).map((ch,j)=><th key={j}>{ch}</th>)}</tr></thead><tbody>{matrix.map((row,i)=><tr key={i}><th>{i===0?'∅':a[i-1]}</th>{row.map((v,j)=><td key={j} data-final={i===a.length&&j===b.length}>{v}</td>)}</tr>)}</tbody></table></div></div>
 </Shell>;
}
function Store({project,study,onInspect}:Props){
 const [quantity,setQuantity]=useState(2),[client,setClient]=useState(10),[stock,setStock]=useState(true),[auth,setAuth]=useState(true),[result,setResult]=useState<ReturnType<typeof priceOrder>|null>(null);
 const clear=()=>setResult(null);
 return <Shell title="Validate the checkout." description="Edit the client’s submitted price. The server calculates the order total using its own catalog, not the browser’s price." reset={()=>{setQuantity(2);setClient(10);setStock(true);setAuth(true);clear();}} note="Synthetic product price 80, 25% discount and shipping 5 illustrate the route’s price, stock and authorization checks. Currency units are illustrative; no real order is created." source={project.repo+'/blob/'+study.branch+'/app/api/place-order/route.ts'}>
 <div className={s.labGrid+' '+l.space}><div className={s.inputs}><div className={s.component}><span className={s.mono}>SERVER CATALOG / DEMO ITEM</span><strong>80 → 60</strong><small>25% discount · shipping 5</small></div><Field name="Quantity"><input type="number" min="1" max="20" value={quantity} onChange={e=>{setQuantity(Math.max(1,Math.min(20,Math.floor(+e.target.value)||1)));clear();}}/></Field><Field name="Client-submitted unit price"><input type="number" min="0" max="9999" value={client} onChange={e=>{setClient(Math.max(0,Math.min(9999,+e.target.value||0)));clear();}}/></Field><label className={l.check}><input type="checkbox" checked={auth} onChange={e=>{setAuth(e.target.checked);clear();}}/>Authenticated</label><label className={l.check}><input type="checkbox" checked={stock} onChange={e=>{setStock(e.target.checked);clear();}}/>In stock</label><button type="button" className={s.execute} onClick={()=>{const r=priceOrder(quantity,stock,auth);setResult(r);onInspect(!auth?'auth':r.ok?'db':'api');}}>Submit demo order <span>↗</span></button></div><Result title="SERVER RESPONSE"><Line name="Client claims subtotal" value={client*quantity}/>{result?<><Line name="Validation" value={result.ok?'ACCEPTED':'REJECTED'}/><Line name="Decision" value={result.reason}/>{result.ok&&<Line name="Authoritative total" value={result.total}/>}</>:<Line name="Awaiting request" value="Submit demo order"/>}</Result></div>
 </Shell>;
}
const experiments:Record<string,(p:Props)=>ReactNode>={'vroom':Booking,'lotlens':Memory,'tomato-dispatch':Dispatch,'phishing-shield':Phishing,'campuscopilot':Campus,'clara-co':Store};
export function ProjectExperiment(props:Props){const Experiment=experiments[props.project.slug];return Experiment?<Experiment {...props}/>:null;}
