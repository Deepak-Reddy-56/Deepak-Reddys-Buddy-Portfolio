import { useId, useState, type CSSProperties } from 'react';
import type { CaseStudy, SystemNode } from '../../content/caseStudies';
import type { Project } from '../../content/projects';
import { Icon } from '../../components/ui/Icon';
import styles from './CaseStudyPage.module.css';

const point=(node:SystemNode)=>({x:150+node.col*300,y:75+node.row*130});
function connection(a:SystemNode,b:SystemNode) {
  const p=point(a),q=point(b),dx=q.x-p.x,dy=q.y-p.y;
  const length=Math.max(1,Math.hypot(dx,dy));
  const trim=Math.min(length*.36, 1/Math.max(Math.abs(dx/length)/122,Math.abs(dy/length)/43));
  const x1=p.x+dx/length*trim,y1=p.y+dy/length*trim,x2=q.x-dx/length*(trim+7),y2=q.y-dy/length*(trim+7);
  return `M ${x1} ${y1} L ${x2} ${y2}`;
}

export function ArchitectureMap({project,study}:{project:Project;study:CaseStudy}) {
  const arrowId=useId(),activeArrow=useId();
  const [selected,setSelected]=useState(study.nodes[0].id);
  const [step,setStep]=useState(0);
  const node=study.nodes.find(n=>n.id===selected)??study.nodes[0];
  const related=study.edges.filter(e=>e.from===node.id||e.to===node.id);
  const connected=new Set(related.flatMap(e=>[e.from,e.to]));
  const flow=study.trace[step];
  const select=(id:string)=>{setSelected(id);const next=study.trace.findIndex(s=>s.node===id);if(next>=0)setStep(next);};
  const advance=(next:number)=>{const i=Math.max(0,Math.min(study.trace.length-1,next));setStep(i);setSelected(study.trace[i].node);};
  const label=(id:string)=>study.nodes.find(n=>n.id===id)?.title??id;
  const source=project.repo+'/blob/'+study.branch+'/'+node.path;

  return (
    <section className={styles.architecture} aria-labelledby="architecture-title" id="architecture">
      <p className={styles.eyebrow}>03 / System design</p>
      <h2 id="architecture-title">Explore the architecture.</h2>
      <p className={styles.sectionIntro}>Follow the request through the system. Select a component to inspect its responsibility, connections and source code.</p>
      <div className={styles.mapShell}>
        <div className={styles.mapHeader}><span><i/> Logical system map</span><span>{study.nodes.length} components · {study.edges.length} connections</span></div>
        <div className={styles.map} aria-label="Interactive system components">
          <svg className={styles.connections} viewBox="0 0 900 410" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <marker id={arrowId} viewBox="0 0 10 10" markerWidth="5" markerHeight="5" refX="8" refY="5" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill="#b6b7b1"/></marker>
              <marker id={activeArrow} viewBox="0 0 10 10" markerWidth="6" markerHeight="6" refX="8" refY="5" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill="#526b5e"/></marker>
            </defs>
            {study.edges.map((edge,i)=>{
              const from=study.nodes.find(n=>n.id===edge.from),to=study.nodes.find(n=>n.id===edge.to);
              if(!from||!to)return null;
              const active=edge.from===selected||edge.to===selected;
              return <path key={i} d={connection(from,to)} className={styles.edge} data-active={active} markerEnd={`url(#${active?activeArrow:arrowId})`}/>;
            })}
          </svg>
          {study.nodes.map((item,i)=>{
            const p=point(item);
            return <button type="button" key={item.id} className={styles.node} aria-pressed={selected===item.id}
              data-connected={connected.has(item.id)} onClick={()=>select(item.id)}
              style={{'--x':p.x/9+'%','--y':p.y/4.1+'%'} as CSSProperties}>
              <span className={styles.nodeMeta}><span>{String(i+1).padStart(2,'0')}</span>{item.layer}</span>
              <span className={styles.nodeTitle}>{item.title}</span>
            </button>;
          })}
        </div>
        <div className={styles.inspector}>
          <div className={styles.inspectorBody} aria-live="polite">
            <p className={styles.eyebrow}>{node.layer}</p>
            <h3>{node.title}</h3>
            <p>{node.detail}</p>
            <a href={source} target="_blank" rel="noopener noreferrer" className={styles.codeLink}>{node.path} <Icon name="arrow-up-right" size={14}/></a>
          </div>
          <div className={styles.relationships}>
            <p className={styles.eyebrow}>Connections</p>
            {related.map((edge,i)=><button type="button" key={i} onClick={()=>select(edge.from===selected?edge.to:edge.from)}>
              <span>{label(edge.from===selected?edge.to:edge.from)}</span><small>{edge.from===selected?'→':'←'} {edge.label}</small>
            </button>)}
          </div>
        </div>
        <div className={styles.walkthrough}>
          <div className={styles.walkthroughText} aria-live="polite">
            <p className={styles.eyebrow}>Example flow · {String(step+1).padStart(2,'0')} / {String(study.trace.length).padStart(2,'0')}</p>
            <p>{flow.text}</p>
          </div>
          <div className={styles.walkthroughControls}>
            <button type="button" onClick={()=>advance(step-1)} disabled={step===0} aria-label="Previous architecture step"><Icon name="arrow-left" size={18}/></button>
            <button type="button" onClick={()=>advance(0)} aria-label="Reset architecture walkthrough">Reset</button>
            <button type="button" onClick={()=>advance(step+1)} disabled={step===study.trace.length-1} aria-label="Next architecture step"><Icon name="arrow-right" size={18}/></button>
          </div>
        </div>
      </div>
      <p className={styles.footnote}>An explanatory map of the documented implementation, not live network traffic. Source links open the corresponding repository files.</p>
    </section>
  );
}
