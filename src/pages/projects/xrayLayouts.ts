import type {CaseStudy} from '../../content/caseStudies';
type Plane={name:string;ids:string[]};
type Layout={code:string;planes:Plane[];selected:string;labels:Record<string,string>};
const p=(name:string,...ids:string[]):Plane=>({name,ids});
export const layouts:Record<string,Layout>={
 'tomato-dispatch':{code:'TOMATO / 01',planes:[p('Interface','ui'),p('API / tracking','api','tracking'),p('Dispatch','outbox','dispatch'),p('Data / location','db','redis')],selected:'dispatch',labels:{ui:'React app',api:'Fastify API',tracking:'SSE / ETA',outbox:'Outbox worker',dispatch:'Offer engine',db:'PostgreSQL',redis:'Redis GEO'}},
 'secure-bms-provenance':{code:'BMS / 02',planes:[p('Interface','ui'),p('Application','api','gateway'),p('Execution','contract'),p('Persistence','mongo','ledger')],selected:'contract',labels:{ui:'React UI',api:'HTTP API',gateway:'Fabric gateway',contract:'Chaincode',mongo:'MongoDB',ledger:'Fabric ledger'}},
 'vroom':{code:'VROOM / 03',planes:[p('Interface','ui'),p('API / identity','api','auth'),p('Rental engine','rules'),p('Persistence','db')],selected:'rules',labels:{ui:'Three portals',api:'Express API',auth:'Authorization',rules:'Rental rules',db:'MongoDB'}},
 'lotlens':{code:'LOTLENS / 04',planes:[p('Interface','ui'),p('Application','api','agent'),p('Evidence / review','memory','qa'),p('Canonical data','db')],selected:'agent',labels:{ui:'Investigation UI',api:'Case API',agent:'Orchestrator',memory:'Hindsight',qa:'Human QA',db:'Canonical SQL'}},
 'phishing-shield':{code:'SHIELD / 05',planes:[p('Input','ui'),p('Local processing','local'),p('Optional integration','gemini'),p('Presentation','result')],selected:'local',labels:{ui:'Message input',local:'Heuristics',gemini:'Gemini API',result:'Risk report'}},
 'campuscopilot':{code:'CAMPUS / 06',planes:[p('Interface','ui'),p('Command processing','chat','algo'),p('Data / analysis','data','analysis'),p('Presentation','visual')],selected:'algo',labels:{ui:'CLI / Flask',chat:'Intent matcher',algo:'Algorithms',data:'Data loader',analysis:'Analytics',visual:'Charts / map'}},
 'clara-co':{code:'CLARA / 07',planes:[p('Interface','ui'),p('API routes','api','upload'),p('Authorization','auth'),p('External data','db','media')],selected:'api',labels:{ui:'Storefront',api:'Order API',upload:'Upload API',auth:'Auth checks',db:'Firestore',media:'Cloudinary'}},
};
export type Position={x:number;y:number;w:number;d:number;h:number;layer:number};
export function getLayout(slug:string,study:CaseStudy){
 const layout=layouts[slug];
 if(!layout)throw Error('Missing X-Ray layout: '+slug);
 const positions:Record<string,Position>={};
 layout.planes.forEach((plane,layer)=>plane.ids.forEach((id,index)=>{
  const pair=plane.ids.length===2;
  positions[id]={x:pair?(index===0?-106:108):0,y:pair?(index===0?-10:8):0,w:pair?104:130,d:78,h:40,layer};
 }));
 if(slug==='secure-bms-provenance')Object.assign(positions,{
 ui:{x:0,y:0,w:130,d:78,h:38,layer:0},api:{x:-106,y:-10,w:100,d:70,h:40,layer:1},gateway:{x:108,y:8,w:102,d:70,h:40,layer:1},contract:{x:30,y:0,w:125,d:80,h:42,layer:2},mongo:{x:-106,y:-12,w:104,d:78,h:42,layer:3},ledger:{x:108,y:10,w:106,d:76,h:42,layer:3}});
 if(Object.keys(positions).length!==study.nodes.length||study.nodes.some(n=>!positions[n.id]))throw Error('X-Ray layout does not match '+slug);
 return {...layout,positions};
}
