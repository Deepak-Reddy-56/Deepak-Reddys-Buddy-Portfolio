// Borderless elastic tile. The original MIT attribution is retained in
// THIRD_PARTY_LICENSES/liquid-glass-carousel.txt.
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uCenter;
uniform float uAspect;
uniform float uTileHalf;
uniform float uEffect;
uniform float uWobble;

void main(){
  vec2 p=(vUv-uCenter)*vec2(uAspect,1.)/max(uTileHalf,.0001);
  float extent=max(abs(p.x),abs(p.y));
  // At rest the artwork is completely unchanged. During travel, bend the
  // actual silhouette, contents and soft shadow together, with no rim.
  float strength=uWobble*uEffect;
  if(extent>=1. || abs(strength)<.0001){
    gl_FragColor=texture2D(uTex,vUv);return;
  }
  float windowWeight=1.-smoothstep(.87,1.,extent);
  // Inverse deformation: opposite ends lag the card's motion, while the
  // centre stays nearly fixed. A slight squeeze and bow give elastic mass.
  float bend=p.y*p.y-.27;
  vec2 displacement=vec2(
    strength*(.11*bend+.055*p.y+.030*p.x),
    strength*(.055*p.x-.045*p.x*p.y)
  );
  vec2 samplePoint=p+displacement*windowWeight;
  vec2 uv=uCenter+vec2(samplePoint.x/uAspect,samplePoint.y)*uTileHalf;
  gl_FragColor=texture2D(uTex,uv);
}
