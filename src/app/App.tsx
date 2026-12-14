import { useEffect, useState } from 'react';
import { HomePage } from '../pages/home/HomePage';
import { projects } from '../content/projects';
import { CaseStudyPage } from '../pages/projects/CaseStudyPage';
import { AppShell } from './AppShell';

function initialRoute(){
  const slug=window.location.pathname.match(/^\/projects\/([a-z0-9-]+)\/?$/)?.[1];
  const project=projects.find(p=>p.slug===slug);
  const query=new URLSearchParams(window.location.search).get('project');
  const navigation=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;
  const returningSlug=query??(navigation?.type==='back_forward'?window.history.state?.projectReturn:null);
  const index=projects.findIndex(p=>p.slug===returningSlug);
  return {project,unknownProject:!!slug&&!project,returning:index>=0,index:Math.max(0,index),query:!!query};
}

export default function App(){
  const [route]=useState(initialRoute);
  useEffect(()=>{
    if(!route.returning||route.project)return;
    // A deliberate return from a case study is not a fresh portfolio visit.
    // Remove the one-use query so a manual refresh plays the intro again.
    if(route.query)window.history.replaceState(window.history.state,'','/#work');
    const restore=()=>document.getElementById('work')?.scrollIntoView({behavior:'instant'});
    let frame=requestAnimationFrame(restore);
    document.fonts.ready.then(()=>{if(frame!==-1)restore();});
    return ()=>{cancelAnimationFrame(frame);frame=-1;};
  },[route]);
  if(route.project)return <CaseStudyPage project={route.project}/>;
  if(route.unknownProject)return <main style={{padding:'100px 24px'}}><h1>Project not found.</h1><a href="/#work">← Return to projects</a></main>;
  return <AppShell skipInitialIntro={route.returning}><HomePage initialProjectIndex={route.index}/></AppShell>;
}
