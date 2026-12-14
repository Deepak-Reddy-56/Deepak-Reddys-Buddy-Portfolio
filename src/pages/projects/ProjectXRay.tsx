import {useState,useRef,useId,useEffect,type PointerEvent,type KeyboardEvent} from 'react';
import type {Project} from '../../content/projects';
import type {CaseStudy} from '../../content/caseStudies';
import {actions,roles,stages,initialModel,attempt,type Role,type Action,type Result} from './bmsLab';
import page from './CaseStudyPage.module.css';
import s from './ProjectXRay.module.css';

type V={x:number;y:number;z:number};
type P={x:number;y:number};
const planes=[
 {name:'Interface',sub:'React / Vite',ids:['ui']},
 {name:'Application',sub:'Node.js / Fabric CLI',ids:['api','gateway']},
 {name:'Execution',sub:'Smart contract',ids:['contract']},
 {name:'Persistence',sub:'MongoDB / Fabric',ids:['mongo','ledger']},
];
const positions:Record<string,{x:number;y:number;w:number;d:number;h:number;layer:number}> = {
 ui:{x:0,y:0,w:130,d:78,h:38,layer:0},
 api:{x:-106,y:-10,w:100,d:70,h:40,layer:1},
 gateway:{x:108,y:8,w:102,d:70,h:40,layer:1},
 contract:{x:30,y:0,w:125,d:80,h:42,layer:2},
 mongo:{x:-106,y:-12,w:104,d:78,h:42,layer:3},
 ledger:{x:108,y:10,w:106,d:76,h:42,layer:3},
};
const short:Record<string,string>={ui:'React UI',api:'HTTP API',gateway:'Fabric gateway',contract:'Chaincode',mongo:'MongoDB',ledger:'Fabric ledger'};
const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
const pin='5f2c785d4e9d5cc907a6dd7bf954084160aa065a';
const label=(v:string)=>v.charAt(0).toUpperCase()+v.slice(1).toLowerCase();
export function ProjectXRay({project,study,onMap}:{project:Project;study:CaseStudy;onMap:()=>void}){
 const uid=useId().replace(/:/g,'');
 const [angle,setAngle]=useState(-28);
 const [spread,setSpread]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches?68:0);
 const [revealing,setRevealing]=useState(false);
 const [revealProgress,setRevealProgress]=useState<number|null>(null);
 const sceneRef=useRef<SVGSVGElement>(null);
 const animation=useRef(0);
 const started=useRef(false);
 const spreadRef=useRef(spread);
 spreadRef.current=spread;
 // The initial reveal runs only once per mount, when the model is actually
 // visible. Direct interaction immediately takes ownership of its geometry.
 const stopAnimation=()=>{
  started.current=true;
  cancelAnimationFrame(animation.current);
  animation.current=0;
  setRevealing(false);
  setRevealProgress(null);
 };
 const animateSpread=(target:number,intro=false)=>{
  stopAnimation();
  const from=spreadRef.current;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||from===target){
   setSpread(target);return;
  }
  let first:number|null=null;
  setRevealing(true);
  const duration=intro?1650:650;
  const frame=(now:number)=>{
   first??=now;
   const progress=Math.min(1,(now-first)/duration);
   const ease=progress*progress*(3-2*progress);
   setSpread(from+(target-from)*ease);
   if(intro)setRevealProgress(progress);
   if(progress<1)animation.current=requestAnimationFrame(frame);
   else{animation.current=0;setSpread(target);setRevealing(false);setRevealProgress(null);}
  };
  animation.current=requestAnimationFrame(frame);
 };
 useEffect(()=>{
  const scene=sceneRef.current;if(!scene)return;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduce=()=>{if(motion.matches){stopAnimation();setSpread(68);}};
  motion.addEventListener('change',reduce);
  let observer:IntersectionObserver|undefined;
  if(motion.matches){started.current=true;setSpread(68);}
  else if(typeof IntersectionObserver==='undefined'){started.current=true;setSpread(68);}
  else{
   observer=new IntersectionObserver(entries=>{
    if(started.current||!entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.28))return;
    observer?.disconnect();
    animateSpread(68,true);
   },{threshold:[.28]});
   observer.observe(scene);
  }
  return()=>{observer?.disconnect();motion.removeEventListener('change',reduce);cancelAnimationFrame(animation.current);};
 },[]);
 const [selected,setSelected]=useState('contract');
 const [isolated,setIsolated]=useState(false);
 const [role,setRole]=useState<Role>('certifier');
 const [action,setAction]=useState<Action>('certify');
 const [assembler,setAssembler]=useState('assembler1');
 const [recipient,setRecipient]=useState('assembler1');
 const [model,setModel]=useState(initialModel);
 const [result,setResult]=useState<Result|null>(null);
 const [activity,setActivity]=useState(0);
 const gesture=useRef<{id:number;x:number;y:number;angle:number;moving:boolean}|null>(null);
 const suppress=useRef(false);
 const gap=49+spread*.97;
 const theta=angle*Math.PI/180;
 const zoom=Math.min(.96,510/(gap*3+200));
 const z=(layer:number)=>{
  if(revealProgress===null)return (1.5-layer)*gap;
  // Stagger the separation of the outer and inner plates without changing
  // the final model. The stagger is deliberately short to avoid crossing.
  const delay=[0,.12,.18,.08][layer];
  const t=clamp((revealProgress-delay)/(1-delay),0,1);
  const eased=t*t*(3-2*t);
  return (1.5-layer)*(49+68*.97*eased);
 };
 const projectPoint=(v:V):P=>{
   const x=v.x*Math.cos(theta)-v.y*Math.sin(theta),depth=v.x*Math.sin(theta)+v.y*Math.cos(theta);
   return{x:380+x*zoom,y:282+(depth*.42-v.z)*zoom};
 };
 const coords=(vs:V[])=>vs.map(v=>{const p=projectPoint(v);return p.x+','+p.y;}).join(' ');
 const slab=(x:number,y:number,zz:number,w:number,d:number)=>[
  {x:x-w/2,y:y-d/2,z:zz},{x:x+w/2,y:y-d/2,z:zz},{x:x+w/2,y:y+d/2,z:zz},{x:x-w/2,y:y+d/2,z:zz}
 ];
 const solid=(x:number,y:number,zz:number,w:number,d:number,h:number,active=false,board=false)=>{
  const base=slab(x,y,zz,w,d),top=slab(x,y,zz+h,w,d);
  // The front-facing edges change with azimuth. Draw the two visible sides and then the top.
  const sides=angle<0?[[0,3],[3,2]]:[[1,2],[2,3]];
  return <g stroke={active?'#161616':'#969696'} strokeWidth={board?.85:1} strokeLinejoin="round">
    {sides.map(([a,b],i)=><polygon key={i} points={coords([base[a],base[b],top[b],top[a]])} fill={active?i?'#282828':'#4b4b4b':board?i?'#d4d4d4':'#e8e8e8':i?'#a9a9a9':'#c5c5c5'}/>)}
    <polygon points={coords(top)} fill={active?'#414141':board?'#fafafa':'#e9e9e9'}/>
  </g>;
 };
 const node=study.nodes.find(n=>n.id===selected)!;
 const layer=positions[selected].layer;
 const inspect=(id:string)=>{if(revealing||!started.current)stopAnimation();setSelected(id);};
 const start=(e:PointerEvent<SVGSVGElement>)=>{if(e.button!==0)return;suppress.current=false;gesture.current={id:e.pointerId,x:e.clientX,y:e.clientY,angle,moving:false};};
 const move=(e:PointerEvent<SVGSVGElement>)=>{const g=gesture.current;if(!g||g.id!==e.pointerId)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(!g.moving&&Math.abs(dx)>6&&Math.abs(dx)>Math.abs(dy)){g.moving=true;suppress.current=true;e.currentTarget.setPointerCapture(e.pointerId);}
  if(g.moving){if(revealing||!started.current)stopAnimation();setAngle(clamp(g.angle+dx*.32,-65,65));}
 };
 const end=(e:PointerEvent<SVGSVGElement>)=>{if(gesture.current?.id===e.pointerId)gesture.current=null;};
 const keySelect=(e:KeyboardEvent<SVGGElement>,id:string)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();inspect(id);}};
 const run=()=>{if(revealing||!started.current)stopAnimation();const r=attempt(model,role,action,assembler,recipient);setResult(r);setModel(r.model);setActivity(a=>a+1);setSelected(r.write?'ledger':r.ok?'ledger':'contract');};
 const reset=()=>{setModel(initialModel());setResult(null);setActivity(0);setRole('certifier');setAction('certify');setAssembler('assembler1');setRecipient('assembler1');setSelected('contract');};
 const selectedRelated=new Set(study.edges.filter(e=>e.from===selected||e.to===selected).flatMap(e=>[e.from,e.to]));
 const source=project.repo+'/blob/'+pin+'/'+node.path;
 return <section id="architecture" className={page.architecture} aria-labelledby="xray-title">
  <p className={page.eyebrow}>03 / System design</p>
  <h2 id="xray-title">Project X-Ray.</h2>
  <p className={page.sectionIntro}>Pull the system apart. Rotate its layers, inspect the services, then try an actual lifecycle rule in the browser-side laboratory.</p>
  <div className={s.shell}>
   <div className={s.top}><div><span className={s.mono}>BMS / 01</span><strong>Exploded system model</strong></div><button type="button" onClick={onMap} className={s.button}>Technical map ↗</button></div>
   <div className={s.work}>
    <div className={s.visual}>
     <div className={s.sceneTop}><span>ORTHOGRAPHIC / 4 LAYERS</span><span>{revealing?'SEPARATING LAYERS…':'DRAG TO ROTATE'}</span></div>
     <svg ref={sceneRef} data-revealing={revealing||undefined} viewBox="0 0 760 565" className={s.scene} role="group" aria-label="Rotatable exploded architecture" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onPointerLeave={e=>{if(!gesture.current?.moving)end(e);}} onLostPointerCapture={end}
      onClickCapture={e=>{if(suppress.current&&e.detail>0){e.stopPropagation();suppress.current=false;}}}>
      <defs><pattern id={uid+'grid'} width="23" height="23" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".75" fill="#c8c8c8"/></pattern></defs>
      <rect width="760" height="565" fill={'url(#'+uid+'grid)'}/>
      {study.edges.map(e=>{const a=positions[e.from],b=positions[e.to],p=projectPoint({x:a.x,y:a.y,z:z(a.layer)+a.h/2}),q=projectPoint({x:b.x,y:b.y,z:z(b.layer)+b.h/2});
        return <path key={e.from+e.to} d={'M'+p.x+' '+p.y+' L'+p.x+' '+((p.y+q.y)/2)+' L'+q.x+' '+((p.y+q.y)/2)+' L'+q.x+' '+q.y} stroke={selectedRelated.has(e.from)&&selectedRelated.has(e.to)?'#333':'#b0b0b0'} strokeWidth="1.5" strokeDasharray="4 5" fill="none" opacity={(isolated?.28:1)*(revealProgress===null?1:clamp((revealProgress-.28)/.45,0,1))}/>;
      })}
      {[3,2,1,0].map(i=>{
        const opacity=isolated&&layer!==i?.13:1,zz=z(i);
        const anchor=projectPoint({x:-242,y:112,z:zz});
        return <g key={i} opacity={opacity}>
          {solid(0,0,zz-8,462,214,8,false,true)}
          <text x={anchor.x-7} y={anchor.y+16} textAnchor="end" fontSize="11" fontFamily="monospace" fill="#444" opacity={revealProgress===null?1:clamp((revealProgress-.23-i*.08)/.35,0,1)}>0{i+1}</text>
          {planes[i].ids.slice().sort((a,b)=>{const p=positions[a],q=positions[b];return p.x*Math.sin(theta)+p.y*Math.cos(theta)-q.x*Math.sin(theta)-q.y*Math.cos(theta)}).map(id=>{
           const p=positions[id],active=id===selected,c=projectPoint({x:p.x,y:p.y,z:zz+p.h});
           return <g key={id} role="button" tabIndex={0} aria-label={'Inspect '+study.nodes.find(n=>n.id===id)!.title+' in X-Ray'} aria-pressed={active} className={s.part}
            onClick={()=>inspect(id)} onKeyDown={e=>keySelect(e,id)}>
             {solid(p.x,p.y,zz,p.w,p.d,p.h,active)}
             <rect x={c.x-62} y={c.y-12} width="124" height="24" rx="4" fill={active?'#111':'#fff'} stroke={active?'#111':'#bdbdbd'}/>
             <text x={c.x} y={c.y+4} fontSize="12" textAnchor="middle" fontWeight="500" fill={active?'white':'#222'}>{short[id]}</text>
           </g>;
          })}
        </g>;
      })}
     </svg>
     <div className={s.sliders}>
      <label><span>Layer separation <output>{Math.round(spread)}%</output></span><input aria-label="Layer separation" type="range" min="0" max="100" value={spread} onChange={e=>{stopAnimation();setSpread(+e.target.value);}}/></label>
      <label><span>Rotation <output>{angle.toFixed(0)}°</output></span><input aria-label="Rotation" type="range" min="-65" max="65" value={angle} onChange={e=>{stopAnimation();setAngle(+e.target.value);}}/></label>
      <div className={s.viewButtons}><button type="button" onClick={()=>animateSpread(spread>34?0:68)} className={s.button}>{spread>34?'Assemble':'Explode'}</button><button type="button" onClick={()=>{stopAnimation();setAngle(-28);setSpread(68);setIsolated(false);}} className={s.button}>Reset view</button></div>
     </div>
    </div>
    <aside className={s.inspector} aria-label="X-Ray component inspector">
      <span className={s.mono}>LAYER 0{layer+1} / {planes[layer].name}</span>
      <h3>{node.title}</h3><p className={s.sub}>{node.layer}</p><p>{node.detail}</p>
      <a href={source} target="_blank" rel="noopener noreferrer" className={s.source}>Inspect source ↗<small>{node.path}</small></a>
      <div className={s.parts}>{planes.map((p,i)=><div key={p.name}><span className={s.mono}>0{i+1} / {p.name}</span>{p.ids.map(id=><button type="button" key={id} onClick={()=>inspect(id)} aria-pressed={selected===id}>{short[id]} <span>↗</span></button>)}</div>)}</div>
      <button type="button" className={s.button} aria-pressed={isolated} onClick={()=>{stopAnimation();setIsolated(v=>!v);}}>{isolated?'Show all layers':'Isolate selected layer'}</button>
    </aside>
   </div>
   <div className={s.lab}>
    <div className={s.labHead}><div><span className={s.mono}>EXPERIMENT / STATE MACHINE</span><h3>Operate the component.</h3><p>Try an out-of-order action, switch roles, or assign custody to a different assembler.</p></div><button type="button" className={s.button} onClick={reset}>Reset experiment</button></div>
    <div className={s.stageLine} aria-label="Component lifecycle">{stages.map((stage,i)=><div key={stage} data-complete={i<=stages.indexOf(model.stage)} aria-current={stage===model.stage?'step':undefined}><i/><span>{label(stage)}</span></div>)}</div>
    <div className={s.labGrid}>
     <div className={s.inputs}>
      <div className={s.component}><span className={s.mono}>DEMO COMPONENT / 001</span><strong>{label(model.stage)}</strong><small>Custody target: {model.custody??'Not assigned'}</small></div>
      <label>Acting role<select aria-label="Acting role" value={role} onChange={e=>setRole(e.target.value as Role)}>{roles.map(r=><option key={r} value={r}>{label(r)}</option>)}</select></label>
      <label>Transaction<select aria-label="Transaction" value={action} onChange={e=>setAction(e.target.value as Action)}>{actions.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}<option value="history">Read history</option></select></label>
      {action==='transfer'&&<label>Assign custody to<select aria-label="Custody recipient" value={recipient} onChange={e=>setRecipient(e.target.value)}><option>assembler1</option><option>assembler2</option></select></label>}
      {role==='assembler'&&<label>Acting identity<select aria-label="Assembler identity" value={assembler} onChange={e=>setAssembler(e.target.value)}><option>assembler1</option><option>assembler2</option></select></label>}
      <button type="button" className={s.execute} onClick={run}>Execute transaction <span>↗</span></button>
     </div>
     <div className={s.terminal} aria-live="polite"><div className={s.termHead}><span>LEDGER / LOCAL MODEL</span><span>{model.records.length} RECORDS</span></div>
      {model.records.map((r,i)=><div className={s.log} key={i}><span>#{String(i+1).padStart(3,'0')} / {r.actor}</span><strong>{r.stage}</strong><small>{r.fn} · accepted</small></div>)}
      {result&&<div className={s.result} key={activity} data-ok={result.ok}><strong>{result.ok?result.write?'[COMMIT]':'[READ]':'[REJECTED]'} {result.fn}</strong><p>{result.message}</p>{!result.write&&<small>No ledger write.</small>}</div>}
     </div>
    </div>
    <p className={s.note}>Interactive local model of the repository’s role, status and assigned-custody checks. Transaction fields are assumed valid; alternate identities are hypothetical. Records and timing are illustrative, not real Fabric transactions. <a href={project.repo+'/blob/'+pin+'/chaincode/javascript/lib/bmsContract.js'} target="_blank" rel="noopener noreferrer">Read the chaincode ↗</a></p>
   </div>
  </div>
 </section>;
}
