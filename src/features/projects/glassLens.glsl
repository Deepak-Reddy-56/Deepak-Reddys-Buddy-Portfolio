// Rounded-box distance adapted from the MIT-licensed liquid-glass-carousel.
// Original attribution: THIRD_PARTY_LICENSES/liquid-glass-carousel.txt.
// This pass is deliberately bounded by the active artwork's physical card.
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uCenter;
uniform float uAspect;
uniform float uTileHalf;
uniform float uTime;
uniform float uEffect;
uniform float uWobble;
uniform float uDispersion;

float sdRoundBox(vec2 p, vec2 b, float r){
  vec2 q=abs(p)-b+r;
  return min(max(q.x,q.y),0.0)+length(max(q,0.0))-r;
}
vec2 screenUV(vec2 p){return uCenter+vec2(p.x/uAspect,p.y)*uTileHalf;}
// Keep all refracted samples inside the same square artwork, including at
// the corners, so another project can never leak into the glass.
vec2 sampleUV(vec2 p){return screenUV(clamp(p,vec2(-.985),vec2(.985)));}

void main(){
  vec3 original=texture2D(uTex,vUv).rgb;
  if(uEffect<.001||uTileHalf<.0001){gl_FragColor=vec4(original,1.);return;}
  vec2 p=(vUv-uCenter)*vec2(uAspect,1.)/uTileHalf;
  // Generated artwork has a physical rounded card inset inside its square
  // background: x approximately 12%–88%, y approximately 11%–89%.
  vec2 q=p-vec2(0.,-.005);
  float hard=sdRoundBox(q,vec2(.757,.778),.155);
  if(hard>=0.){gl_FragColor=vec4(original,1.);return;}

  float a=atan(q.y,q.x+.00001);
  float bend=uWobble*(.019*sin(2.*a+uTime*3.)+.012*sin(3.*a-uTime*2.4));
  vec2 jelly=q+vec2(q.y*q.y*uWobble*.025, q.x*uWobble*.022);
  // The moving inner rim has a hard stationary outer boundary.
  float d=sdRoundBox(jelly,vec2(.725,.744),.150)+bend;
  float mask=1.-smoothstep(-.015,0.,hard);
  float rim=exp(-pow((d+.028)/.043,2.));
  float shoulder=exp(-pow((d+.087)/.072,2.));
  vec2 normal=normalize(vec2(
    sdRoundBox(jelly+vec2(.003,0.),vec2(.725,.744),.150)-sdRoundBox(jelly-vec2(.003,0.),vec2(.725,.744),.150),
    sdRoundBox(jelly+vec2(0.,.003),vec2(.725,.744),.150)-sdRoundBox(jelly-vec2(0.,.003),vec2(.725,.744),.150)
  )+vec2(.00001));
  // The central image stays sharp; only the narrow edge bends like glass.
  vec2 displaced=p-normal*(.023*rim+.016*shoulder)
    +vec2(uWobble*.012*sin(q.y*5.),uWobble*.008*sin(q.x*5.))*shoulder;
  vec2 split=normal*.0035*uDispersion*rim;
  vec3 glass=vec3(texture2D(uTex,sampleUV(displaced+split)).r,
                  texture2D(uTex,sampleUV(displaced)).g,
                  texture2D(uTex,sampleUV(displaced-split)).b);
  float light=dot(normal,normalize(vec2(-.65,.76)));
  // A thin directional specular edge and a softer opposing inner shadow.
  float spec=pow(max(light,0.),2.)*rim*.29;
  float shade=pow(max(-light,0.),2.)*shoulder*.105;
  float glint=exp(-pow((d+.006)/.009,2.))*(.12+.12*max(light,0.));
  glass=glass*(1.-shade)+vec3(spec+glint);
  glass+=vec3(.005,.012,.017)*rim;
  gl_FragColor=vec4(mix(original,clamp(glass,0.,1.),mask*uEffect),1.);
}
