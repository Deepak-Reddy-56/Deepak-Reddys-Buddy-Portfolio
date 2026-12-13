import type { Project } from '../../content/projects';

// Original interface illustrations, not product screenshots. A shared
// 960 × 576 artboard lets the glass engine scale everything without cropping.
const W = 960, H = 576;
const palettes = ['#e3e8e0','#e7e9e2','#e0e5e6','#eee5df','#e2e9e1','#eae3d8'];
type Paint = CanvasRenderingContext2D;
function box(c: Paint, x:number,y:number,w:number,h:number,fill:string,r=0,stroke?:string) {
  c.beginPath(); c.roundRect(x,y,w,h,r); c.fillStyle=fill; c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}
}
function text(c:Paint,s:string,x:number,y:number,size=14,color='#303733',weight=400) {
  c.font=weight+' '+size+'px Arial, sans-serif'; c.fillStyle=color; c.textBaseline='middle'; c.fillText(s,x,y);
}
function line(c:Paint,x:number,y:number,x2:number,y2:number,color='#e5e8e4') {
  c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=1.4;c.stroke();
}
function dot(c:Paint,x:number,y:number,r:number,fill:string){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();}
function nav(c:Paint,items:string[]) {
  box(c,71,103,150,409,'#f7f9f6');line(c,221,103,221,512);
  items.forEach((s,i)=>{if(!i)box(c,83,124,126,34,'#e6ece5',7);text(c,s,94,141+i*42,13,i?'#7d857f':'#31443a',i?400:600);});
}
function metric(c:Paint,x:number,label:string,value:string) {
  box(c,x,180,181,78,'#fff',9,'#e2e7e1');text(c,label,x+14,200,12,'#758178');text(c,value,x+14,232,25,'#263b31',600);
}
export function makeProjectTexture(project:Project,index:number): HTMLCanvasElement {
  const c=document.createElement('canvas');c.width=W;c.height=H;const p=c.getContext('2d')!;
  box(p,0,0,W,H,palettes[index%palettes.length]);
  p.save();p.shadowColor='rgba(28,38,32,.15)';p.shadowBlur=30;p.shadowOffsetY=12;box(p,64,45,832,474,'#fff',17);p.restore();
  p.save();p.beginPath();p.roundRect(64,45,832,474,17);p.clip();
  box(p,65,46,830,57,'#fff');line(p,65,103,895,103);
  box(p,85,63,28,27,'#303c34',7);text(p,project.name.slice(0,1),94,77,16,'#fff',600);
  text(p,project.name,127,77,17,'#343d36',600);text(p,'PROJECT WORKSPACE',718,77,10,'#879087');
  const x=245;
  if(index===0){
    nav(p,['Overview','Components','Transfers','Certificates','Audit trail']);
    text(p,'COMPONENT / BMS-2026-001',x,130,11,'#849088');
    text(p,'Battery controller',x,157,26,'#27372e',600);text(p,'● On ledger',748,157,13,'#438659',600);
    ['Manufactured','Certified','In transit','Warehouse','Assembly'].forEach((v,i)=>{
      const a=x+24+i*120;if(i<4)line(p,a+18,216,a+102,216,'#d7dfd6');dot(p,a,216,19,i<3?'#d7eadb':'#f2f4f1');
      text(p,i<3?'✓':String(i+1),a-5,216,15,i<3?'#35744d':'#8d978c',600);text(p,v,a-26,253,12,'#77847a');
    });
    text(p,'Recent ledger events',x,302,17,'#35443a',600);
    ['Component registered','Certificate attached','Custody transferred','Shipment created'].forEach((s,i)=>{const y=336+i*39;line(p,x,y+20,864,y+20);dot(p,x+7,y,4,'#78a486');text(p,s,x+20,y,14);text(p,'#'+(284+i),779,y,12,'#879087');});
  }else if(index===1){
    nav(p,['Investigations','Failure history','Corrective actions','Evidence']);
    text(p,'INVESTIGATION / LOT 8F-204',x,130,11,'#849088');text(p,'Seal pressure variance',x,157,25,'#293b2d',600);
    ['Similar cases','Evidence linked','Confidence'].forEach((s,i)=>metric(p,x+i*201,s,['08','24','High'][i]));
    box(p,x,274,583,155,'#fff',8,'#e2e7e1');text(p,'Failure signal across recent batches',x+14,294,13,'#78877a');
    [31,54,42,74,61,88,57,69,38,92,63,78,49,66,84,45].forEach((v,i)=>box(p,x+15+i*34,414-v,22,v,'#96b69b',3));
    text(p,'RECALLED EVIDENCE',x,452,11,'#77857a');text(p,'Temperature drift preceded 3 similar failures',x,477,16,'#374b3d',500);
  }else if(index===2){
    nav(p,['Dashboard','Live logs','Blocked IPs','Rules','Settings']);
    text(p,'SECURITY OVERVIEW / LAST 24 HOURS',x,130,11,'#849088');text(p,'Activity monitor',x,157,25,'#263831',600);
    ['Login attempts','Failed logins','Blocked IPs'].forEach((s,i)=>metric(p,x+i*201,s,['1,284','37','04'][i]));
    text(p,'Recent activity',x,296,17,'#37453b',600);
    ['Failed login · 185.22.14.8','Password spray · 91.4.18.23','Successful login · 10.0.0.14','Failed login · 185.22.14.8'].forEach((s,i)=>{const y=333+i*39;line(p,x,y+18,864,y+18);dot(p,x+6,y,4,i===2?'#80a486':'#cc9888');text(p,s,x+19,y,14);text(p,i===2?'Allowed':'Blocked',775,y,13,i===2?'#4c8c63':'#ae6656');});
  }else if(index===3){
    box(p,90,128,462,363,'#fff',12,'#e6e7e3');box(p,570,128,300,363,'#fff',12,'#e6e7e3');
    text(p,'MESSAGE / INBOX',111,151,11,'#8f918a');text(p,'Your account needs attention',111,185,22,'#303833',600);
    text(p,'From: support@secure-alert.example',111,218,14,'#7d827c');
    text(p,'We noticed unusual activity.',111,274,16);text(p,'Verify your account to avoid restrictions.',111,302,16);
    box(p,110,331,417,39,'#fbefe8',7);text(p,'https://secure-alert.example/verify',120,350,14,'#ac6d52');
    box(p,111,403,145,28,'#f7eae2',6);text(p,'Urgency language',120,417,12,'#a16f57');
    text(p,'ANALYSIS RESULT',592,151,11,'#8f918a');p.beginPath();p.arc(720,256,65,0,Math.PI*2);p.strokeStyle='#e5a08b';p.lineWidth=9;p.stroke();text(p,'86',695,251,38,'#a85e4d',600);text(p,'/ 100',702,281,13,'#a85e4d');
    text(p,'High risk',682,348,18,'#a85e4d',600);['Urgency detected','Suspicious sender','Credential link'].forEach((s,i)=>{line(p,592,375+i*31,850,375+i*31);text(p,'0'+(i+1)+'   '+s,602,390+i*31,13,'#748078');});
  }else if(index===4){
    box(p,90,128,425,363,'#202b25',13);box(p,531,128,340,363,'#e8eee3',13);
    text(p,'CAMPUS / COMMAND LINE',109,151,11,'#9ab0a1');text(p,'campus@copilot:~$',109,202,17,'#a7cbb0',600);
    text(p,'find nearest library',109,234,18,'#e0ebe2');text(p,'Matching places near you',109,280,14,'#afc2b3');
    ['Central Library','Learning Commons','Research Block'].forEach((s,i)=>{const y=321+i*43;line(p,109,y+20,496,y+20,'#39473e');text(p,'0'+(i+1),109,y,13,'#7cac89');text(p,s,145,y,14,'#dbe7de');text(p,['0.4','0.8','1.2'][i]+' km',441,y,11,'#94a39a');});
    p.save();p.beginPath();p.roundRect(531,128,340,363,13);p.clip();for(let i=-2;i<7;i++){line(p,510,138+i*65,900,410+i*65,'#cbd9cb');line(p,565+i*68,105,760+i*68,515,'#d0ddcf');}
    p.strokeStyle='white';p.lineWidth=13;p.beginPath();p.moveTo(510,390);p.lineTo(900,190);p.moveTo(545,150);p.lineTo(850,510);p.stroke();dot(p,710,299,19,'white');dot(p,710,299,12,'#528969');box(p,734,286,65,25,'white',6);text(p,'Library',743,299,12,'#607563');p.restore();
  }else{
    box(p,65,104,830,414,'#faf7f1');text(p,'OBJECTS FOR EVERY DAY',388,132,11,'#9b8c76');
    p.font='30px Georgia, serif';p.fillStyle='#524b40';p.textAlign='center';p.fillText('Find your everyday favourite.',480,175);p.textAlign='left';
    const colors=['#e6ddd0','#dde5db','#e8dcd5'], forms=['#ae9b83','#92a18d','#bfa092'];
    ['THE EVERYDAY TOTE','STUDIO VASE','SOFT FORM MUG'].forEach((s,i)=>{
      const xx=104+i*258;box(p,xx,212,237,220,colors[i],8);p.save();p.shadowColor='rgba(70,53,42,.18)';p.shadowBlur=18;p.shadowOffsetY=10;
      if(i===0){box(p,xx+73,291,92,107,forms[i],13);p.beginPath();p.arc(xx+119,289,31,Math.PI,0);p.strokeStyle=forms[i];p.lineWidth=11;p.stroke();}
      else if(i===1){box(p,xx+89,279,59,116,forms[i],27);box(p,xx+103,261,31,48,forms[i],7);}
      else{box(p,xx+71,303,99,86,forms[i],15);p.beginPath();p.arc(xx+170,345,25,-Math.PI/2,Math.PI/2);p.lineWidth=9;p.strokeStyle=forms[i];p.stroke();}
      p.restore();text(p,s,xx,451,11,'#8e8170');text(p,['₹ 1,490','₹ 2,200','₹ 890'][i],xx,477,15,'#5c5144',600);
    });
  }
  p.restore();return c;
}
