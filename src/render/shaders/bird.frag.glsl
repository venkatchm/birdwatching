precision highp float;
varying vec3 albedo, norm, local, pos;
varying float part,dorsal;
uniform vec3 eye,sun;
uniform float mist,studio,pass,token,form,power,focus;

float hash21(vec2 p){
  vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),
     mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y);
}
float filaments(vec2 uv) {
  if(form==2.)uv*=2.45;
  uv.y+=1.86*noise(uv*.053)+.64*noise(uv*.21);
  float r=noise(uv*vec2(.23,2.4));
  float s=noise(uv*vec2(.087,.68));
  float o=noise(uv*vec2(.048,.133));
  float barb=noise(uv*vec2(.61,4.4));
  return ((r-.5)*.72+(s-.5)*.56+(o-.5)*.47+(barb-.5)*.39)
    * (1.-smoothstep(2.2,7.,length(fwidth(uv))));
}
float detail(vec3 p) {
  vec2 uv=vec2(p.z+.61*p.x,p.y-p.z*(form==2.?.39:.135)+abs(p.x)*.37);
  if(part==1. && form!=2. && p.y<(form==1.?270.:436.))uv=vec2(p.y,.73*p.x+p.z);
  if(part==4.)uv.y+=p.z*(form==0.?-.16:-.24);
  float cover=smoothstep(.47,.96,dorsal);
  if(part==2.)cover=1.;
  return mix(filaments(uv),filaments(vec2(p.z,p.x-p.z*.085)),cover);
}
void main(){
  if(pass==1. && pos.y<-.005)discard;
  if(pass==2.){
    // Submerged anatomy never counts against a swimming bird. Distinguish
    // head and neck geometry from the rest of the above-water silhouette.
    if(pos.y<-.005)discard;
    float landmark=part==1.||part>5.5?1.:0.;
    gl_FragColor=vec4(token/255.,landmark,0.,1.);
    return;
  }
  vec3 n=normalize(norm);
  vec3 v=normalize(eye-pos);
  if(dot(v,n)<0.)n=-n;
  vec3 h=normalize(sun+v);
  float ndl=dot(n,sun);
  float side=pow(1.-max(dot(n,v),0.),3.);
  float spec=max(dot(n,h),0.);
  float body=step(part,4.1);
  float plume=body*step(.1,abs(part-3.));
  float fuzz=detail(local)*plume;
  vec3 base=albedo;
  float dark=1.-smoothstep(.24,.78,base.g);
  base*=1.+fuzz*mix(.14,.39,dark);
  float light=clamp(.37+.61*ndl,.0,1.);
  vec3 ambient=mix(vec3(.56,.49,.427),vec3(.82,.86,.96),n.y*.5+.5);
  vec3 direct=vec3(1.,.775,.49)*light*(.61-.3*mist);
  vec3 col=base*(ambient+direct);
  col+=vec3(1.,.76,.46)*.52*side*smoothstep(-.5,.6,ndl);
  if(studio>.5){
    float fill=max(0.,dot(n,normalize(vec3(.22,.25,-.6))));
    vec3 tone=mix(vec3(.61,.544,.49),vec3(.74,.81,.905),n.y*.5+.5);
    col=base*(tone+vec3(.345,.30,.22)*light);
    col+=.126*fill*side;
    col+=vec3(.23,.255,.29)*pow(max(dot(n,normalize(vec3(.45,.77,-.56))),0.),5.)*dark;
  }
  float gloss=pow(spec,mix(14.,82.,1.-plume));
  col+=vec3(.138,.163,.18)*gloss*mix(.16,.93,dark)*body;
  col+=dark*plume*(max(n.y,0.)*.049+side*.087)*vec3(.75,.84,1.);
  col+=fuzz*.037;
  col-=max(vec3(0.),col-.91)*.52;
  if(part>5.5)col+=.52*gloss+vec3(.12,.135,.155)*side;
  float air=1.-exp(-length(eye-pos)*(.0032+.008*mist));
  col=mix(col,vec3(.94,.797,.68),air*(1.-studio));
  float blur=studio>.5?1.:clamp(abs(1./max(.25,length(eye-pos))-1./focus)*max(power-1.,0.)*1.8,0.,1.);
  gl_FragColor=vec4(clamp(col,0.,1.),blur);
}
