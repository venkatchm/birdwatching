precision highp float;
varying vec3 p,n;
varying vec4 tint,clip;
varying vec2 st;
uniform float time,pass,mist,power,focus;
uniform vec3 eye,sun,shadowOrigin;
uniform sampler2D shadowMap;
#if defined(POOL) || defined(LAND)
uniform sampler2D wakes;
vec2 waveCell(vec2 pt){
  return (floor(pt)-floor(eye.xz)+vec2(40.25,32.5))/vec2(80.,64.);
}
bool inGrid(vec2 c){return c.x>0. && c.x<1. && c.y>0. && c.y<1.;}
#endif
float shadowed(){
  vec3 source=normalize(vec3(sun.x,.292,sun.z));
  vec3 u=normalize(cross(source,vec3(0.,1.,0.)));
  vec3 v=cross(u,source);
  vec3 d=p-shadowOrigin;
  vec2 coord=vec2(dot(u,d)/34.,dot(v,d)/17.)+.5;
  float z=.5-dot(source,d)/78.;
  float fade=smoothstep(.36,.493,max(abs(coord.x-.5),abs(coord.y-.5)));
  if(fade>=1.||abs(z-.5)>.47)return 0.;
  float shadow=0.;
  vec2 texel=vec2(.00072,.00144);
  for(int i=0;i<5;i++){
    float a=float(i)*2.4;
    vec2 sampleDepth=texture2D(shadowMap,coord+texel*vec2(cos(a),sin(a))).rg;
    float dz=z-dot(sampleDepth,vec2(1.,.003921569));
    shadow+=smoothstep(.00053,.00158,dz)*.2;
  }
  return shadow*(1.-fade);
}

float hash(vec2 p){
  vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
vec3 airColour(vec3 ray){
  float d=length(ray-sun);
  vec3 low=mix(vec3(.67,.733,.78),vec3(.992,.779,.612),exp(-d*1.62));
  return low+vec3(.192,.087,.018)*exp(-d*5.8);
}
vec3 haze(vec3 col){
  vec3 v=p-eye;
  float d=length(v);
  vec3 ray=v/d;
  float density=(.00345+.0086*mist)*mix(.54,1.,exp(-max(0.,p.y)*.1));
  float factor=exp(-max(0.,d-3.)*density);
  float veil=exp(-abs(p.y-.45)*.79)*smoothstep(8.,110.,d);
  factor*=1.-(.1+mist*.63)*veil;
  return mix(airColour(ray),col,clamp(factor,0.,1.));
}
vec4 photo(vec3 c,float d){
  if(pass==2.)return vec4(0.,0.,0.,1.);
  float blur=clamp(abs(1./max(.25,d)-1./focus)*max(power-1.,0.)*1.8,0.,1.);
  return vec4(c,blur);
}
vec3 lit(vec3 base,vec3 normal,float direct,float ao){
  vec3 amb=mix(vec3(.51,.424,.32),vec3(.65,.71,.77),.5+.5*normal.y);
  vec3 key=vec3(1.,.685,.37)*(.92-.51*mist);
  return base*(amb+key*max(direct,0.))*ao;
}
