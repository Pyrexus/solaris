export const corona = `
varying vec2 coord;
uniform float time;
void main(){
  vec2 xy=coord-.5;
  float dist=length(xy)*10.;
  float angle=atan(xy.y,xy.x);
  float curl=sin(18.*angle+time+dist*4.)*.15+sin(angle*37.-time)*.14+sin(angle*67.+time*2.)*.09;
  float arc=pow(.5+.5*sin(118.*angle+curl*8.+time),4.);
  float fall=max(0.,dist-1.);
  float flare=exp(-fall*9.)*(.62+curl+.24*arc);
  float rays=exp(-fall*3.)*(.24+curl*.22+arc*.055);
  float halo=exp(-fall*1.38)*.14;
  gl_FragColor=vec4(vec3(1.,.26,.026)*(flare+rays+halo)*(1.-smoothstep(2.,5.,dist)),1.);
  #include <colorspace_fragment>
}
`
