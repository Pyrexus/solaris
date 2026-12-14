export const vertex = `varying vec2 coord;
varying vec3 localPos;
varying vec3 eye;
void main(){
  coord=uv;
  localPos=position;
  eye=(-modelViewMatrix[3].xyz*mat3(modelViewMatrix))/dot(modelViewMatrix[0].xyz,modelViewMatrix[0].xyz);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`
export const surface = `
varying vec2 coord;
varying vec3 localPos;
varying vec3 eye;
uniform sampler2D atlas, night, clouds, rings;
uniform float time, kind, loaded, hasClouds, hasNight;
uniform vec3 lightDir, tint, air;
float hash(vec2 value){return fract(sin(dot(value,vec2(12.9898,78.233)))*43758.54);}
float noise(vec2 value){
  vec2 base=floor(value), f=fract(value);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(base),hash(base+vec2(1,0)),f.x),mix(hash(base+vec2(0,1)),hash(base+1.),f.x),f.y);
}
void main(){
  vec3 normal=normalize(localPos);
  vec3 viewDir=normalize(eye-normal);
  float limb=1.-max(0.,dot(normal,viewDir));
  vec2 uv=coord;
  if(kind==1.){
    uv+=.004*vec2(sin(uv.y*81.+time),cos(uv.x*62.+time*.8));
    vec3 map=texture2D(atlas,uv).rgb;
    float cell=noise(uv*vec2(290.,145.)+time*.45);
    float heat=mix(noise(uv*vec2(63.,32.)+cell*.7),map.g,loaded);
    vec3 fire=mix(vec3(1.,.11,.003), vec3(2.1,1.13,.28), clamp(heat*1.35+cell*.29,0.,1.));
    gl_FragColor=vec4(fire*(1.2-.45*pow(limb,2.)),1.);
  } else {
    if(kind==3.) uv.x+=sin(uv.y*75.+time*.035)*.0025;
    vec3 albedo=texture2D(atlas,uv).rgb;
    if(loaded<.5){
      vec2 shape=kind==3.?vec2(3.,90.):vec2(64.,32.);
      albedo=tint*(.25+.9*noise(uv*shape)+.38*noise(uv*shape*6.));
    }
    float cosine=dot(normal,lightDir);
    float day=smoothstep(-.12,.18,cosine);
    float diffuse=pow(max(.0,cosine),.63);
    vec3 emit=vec3(0.);
    if(kind==2.){
      vec2 drift=vec2(uv.x+time*.007,uv.y);
      float cover=texture2D(clouds,drift).r*hasClouds;
      float ocean=step(albedo.r*2.,albedo.b);
      float shine=pow(max(0.,dot(reflect(-lightDir,normal),viewDir)),35.);
      albedo=mix(albedo*1.27,vec3(1.),cover*.93);
      emit=texture2D(night,uv).rgb*(1.-smoothstep(-.26,.07,cosine))*hasNight*1.65+vec3(.34,.5,.63)*shine*ocean*day;
    }
    if(kind==4. && normal.y*lightDir.y<0.){
      vec3 hit=normal-lightDir*normal.y/lightDir.y;
      float radial=(length(hit)-1.11)/1.22;
      if(radial>0. && radial<1.) diffuse*=1.-.73*texture2D(rings,vec2(radial,.5)).a;
    }
    vec3 color=albedo*(.023+1.34*diffuse)+emit;
    color+=air*pow(limb,3.6)*(.08+day*.94);
    gl_FragColor=vec4(color,1.);
  }
  #include <colorspace_fragment>
}
`
export const ringFragment = `
varying vec3 localPos;
uniform sampler2D rings;
uniform float uranus, loaded;
uniform vec3 lightDir;
void main(){
  float radial=(length(localPos)-1.11)/1.22;
  vec4 color=texture2D(rings,vec2(radial,.5));
  if(loaded<.5) color=vec4(.65,.54,.43,.42+.28*sin(450.*radial));
  if(uranus>.5){
    float gaps=pow(.5+.5*cos(radial*133.),9.);
    color=vec4(.5,.69,.73,gaps*.4);
  }
  float shade=smoothstep(.965,1.03,length(localPos-lightDir*min(0.,dot(localPos,lightDir))));
  gl_FragColor=vec4(color.rgb*(.08+shade*.91),color.a);
  #include <colorspace_fragment>
}
`
