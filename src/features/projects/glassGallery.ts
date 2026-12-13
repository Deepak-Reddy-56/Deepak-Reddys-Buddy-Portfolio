import shaderSource from './glassLens.glsl?raw';
import { projects } from '../../content/projects';
import { makeProjectTexture } from './projectTextures';

const wrap = (n:number, count:number) => ((n % count) + count) % count;
const clamp = (n:number, lo:number, hi:number) => Math.min(hi,Math.max(lo,n));
const N = projects.length;
const ASPECT = 1;

type Events = { onActive:(index:number)=>void; onFocus:(open:boolean)=>void; onMode:(mode:'glass'|'flat')=>void };
type TileRect = { x:number; y:number; size:number };
type Lens = { draw:(input:HTMLCanvasElement, effect:number, tile:TileRect, wobble:number)=>void; dispose:()=>void };

function makeLens(canvas:HTMLCanvasElement): Lens | null {
  const gl = canvas.getContext('webgl', { alpha:false, antialias:false, depth:false, stencil:false, powerPreference:'low-power' });
  if(!gl) return null;
  const compile = (type:number, source:string) => {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh,source); gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(sh);gl.deleteShader(sh);throw new Error(log ?? 'Glass shader compile failed');}
    return sh;
  };
  let vs:WebGLShader|undefined, fs:WebGLShader|undefined, program:WebGLProgram|undefined;
  try{
    vs=compile(gl.VERTEX_SHADER,'attribute vec2 aPosition; varying vec2 vUv; void main(){vUv=aPosition*.5+.5;gl_Position=vec4(aPosition,0.,1.);}');
    fs=compile(gl.FRAGMENT_SHADER,shaderSource);
    program=gl.createProgram()!;gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)??'Glass shader link failed');
  }catch{
    if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);if(program)gl.deleteProgram(program);return null;
  }
  gl.deleteShader(vs);gl.deleteShader(fs);gl.useProgram(program);
  const buffer=gl.createBuffer()!;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
  const pos=gl.getAttribLocation(program,'aPosition');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  const texture=gl.createTexture()!;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  const uniforms=new Map<string,WebGLUniformLocation|null>();
  const location=(n:string)=>{if(!uniforms.has(n))uniforms.set(n,gl.getUniformLocation(program!,n));return uniforms.get(n)!;};
  const f=(n:string,v:number)=>gl.uniform1f(location(n),v);
  const i=(n:string,v:number)=>gl.uniform1i(location(n),v);
  const v2=(n:string,x:number,y:number)=>gl.uniform2f(location(n),x,y);
  i('uTex',0);
  return {
    draw(input,effect,tile,wobble){
      if(gl.isContextLost())return;
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,input);
      f('uAspect',canvas.width/canvas.height);
      v2('uCenter',tile.x/input.clientWidth,1-tile.y/input.clientHeight);
      f('uTileHalf',tile.size*.5/input.clientHeight);
      f('uEffect',effect);
      f('uWobble',wobble);
      gl.drawArrays(gl.TRIANGLES,0,6);
    },
    dispose(){gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program!);}
  };
}

