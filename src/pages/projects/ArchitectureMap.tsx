import { useEffect, useId, useMemo, useRef, useState, type PointerEvent, type KeyboardEvent } from 'react';
import type { CaseStudy, SystemNode, SystemEdge } from '../../content/caseStudies';
import type { Project } from '../../content/projects';
import { Icon } from '../../components/ui/Icon';
import page from './CaseStudyPage.module.css';
import styles from './ArchitectureExplorer.module.css';

type Point={x:number;y:number};
type Camera={x:number;y:number;scale:number};
type Segment={edge:number;reverse:boolean};
const W=960,H=560,NW=196,NH=100;
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
const pad=(x:number)=>String(x).padStart(2,'0');
const point=(n:SystemNode):Point=>({x:172+n.col*308,y:107+n.row*173});
const key=(i:number)=>'edge-'+i;
const palettes={interface:'#222222',service:'#555555',storage:'#888888',external:'#aaaaaa'};
type Kind=keyof typeof palettes;
function kind(n:SystemNode):Kind {
  if(/database|ledger|mongo|sqlite|firestore|canonical sql|redis/i.test(n.title))return 'storage';
  if(/gateway|hindsight|gemini|cloudinary|human qa/i.test(n.title))return 'external';
  if(n.id==='ui'||n.id==='result'||n.id==='visual')return 'interface';
  return 'service';
}
const kindLabel:Record<Kind,string>={interface:'Interface',service:'Processing',storage:'Persistence',external:'Integration / actor'};

