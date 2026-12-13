import { useEffect, useRef, useState, type KeyboardEvent, type CSSProperties } from 'react';
import { projects } from '../../content/projects';
import { getSection } from '../../content/sections';
import { BuddySeat } from '../../components/buddy/BuddySeat';
import { SectionLabel } from '../../components/ui/SectionLabel';
import { Icon } from '../../components/ui/Icon';
import { TwoTone } from '../../components/ui/TwoTone';
import { dialogue } from '../../content/dialogue';
import { createGlassGallery } from '../../features/projects/glassGallery';
import { projectTileUrl, projectTileCrop } from '../../features/projects/projectTextures';
import section from './section.module.css';
import styles from './WorkSection.module.css';

const count=projects.length;
const pad=(n:number)=>String(n).padStart(2,'0');
const wrap=(n:number)=>((n%count)+count)%count;

export function WorkSection() {
  const {number,label}=getSection('work');
  const [index,setIndex]=useState(0);
  const [focused,setFocused]=useState(false);
  const [mode,setMode]=useState<'pending'|'glass'|'flat'|'dom'>('pending');
  const mount=useRef<HTMLDivElement>(null);
  const engine=useRef<ReturnType<typeof createGlassGallery>|null>(null);
  const active=projects[index];
  const crop=projectTileCrop(active);

  useEffect(()=>{
    const el=mount.current;if(!el)return;
    let cancelled=false;
    const observer=new IntersectionObserver(entries=>{
      if(cancelled||!entries.some(entry=>entry.isIntersecting))return;
      observer.disconnect();
      try{
        engine.current=createGlassGallery(el,{onActive:setIndex,onFocus:setFocused,onMode:setMode});
      }catch{
        setMode('dom');
      }
    },{rootMargin:'320px 0px'});
    observer.observe(el);
    return ()=>{cancelled=true;observer.disconnect();engine.current?.destroy();engine.current=null;};
  },[]);

  const step=(delta:number)=>{
    if(engine.current)engine.current.step(delta);
    else{setFocused(false);setIndex(i=>wrap(i+delta));}
  };
  const select=(next:number)=>{
    if(engine.current)engine.current.select(next);
    else{setFocused(false);setIndex(next);}
  };
  const toggle=()=>{
    if(engine.current)engine.current.toggleFocus();
    else setFocused(open=>!open);
  };
  const keyboard=(event:KeyboardEvent<HTMLDivElement>)=>{
    if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    switch(event.key){
      case 'ArrowLeft':event.preventDefault();step(-1);break;
      case 'ArrowRight':event.preventDefault();step(1);break;
      case 'Home':event.preventDefault();select(0);break;
      case 'End':event.preventDefault();select(count-1);break;
      case 'Enter':case ' ':event.preventDefault();toggle();break;
      case 'Escape':if(engine.current)engine.current.closeFocus();else setFocused(false);break;
    }
  };

  return (
    <section id="work" className={section.section} aria-labelledby="work-label">
      <div className={section.wide}>
        <BuddySeat seat="work" size="inline" line={dialogue.work} className={section.opener}/>
        <div className={section.label}><SectionLabel number={number} label={label} id="work-label"/></div>
        <TwoTone className={styles.lede} lead="A few things I’ve made."
          rest="Different problems, different tools. The common thread is making the whole thing work."/>
      </div>
      <div className={styles.gallery} role="region" aria-roledescription="carousel" aria-label="Selected projects">
        <div className={styles.titleBlock} aria-live="polite" aria-atomic="true">
          <p className={styles.meta}>{active.context??active.stack.slice(0,2).join(' · ')}{active.status?' · '+active.status:''}</p>
          <h3>{active.name}</h3>
        </div>
        <div className={styles.stage} data-mode={mode} data-focused={focused?'true':undefined}>
          <div ref={mount} className={styles.mount} tabIndex={0} onKeyDown={keyboard}
            aria-label="Project gallery. Drag or swipe, use left and right arrows, Enter to focus, Escape to close."/>
          {(mode==='pending'||mode==='dom')&&(
            <div key={active.slug} className={styles.fallback} aria-hidden="true" data-fallback-focused={focused?'true':undefined}
              style={{'--crop-top':crop.y*100+'%','--crop-right':(1-crop.x-crop.w)*100+'%','--crop-bottom':(1-crop.y-crop.h)*100+'%','--crop-left':crop.x*100+'%'} as CSSProperties}>
              <span>{active.name}</span>
              <img key={active.slug} src={projectTileUrl(active)} alt="" draggable={false} onLoad={event=>{event.currentTarget.parentElement?.setAttribute('data-loaded','');}} onError={event=>{event.currentTarget.style.visibility='hidden';}} />
            </div>
          )}
          <button type="button" className={styles.focus} onClick={toggle} aria-pressed={focused}>
            {focused?'Close':'View'} <span aria-hidden="true">{focused?'×':'↗'}</span>
          </button>
        </div>
        <div className={styles.nav}>
          <button type="button" className={styles.arrow} onClick={()=>step(-1)} aria-label="Previous project"><Icon name="arrow-left" size={19}/></button>
          <span className={styles.counter} aria-label={'Project '+(index+1)+' of '+count}>{pad(index+1)} <span>/</span> {pad(count)}</span>
          <button type="button" className={styles.arrow} onClick={()=>step(1)} aria-label="Next project"><Icon name="arrow-right" size={19}/></button>
        </div>
        <div className={styles.dots} aria-label="Choose a project">
          {projects.map((project,i)=><button key={project.slug} type="button" onClick={()=>select(i)} aria-current={i===index?'true':undefined} aria-label={'Show '+project.name}><span/></button>)}
        </div>
        <div className={styles.details}>
          <p className={styles.summary}>{active.summary}</p>
          <p className={styles.stack}>{active.stack.join(' · ')}</p>
          <a className={styles.repository} href={active.repo} target="_blank" rel="noopener noreferrer" aria-label={'Open '+active.name+' GitHub repository in a new tab'}>
            Repository <Icon name="arrow-up-right" size={15}/>
          </a>
        </div>
        <div className={styles.note}><span>Drag or swipe to explore · Tap to focus</span><span>Original project artwork · illustrative, not screenshots</span></div>
      </div>
    </section>
  );
}