export function createGlassGallery(mount:HTMLDivElement, events:Events) {
  const flat=document.createElement('canvas');
  const output=document.createElement('canvas');
  flat.setAttribute('aria-hidden','true');output.setAttribute('aria-hidden','true');
  flat.dataset.galleryCanvas='flat';output.dataset.galleryCanvas='glass';
  mount.append(flat,output);
  const ctx=flat.getContext('2d',{alpha:false});
  if(!ctx){flat.remove();output.remove();throw new Error('Canvas 2D unavailable');}
  const textures=projects.map(project => makeProjectTexture(project, () => queue()));
  let lens:Lens|null=null;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let preferReduced=reduced.matches;
  const updateMode=()=>{
    const mode=lens&&!preferReduced?'glass':'flat';
    output.style.visibility=mode==='glass'?'visible':'hidden';
    mount.dataset.renderMode=mode;
    events.onMode(mode);
  };
  try{lens=makeLens(output);}catch{lens=null;}
  updateMode();
  let W=1,H=1,scale=1,panelW=1,panelH=1,step=1,mobile=false;
  let current=0,target=0,velocity=0,energy=0,focus=0,focused=false,pendingFocus:number|null=null;
  let firstEntry=true, entry=0, lastActive=-1, frame=0,last=0, visible=false,destroyed=false;
  let wobble=0,wobbleVelocity=0;
  let wheelTimer=0, drag:{id:number,x:number,y:number,lastX:number,lastT:number,v:number,started:boolean,start:number}|null=null;
  let suppressClick=false;
  const queue=()=>{if(!frame&&visible&&!destroyed)frame=requestAnimationFrame(tick);};
  const setFocus=(open:boolean)=>{focused=open;pendingFocus=null;velocity=0;target=Math.round(current);events.onFocus(open);queue();};
  const stepBy=(delta:number)=>{if(focused)setFocus(false);pendingFocus=null;velocity=0;target=Math.round(target)+delta;queue();};
  const select=(index:number)=>{
    if(focused)setFocus(false);pendingFocus=null;velocity=0;
    const here=Math.round(target);let offset=wrap(index-wrap(here,N),N);if(offset>N/2)offset-=N;target=here+offset;queue();
  };
  const focusIndex=(index:number)=>{const here=Math.round(current);if(index===here&&Math.abs(current-here)<.02){setFocus(true);return;}pendingFocus=index;target=index;velocity=0;queue();};
  function resize(){
    W=mount.clientWidth||1;H=mount.clientHeight||1;mobile=W<700;
    scale=Math.min(devicePixelRatio||1,mobile?1.25:1.5,Math.sqrt(1350000/(W*H)));
    flat.width=output.width=Math.max(1,Math.round(W*scale));
    flat.height=output.height=Math.max(1,Math.round(H*scale));
    panelW=Math.min(W*(mobile?.78:.32),440,H-70);
    panelH=panelW/ASPECT;step=panelW*.94+(mobile?8:12);queue();
  }
  function draw(){
    if(!ctx)return;
    ctx.setTransform(scale,0,0,scale,0,0);ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,H);
    const centre=Math.round(current);
    const shrink=1-energy*.15;
    const enter=preferReduced?1:entry;
    const ease=1-Math.pow(1-enter,3);
    const panelScale=.78+.22*ease;
    let activeTile:TileRect|null=null;
    for(let n=centre-3;n<=centre+3;n++){
      const relative=n-current;
      let x=W/2+relative*step;
      const active=n===centre;
      let w=panelW*shrink*panelScale, h=panelH*shrink*panelScale;
      let y=H/2+(1-ease)*H*.32;
      let alpha=ease;
      if(focus>.001){
        if(active){w*=1+focus*Math.max(0,Math.min(.24,(W-20)/panelW-1,(H-18)/panelH-1));h=w/ASPECT;x+= (W/2-x)*focus;}
        else{y+=focus*H*.85;alpha*=1-focus;}
      }
      if(x+w/2<0||x-w/2>W||alpha<.001)continue;
      if(active)activeTile={x,y,size:w};
      ctx.globalAlpha=alpha;
      ctx.save();
      // Canvas-only devices retain a small elastic shear instead of losing
      // the effect altogether. Reduced-motion users get still cards.
      if(active&&!lens&&!preferReduced){
        const bend=wobble*(1-focus);
        ctx.translate(x,y);
        ctx.transform(1+.018*Math.abs(bend),-.035*bend,.065*bend,1-.025*Math.abs(bend),0,0);
        ctx.drawImage(textures[wrap(n,N)],-w/2,-h/2,w,h);
      }else{
        ctx.drawImage(textures[wrap(n,N)],x-w/2,y-h/2,w,h);
      }
      ctx.restore();
      ctx.globalAlpha=1;
    }
    if(lens&&!preferReduced&&activeTile)lens.draw(flat,(1-focus)*ease,activeTile,wobble);
  }
  function tick(now:number){
    frame=0;if(!visible||destroyed)return;
    const dt=last?Math.min(50,now-last):16.67;last=now;
    const k=dt/16.67;
    if(!drag?.started&&Math.abs(velocity)>.001){target+=velocity*k;velocity*=Math.pow(.865,k);if(Math.abs(velocity)<.003){velocity=0;target=Math.round(target);}}
    if(!drag?.started&&!wheelTimer&&velocity===0&&pendingFocus===null&&!focused)target=Math.round(target);
    const diff=target-current;const follow=preferReduced?1:1-Math.pow(drag?.started?.68:.91,k);
    const oldCurrent=current;
    current+=diff*follow;
    if(Math.abs(target-current)<.001&&velocity===0)current=target;
    if(Math.abs(current)>10000&&!drag){const loops=Math.trunc(current/N)*N;current-=loops;target-=loops;if(pendingFocus!==null)pendingFocus-=loops;}
    energy+=((clamp(Math.abs(diff)*.16,0,1))-energy)*(1-Math.pow(.85,k));
    // A damped spring reacts to actual strip movement. Small substeps keep
    // the glass elastic without instability on slower mobile frames.
    const drive=preferReduced?0:clamp((current-oldCurrent)*15/Math.max(k,.1),-1,1);
    const substeps=Math.max(1,Math.ceil(k)),h=k/substeps;
    for(let i=0;i<substeps;i++){
      wobbleVelocity+=(drive*.83-wobble)*.135*h;
      wobbleVelocity*=Math.pow(.87,h);
      wobble+=wobbleVelocity*h;
    }
    wobble=clamp(wobble,-1,1);
    if(preferReduced||(Math.abs(wobble)<.001&&Math.abs(wobbleVelocity)<.001&&Math.abs(drive)<.001)){wobble=0;wobbleVelocity=0;}
    focus+=(Number(focused)-focus)*(preferReduced?1:1-Math.pow(.86,k));
    if(Math.abs(Number(focused)-focus)<.001)focus=Number(focused);
    entry=Math.min(1,entry+dt/900);
    const index=wrap(Math.round(current),N);
    if(index!==lastActive){lastActive=index;events.onActive(index);}
    if(pendingFocus!==null&&Math.abs(current-pendingFocus)<.012){current=pendingFocus;setFocus(true);}
    draw();
    if(drag?.started||wheelTimer||velocity!==0||Math.abs(current-target)>.001||Math.abs(Number(focused)-focus)>.001||entry<1||energy>.003||Math.abs(wobble)>.001||Math.abs(wobbleVelocity)>.001)queue();
    else last=0;
  }
  const observer=new ResizeObserver(resize);observer.observe(mount);
  const intersection=new IntersectionObserver(entries=>{
    visible=entries.some(e=>e.isIntersecting);
    if(visible){if(firstEntry){firstEntry=false;entry=preferReduced?1:0;}queue();}
    else{if(frame)cancelAnimationFrame(frame);frame=0;last=0;}
  },{rootMargin:'80px 0px'});
  intersection.observe(mount);
  const motion=()=>{preferReduced=reduced.matches;updateMode();queue();};reduced.addEventListener('change',motion);
  const contextLost=(event:Event)=>{event.preventDefault();lens?.dispose();lens=null;updateMode();queue();};
  output.addEventListener('webglcontextlost',contextLost);
  const down=(e:PointerEvent)=>{
    if(!e.isPrimary||e.button!==0)return;
    suppressClick=false;velocity=0;
    if(focused)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastT:performance.now(),v:0,started:false,start:Math.round(target)};
  };
  const move=(e:PointerEvent)=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.started&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)*1.15){
      drag.started=true;suppressClick=true;pendingFocus=null;mount.dataset.dragging='';
      try{mount.setPointerCapture(e.pointerId);}catch{}
      drag.lastX=drag.x;drag.lastT=performance.now()-16;
    }
    if(!drag.started)return;
    const now=performance.now(),delta=e.clientX-drag.lastX;
    const gain=e.pointerType==='touch'?1.45:1.65;
    const amount=-delta/step*gain;
    target+=amount;drag.v=drag.v*.45+amount*16.67/Math.max(10,now-drag.lastT)*.55;
    drag.lastX=e.clientX;drag.lastT=now;queue();
  };
  const end=(e:PointerEvent,cancel=false)=>{
    if(!drag||drag.id!==e.pointerId)return;
    const d=drag;drag=null;delete mount.dataset.dragging;
    if(d.started){
      const deliberate=!cancel&&Math.abs(e.clientX-d.x)>Math.min(52,W*.12);
      const forceStep=deliberate&&Math.round(target)===d.start;
      if(forceStep)target=d.start+(e.clientX<d.x?1:-1);
      velocity=!forceStep&&!cancel&&performance.now()-d.lastT<100?clamp(d.v,-.18,.18):0;
      if(velocity===0)target=Math.round(target);queue();
    }
    if(mount.hasPointerCapture(e.pointerId))mount.releasePointerCapture(e.pointerId);
  };
  const up=(e:PointerEvent)=>end(e);
  const cancel=(e:PointerEvent)=>end(e,true);
  const lost=(e:PointerEvent)=>{if(e.target===mount)end(e,true);};
  const click=(e:MouseEvent)=>{
    if(suppressClick){suppressClick=false;e.preventDefault();return;}
    if(focused){setFocus(false);return;}
    const rect=mount.getBoundingClientRect();const x=e.clientX-rect.left-W/2,y=e.clientY-rect.top-H/2;
    if(Math.abs(y)>panelH/2+12)return;
    const index=Math.round(current+x/step);
    if(Math.abs(x-(index-current)*step)<panelW/2+5)focusIndex(index);
  };
  const wheel=(e:WheelEvent)=>{
    // Leave ordinary page scrolling alone. Horizontal trackpad or Shift+wheel
    // browses projects, without trapping visitors in the section.
    const dx=e.shiftKey?(e.deltaX||e.deltaY):e.deltaX;
    if(focused||Math.abs(dx)<Math.abs(e.deltaY)*.7&&!e.shiftKey||Math.abs(dx)<.5)return;
    e.preventDefault();pendingFocus=null;velocity=0;
    target+=dx*(e.deltaMode===1?16:1)/step*1.4;window.clearTimeout(wheelTimer);
    wheelTimer=window.setTimeout(()=>{wheelTimer=0;target=Math.round(target);queue();},120);queue();
  };
  mount.addEventListener('pointerdown',down);mount.addEventListener('pointermove',move);
  mount.addEventListener('pointerup',up);mount.addEventListener('pointercancel',cancel);
  mount.addEventListener('lostpointercapture',lost);mount.addEventListener('click',click);
  mount.addEventListener('wheel',wheel,{passive:false});
  resize();
  return {
    step:stepBy, select, toggleFocus:()=>focused?setFocus(false):focusIndex(Math.round(current)),
    closeFocus:()=>{if(focused)setFocus(false);},
    destroy(){
      destroyed=true;observer.disconnect();intersection.disconnect();reduced.removeEventListener('change',motion);
      if(frame)cancelAnimationFrame(frame);window.clearTimeout(wheelTimer);
      mount.removeEventListener('pointerdown',down);mount.removeEventListener('pointermove',move);
      mount.removeEventListener('pointerup',up);mount.removeEventListener('pointercancel',cancel);
      mount.removeEventListener('lostpointercapture',lost);mount.removeEventListener('click',click);mount.removeEventListener('wheel',wheel);
      output.removeEventListener('webglcontextlost',contextLost);lens?.dispose();
      flat.remove();output.remove();delete mount.dataset.renderMode;delete mount.dataset.dragging;
    }
  };
}