// A walkthrough may describe a branch before returning to the service.
// Find the shortest connected route without inventing an edge. Reverse
// segments are explanatory returns, not an assertion about network traffic.
function routeBetween(edges:SystemEdge[],from:string,to:string):Segment[]{
  if(from===to)return [];
  const queue:[string,Segment[]][]=[[from,[]]];
  const seen=new Set([from]);
  while(queue.length){
    const [id,path]=queue.shift()!;
    const candidates=edges.map((e,i)=>({e,i})).filter(({e})=>e.from===id||e.to===id)
      .sort((a,b)=>Number(a.e.to===id)-Number(b.e.to===id));
    for(const {e,i} of candidates){
      const reverse=e.to===id,next=reverse?e.from:e.to;
      if(seen.has(next))continue;
      const result=[...path,{edge:i,reverse}];
      if(next===to)return result;
      seen.add(next);queue.push([next,result]);
    }
  }
  return [];
}
function edgePath(a:Point,b:Point){
  const dx=b.x-a.x,dy=b.y-a.y;
  const trim=1/Math.max(Math.abs(dx)/(NW/2+4),Math.abs(dy)/(NH/2+4),.001);
  const p={x:a.x+dx*trim,y:a.y+dy*trim},q={x:b.x-dx*trim,y:b.y-dy*trim};
  if(Math.abs(dx)<1||Math.abs(dy)<1)return `M ${p.x} ${p.y} L ${q.x} ${q.y}`;
  const mid=(p.y+q.y)/2;
  return `M ${p.x} ${p.y} C ${p.x} ${mid}, ${q.x} ${mid}, ${q.x} ${q.y}`;
}
function Glyph({type}:{type:Kind}){
  return <svg width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    {type==='interface'?<><rect x="3" y="5" width="26" height="19" rx="4"/><path d="M3 11h26M12 28h8M16 24v4"/><circle cx="7" cy="8" r=".5"/></>:
     type==='storage'?<><ellipse cx="16" cy="7" rx="11" ry="4"/><path d="M5 7v17c0 5 22 5 22 0V7M5 15c0 5 22 5 22 0M5 22c0 5 22 5 22 0"/></>:
     type==='external'?<><path d="M16 4 28 11v11l-12 7L4 22V11L16 4ZM4 11l12 7 12-7M16 18v11"/><path d="m10 7 12 7v6"/></>:
     <><rect x="4" y="4" width="24" height="10" rx="3"/><rect x="4" y="18" width="24" height="10" rx="3"/><path d="M9 9h.1M9 23h.1M14 9h9M14 23h9"/></>}
  </svg>;
}
export function ArchitectureMap({project,study}:{project:Project;study:CaseStudy}){
  const uid=useId().replace(/:/g,'');
  const viewport=useRef<HTMLDivElement>(null);
  const shell=useRef<HTMLDivElement>(null);
  const pointers=useRef(new Map<number,Point>());
  const drag=useRef<{origin:Point;camera:Camera;distance?:number;center?:Point}|null>(null);
  const gestureMoved=useRef(false);
  const svgRef=useRef<SVGSVGElement>(null);
  const [size,setSize]=useState({w:960,h:560});
  const [camera,setCamera]=useState<Camera>({x:0,y:0,scale:1});
  const [selected,setSelected]=useState(study.nodes[0].id);
  const [step,setStep]=useState(0);
  const [playing,setPlaying]=useState(false);
  const [mode,setMode]=useState<'explore'|'trace'>('explore');
  const [speed,setSpeed]=useState(1);
  const [expanded,setExpanded]=useState(false);
  const [dragging,setDragging]=useState(false);
  const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const cameraRef=useRef(camera);cameraRef.current=camera;
  const fit=Math.min(size.w/W,size.h/H);
  const minZoom=Math.max(.18,Math.min(1,fit*.8));
  const maxZoom=2.5;
  const nodes=study.nodes;
  const edges=study.edges;
  const trace=study.trace;
  const selectedNode=nodes.find(n=>n.id===selected)??nodes[0];
  const related=edges.filter(e=>e.from===selected||e.to===selected);
  const connected=new Set(related.flatMap(e=>[e.from,e.to]));
  const byId=(id:string)=>nodes.find(n=>n.id===id)!;
  const label=(id:string)=>byId(id)?.title??id;
  const paths=useMemo(()=>edges.map(e=>edgePath(point(nodes.find(n=>n.id===e.from)!),point(nodes.find(n=>n.id===e.to)!))),[edges,nodes]);
  const segments=useMemo(()=>trace.map((t,i)=>i?routeBetween(edges,trace[i-1].node,t.node):[]),[trace,edges]);
  const activeSegments=mode==='trace'?segments[step]:[];
  const visited=new Set(mode==='trace'?trace.slice(0,step+1).map(t=>t.node):[]);
  const activeEdge=(i:number)=>activeSegments.findIndex(s=>s.edge===i);
  const source=project.repo+'/blob/'+study.branch+'/'+selectedNode.path;
  const bounded=(c:Camera):Camera=>({...c,x:clamp(c.x,Math.min(0,size.w-W*c.scale)-size.w*.35,Math.max(0,size.w-W*c.scale)+size.w*.35),y:clamp(c.y,Math.min(0,size.h-H*c.scale)-size.h*.35,Math.max(0,size.h-H*c.scale)+size.h*.35)});
  const centerAt=(p:Point,scale:number)=>bounded({scale,x:size.w/2-p.x*scale,y:size.h/2-p.y*scale});
  const reset=()=>{const z=fit;setCamera(centerAt({x:W/2,y:H/2},z));};
  const focusNode=(id:string)=>{const z=Math.max(fit,Math.min(cameraRef.current.scale,1.2),size.w<600?.8:fit);setCamera(centerAt(point(byId(id)),z));};
  const zoomAt=(factor:number,p:Point={x:size.w/2,y:size.h/2})=>setCamera(c=>{
    const scale=clamp(c.scale*factor,minZoom,maxZoom);
    const ratio=scale/c.scale;
    return bounded({scale,x:p.x-(p.x-c.x)*ratio,y:p.y-(p.y-c.y)*ratio});
  });
  useEffect(()=>{
    const el=viewport.current;if(!el)return;
    const ro=new ResizeObserver(()=>{const w=el.clientWidth,h=el.clientHeight;setSize({w,h});
      const scale=Math.min(w/W,h/H);
      setCamera({scale,x:(w-W*scale)/2,y:(h-H*scale)/2});
    });ro.observe(el);return()=>ro.disconnect();
  },[]);
  useEffect(()=>{
    const mq=window.matchMedia('(prefers-reduced-motion: reduce)');
    const change=()=>setReduced(mq.matches);mq.addEventListener('change',change);return()=>mq.removeEventListener('change',change);
  },[]);
  useEffect(()=>{
    if(!playing)return;
    if(step===trace.length-1){setPlaying(false);return;}
    const timer=window.setTimeout(()=>{setStep(i=>i+1);setSelected(trace[step+1].node);},2600/speed);
    return()=>window.clearTimeout(timer);
  },[playing,step,speed,trace]);
  useEffect(()=>{
    if(mode==='trace'&&size.w<600)focusNode(trace[step].node);
    // Camera changes alone must never restart or recenter playback.
  },[step,mode,size.w,size.h]);
  useEffect(()=>{
    if(!expanded)return;
    const old=document.body.style.overflow;document.body.style.overflow='hidden';
    const escape=(e:globalThis.KeyboardEvent)=>{if(e.key==='Escape')setExpanded(false);};
    window.addEventListener('keydown',escape);
    return()=>{document.body.style.overflow=old;window.removeEventListener('keydown',escape);};
  },[expanded]);
  useEffect(()=>{
    const svg=svgRef.current;if(!svg)return;
    if(playing&&!reduced)svg.unpauseAnimations();else svg.pauseAnimations();
  },[playing,reduced]);
  useEffect(()=>{svgRef.current?.setCurrentTime(0);},[step]);
  const select=(id:string)=>{setPlaying(false);setMode('explore');setSelected(id);};
  const advance=(i:number)=>{const next=clamp(i,0,trace.length-1);setPlaying(false);setMode('trace');setStep(next);setSelected(trace[next].node);};
  const play=()=>{if(playing){setPlaying(false);return;}const next=step===trace.length-1?0:step;setMode('trace');setStep(next);setSelected(trace[next].node);setPlaying(true);};
  const changeMode=(next:'explore'|'trace')=>{setMode(next);setPlaying(false);if(next==='trace')setSelected(trace[step].node);};
  const local=(e:PointerEvent):Point=>{const r=viewport.current!.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};};
  const start=(e:PointerEvent<HTMLDivElement>)=>{
    const onButton=!!(e.target as Element).closest('button');
    if(e.button!==0||(onButton&&e.pointerType!=='touch')||pointers.current.size>=2)return;
    if(!pointers.current.size)gestureMoved.current=false;
    const p=local(e);pointers.current.set(e.pointerId,p);
    if(pointers.current.size===2){gestureMoved.current=true;for(const id of pointers.current.keys())e.currentTarget.setPointerCapture(id);}
    else if(!onButton)e.currentTarget.setPointerCapture(e.pointerId);
    const pair=[...pointers.current.values()];
    drag.current=pair.length===2?{origin:p,camera:cameraRef.current,distance:Math.hypot(pair[0].x-pair[1].x,pair[0].y-pair[1].y),center:{x:(pair[0].x+pair[1].x)/2,y:(pair[0].y+pair[1].y)/2}}:{origin:p,camera:cameraRef.current};
    setDragging(true);
  };
  const move=(e:PointerEvent<HTMLDivElement>)=>{
    if(!pointers.current.has(e.pointerId)||!drag.current)return;
    const p=local(e);pointers.current.set(e.pointerId,p);const d=drag.current,pair=[...pointers.current.values()];
    if(pair.length===2&&d.distance&&d.center){
      gestureMoved.current=true;
      const center={x:(pair[0].x+pair[1].x)/2,y:(pair[0].y+pair[1].y)/2};
      const scale=clamp(d.camera.scale*Math.hypot(pair[0].x-pair[1].x,pair[0].y-pair[1].y)/d.distance,minZoom,maxZoom);
      const ratio=scale/d.camera.scale;setCamera(bounded({scale,x:center.x-(d.center.x-d.camera.x)*ratio,y:center.y-(d.center.y-d.camera.y)*ratio}));
    }else if(pair.length===1){
      if(!gestureMoved.current&&Math.hypot(p.x-d.origin.x,p.y-d.origin.y)<7)return;
      gestureMoved.current=true;
      if(!e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.setPointerCapture(e.pointerId);
      setCamera(bounded({...d.camera,x:d.camera.x+p.x-d.origin.x,y:d.camera.y+p.y-d.origin.y}));
    }
  };
  const end=(e:PointerEvent<HTMLDivElement>)=>{
    if(e.type==='lostpointercapture'&&e.target!==e.currentTarget)return;
    pointers.current.delete(e.pointerId);
    if(pointers.current.size===1){drag.current={origin:[...pointers.current.values()][0],camera:cameraRef.current};}
    else if(!pointers.current.size){drag.current=null;setDragging(false);}
  };
  const keyboard=(e:KeyboardEvent<HTMLDivElement>)=>{
    if(e.target!==e.currentTarget)return;
    if(e.key==='+'||e.key==='='){e.preventDefault();zoomAt(1.2);}
    else if(e.key==='-'){e.preventDefault();zoomAt(1/1.2);}
    else if(e.key==='0'){e.preventDefault();reset();}
    else if(e.key.startsWith('Arrow')){e.preventDefault();setCamera(c=>bounded({...c,x:c.x+(e.key==='ArrowLeft'?45:e.key==='ArrowRight'?-45:0),y:c.y+(e.key==='ArrowUp'?45:e.key==='ArrowDown'?-45:0)}));}
  };
  const graphTransform=`translate(${camera.x}px,${camera.y}px) scale(${camera.scale})`;
  return <section className={page.architecture} aria-labelledby="architecture-title" id="architecture">
    <p className={page.eyebrow}>03 / System design</p>
    <h2 id="architecture-title">Inside the system.</h2>
    <p className={page.sectionIntro}>Move through the architecture, inspect a service, or replay an example request from start to finish.</p>
    <div ref={shell} className={styles.explorer} data-expanded={expanded||undefined}>
      <div className={styles.topbar}>
        <div className={styles.identity}><span className={styles.mark}>⌘</span><div><strong>System explorer</strong><small>{project.name} / architecture</small></div></div>
        <div className={styles.switch} aria-label="Explorer mode">
          <button type="button" aria-pressed={mode==='explore'} onClick={()=>changeMode('explore')}>Explore</button>
          <button type="button" aria-pressed={mode==='trace'} onClick={()=>changeMode('trace')}>Request flow</button>
        </div>
        <button type="button" className={styles.tool} aria-label={expanded?'Close expanded explorer':'Expand architecture explorer'} onClick={()=>setExpanded(v=>!v)}>{expanded?'↙':'↗'}</button>
      </div>
      <div className={styles.workspace}>
        <div className={styles.canvasColumn}>
          <div className={styles.canvasHead}><span>{pad(nodes.length)} COMPONENTS</span><span>{pad(edges.length)} CONNECTIONS</span><span className={styles.demo}>DOCUMENTED MODEL</span></div>
          <div ref={viewport} className={styles.viewport} data-dragging={dragging||undefined} role="region" aria-label="Interactive system components" tabIndex={0}
            onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onKeyDown={keyboard}
            onClickCapture={e=>{if(gestureMoved.current&&e.detail>0){e.preventDefault();e.stopPropagation();gestureMoved.current=false;}}}
            onWheel={e=>{if(e.ctrlKey||e.metaKey){const r=e.currentTarget.getBoundingClientRect();zoomAt(Math.exp(-e.deltaY*.008),{x:e.clientX-r.left,y:e.clientY-r.top});}}}>
            <div className={styles.world} style={{width:W,height:H,transform:graphTransform}}>
              <svg ref={svgRef} className={styles.wires} width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
                <defs><marker id={uid+'arrow'} viewBox="0 0 10 10" markerWidth="6" markerHeight="6" refX="8" refY="5" orient="auto"><path d="M0 0 10 5 0 10Z" fill="#8b8b8b"/></marker></defs>
                {paths.map((d,i)=>{
                  const e=edges[i],hot=activeEdge(i),isRelated=e.from===selected||e.to===selected;
                  return <g key={i}><path id={uid+key(i)} d={d} className={styles.wire} data-hot={hot>=0} data-related={isRelated} markerEnd={`url(#${uid}arrow)`}/>
                    {mode==='explore'&&isRelated&&<text className={styles.edgeLabel}><textPath href={'#'+uid+key(i)} startOffset="50%" textAnchor="middle" dy="-7">{e.label}</textPath></text>}
                    {hot>=0&&!reduced&&<circle r="4" fill="#e8e8e8" className={styles.packet} key={step+'-'+i}><animateMotion dur={`${Math.max(.45,2.1/activeSegments.length/speed)}s`} begin={`${hot*2.1/activeSegments.length/speed}s`} repeatCount="indefinite" keyPoints={activeSegments[hot].reverse?'1;0':'0;1'} keyTimes="0;1" calcMode="linear" path={d}/></circle>}
                  </g>;
                })}
              </svg>
              {nodes.map((n,i)=>{const p=point(n),k=kind(n);return <button type="button" key={n.id} aria-pressed={n.id===selected} aria-label={'Inspect '+n.title} className={styles.node} data-kind={k} data-related={connected.has(n.id)} data-visited={visited.has(n.id)}
                style={{left:p.x,top:p.y,width:NW,height:NH,'--accent':palettes[k]} as React.CSSProperties} onPointerDown={e=>{if(e.pointerType!=='touch'){gestureMoved.current=false;e.stopPropagation();}}} onClick={()=>select(n.id)} onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))focusNode(n.id);}}>
                <span className={styles.nodeTop}><Glyph type={k}/><span>{pad(i+1)}</span></span><strong>{n.title}</strong><small>{n.layer}</small>
              </button>;})}
            </div>
            <div className={styles.zoomTools} onPointerDown={e=>{gestureMoved.current=false;e.stopPropagation();}}>
              <button type="button" aria-label="Zoom out" onClick={()=>zoomAt(1/1.25)}>−</button><span>{Math.round(camera.scale*100)}%</span><button type="button" aria-label="Zoom in" onClick={()=>zoomAt(1.25)}>+</button><button type="button" aria-label="Fit architecture" onClick={reset}>Fit</button>
            </div>
            <div className={styles.minimap} aria-hidden="true"><svg viewBox="0 0 960 560">{nodes.map(n=>{const p=point(n);return <rect key={n.id} x={p.x-NW/2} y={p.y-NH/2} width={NW} height={NH} rx="10" fill={n.id===selected?'#d2d2d2':'#828282'}/>;})}<rect x={-camera.x/camera.scale} y={-camera.y/camera.scale} width={size.w/camera.scale} height={size.h/camera.scale} fill="#ffffff08" stroke="#d0d0d0" strokeWidth="9"/></svg></div>
          </div>
          <div className={styles.legend}>{(Object.keys(palettes) as Kind[]).map(k=><span key={k}><i style={{background:palettes[k]}}/>{kindLabel[k]}</span>)}<span className={styles.hint}>Drag to pan · pinch or +/− to zoom</span></div>
        </div>
        <aside className={styles.inspector} aria-label="Component inspector">
          <div className={styles.inspectorLabel}>COMPONENT INSPECTOR <span>{pad(nodes.indexOf(selectedNode)+1)}</span></div>
          <div className={styles.detail} key={selectedNode.id}>
            <div className={styles.glyph} style={{color:palettes[kind(selectedNode)]}}><Glyph type={kind(selectedNode)}/></div>
            <p className={styles.kicker}>{selectedNode.layer}</p><h3>{selectedNode.title}</h3><p>{selectedNode.detail}</p>
            <a href={source} target="_blank" rel="noopener noreferrer" className={styles.source}><span><small>VIEW SOURCE</small>{selectedNode.path}</span><Icon name="arrow-up-right" size={16}/></a>
          </div>
          <div className={styles.connections}><p className={styles.kicker}>Connected components · {related.length}</p>{related.map((e,i)=><button type="button" key={i} onClick={()=>{const id=e.from===selected?e.to:e.from;select(id);focusNode(id);}}><span><small>{e.from===selected?'OUTGOING':'INCOMING'}</small>{label(e.from===selected?e.to:e.from)}<small>{e.label}</small></span><Icon name="arrow-right"/></button>)}</div>
          <button className={styles.center} type="button" onClick={()=>focusNode(selected)}>Locate in network <span>⌖</span></button>
        </aside>
      </div>
      <div className={styles.transport}>
        <div className={styles.transportHead}><div><span className={styles.kicker}>REQUEST WALKTHROUGH / ILLUSTRATIVE</span><h3>{mode==='trace'?label(trace[step].node):'Follow a request through the system'}</h3></div><span className={styles.stepCount}>{pad(step+1)} / {pad(trace.length)}</span></div>
        <div className={styles.timeline}>{trace.map((t,i)=><button key={i} type="button" aria-label={`Step ${i+1}: ${label(t.node)}`} aria-current={i===step?'step':undefined} data-complete={i<step} onClick={()=>advance(i)}><i/><span>{pad(i+1)}</span><small>{label(t.node)}</small></button>)}</div>
        <div className={styles.playRow}>
          <p aria-live={playing?'off':'polite'}>{mode==='trace'?trace[step].text:'Play the guided sequence to see how components collaborate. Select any step to jump into the flow.'}</p>
          <div className={styles.controls}><button type="button" aria-label="Previous architecture step" disabled={step===0} onClick={()=>advance(step-1)}>‹</button><button type="button" className={styles.play} onClick={play}>{playing?'Ⅱ Pause':step===trace.length-1?'↻ Replay':'▶ Play flow'}</button><button type="button" aria-label="Next architecture step" disabled={step===trace.length-1} onClick={()=>advance(step+1)}>›</button><button type="button" aria-label="Reset architecture walkthrough" onClick={()=>advance(0)}>↺</button><select aria-label="Playback speed" value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value=".5">0.5×</option><option value="1">1×</option><option value="2">2×</option></select></div>
        </div>
        {mode==='trace'&&activeSegments.some(s=>s.reverse)&&<p className={styles.returnNote}>This step includes an illustrative return through a connected service.</p>}
      </div>
    </div>
    <p className={page.footnote}>A source-linked logical model, not live network traffic. Request playback illustrates the documented sequence; timing is for presentation only.</p>
  </section>;
}
