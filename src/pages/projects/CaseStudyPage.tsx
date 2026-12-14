import { useEffect, useState } from 'react';
import { projects, type Project } from '../../content/projects';
import { caseStudies } from '../../content/caseStudies';
import { projectTileUrl } from '../../features/projects/projectTextures';
import { Icon } from '../../components/ui/Icon';
import { ArchitectureMap } from './ArchitectureMap';
import { ProjectXRay } from './ProjectXRay';
import styles from './CaseStudyPage.module.css';

export function projectHref(project:Project){return '/projects/'+project.slug;}
export function CaseStudyPage({project}:{project:Project}){
  const [technical,setTechnical]=useState(false);
  const study=caseStudies[project.slug],index=projects.indexOf(project),next=projects[(index+1)%projects.length];
  const returnHref='/?project='+encodeURIComponent(project.slug)+'#work';
  useEffect(()=>{
    document.title=project.name+' — Deepak Reddy';
    return ()=>{document.title='Deepak Reddy — Software Developer';};
  },[project]);
  if(!study)return <main className={styles.page}><a href={returnHref}>← Projects</a><h1>{project.name}</h1><p>{project.summary}</p><a href={project.repo}>Repository ↗</a></main>;
  return (
    <>
      <header className={styles.header}>
        <nav aria-label="Project navigation" className={styles.pill}>
          <a href={returnHref}><Icon name="arrow-left"/> Projects</a>
          <span className={styles.navDivider}/>
          <a href={returnHref} aria-label="Home" title="Return to projects"><Icon name="home"/></a>
          <span className={styles.navDivider}/>
          <a href={project.repo} target="_blank" rel="noopener noreferrer">Code <Icon name="arrow-up-right"/></a>
        </nav>
      </header>
      <main className={styles.page} id="main">
        <section className={styles.hero}>
          <div>
            <p className={styles.eyebrow}>Selected work / {String(index+1).padStart(2,'0')}</p>
            <h1>{project.name}</h1>
            <p className={styles.tagline}>{study.tagline}</p>
            <p className={styles.heroSummary}>{project.summary}</p>
            <div className={styles.heroActions}>
              {project.liveUrl&&<a className={styles.live} href={project.liveUrl} target="_blank" rel="noopener noreferrer" aria-label={'Open '+project.name+' live demo in a new tab'}>Visit live site <Icon name="arrow-up-right"/></a>}
              <a className={styles.primary} href="#architecture">Explore architecture <Icon name="arrow-right"/></a>
            </div>
          </div>
          <figure className={styles.cover}>
            <img src={projectTileUrl(project)} alt={project.name+' illustrative project artwork'} width={960} height={960}/>
            <figcaption>Project artwork / illustration</figcaption>
          </figure>
        </section>
        <div className={styles.facts}>
          <div><p className={styles.eyebrow}>Context</p><p>{project.context??project.status??'Software project'}</p></div>
          <div><p className={styles.eyebrow}>Stack</p><p>{project.stack.join(' · ')}</p></div>
          <div><p className={styles.eyebrow}>Source</p><a href={project.repo} target="_blank" rel="noopener noreferrer">GitHub repository <Icon name="arrow-up-right" size={15}/></a></div>
        </div>
        <section className={styles.story}>
          <div><p className={styles.eyebrow}>01 / The problem</p><h2>What needed solving.</h2><p>{study.problem}</p></div>
          <div><p className={styles.eyebrow}>02 / The approach</p><h2>How it works.</h2><p>{study.solution}</p></div>
        </section>
        {!technical ? <ProjectXRay project={project} study={study} onMap={()=>setTechnical(true)}/> : <><button type="button" className={styles.primary} onClick={()=>setTechnical(false)}>← Project X-Ray</button><ArchitectureMap project={project} study={study}/></>}
        <section className={styles.decisions}>
          <p className={styles.eyebrow}>04 / Engineering decisions</p><h2>What shaped the implementation.</h2>
          <div className={styles.decisionGrid}>{study.decisions.map((item,i)=><article key={item.title}><span className={styles.eyebrow}>{String(i+1).padStart(2,'0')}</span><h3>{item.title}</h3><p>{item.text}</p></article>)}</div>
        </section>
        <section className={styles.story}>
          <div><p className={styles.eyebrow}>05 / Implementation</p><h2>What exists today.</h2><p>{study.outcome}</p>{study.limitation&&<p className={styles.limitation}>{study.limitation}</p>}</div>
          <div><p className={styles.eyebrow}>06 / Project context</p><h2>How to inspect it.</h2><p>{study.context}</p><a className={styles.codeLink} href={project.repo+'/tree/'+study.branch} target="_blank" rel="noopener noreferrer">Browse the source <Icon name="arrow-up-right" size={14}/></a></div>
        </section>
        <a className={styles.next} href={projectHref(next)}><span><small>Next project</small><strong>{next.name}</strong></span><Icon name="arrow-right" size={25}/></a>
      </main>
      <footer className={styles.footer}><a href={returnHref}>← All projects</a><span>© {new Date().getFullYear()} Deepak Reddy</span><a href={returnHref}>Home</a></footer>
    </>
  );
}
