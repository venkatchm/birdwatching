uniform sampler2D mirrorMap,ripple;
uniform vec4 ring0,ring1,ring2,ring3;

// A low circular wave from each footfall. The sign distinguishes the
// longer wake of a swimming cormorant from a wader standing in the pool.
vec3 ring(vec4 source) {
  if(source.w==0.)return vec3(0.);
  vec2 d=p.xz-source.xy;
  float r=length(d);
  if(r>2.45)return vec3(0.);
  float phase=fract(time*.47+source.z);
  float ripple=r+.0036*sin(19.*d.x+time)+.0054*sin(17.*d.y+time*.94+1.3*sin(d.x*21.));
  float f=ripple-1.03*phase;
  float wave=sin(f*63.)*exp(-f*f*41.)*sin(phase*3.14159);
  float shadow=exp(-r*r*44.);
  float strength=abs(source.w);
  if(source.w<0.){
    vec2 heading=vec2(sin(source.z),cos(source.z));
    float along=-dot(d,heading);
    float side=abs(dot(d,vec2(heading.y,-heading.x)));
    float v=side-along*.38-.086;
    float crest=sin(v*56.+.63*sin(time*5.1))*exp(-v*v*86.);
    float atten=(1.-smoothstep(0.,2.16,along))*smoothstep(-.24,.11,along);
    wave=.39*wave+crest*atten;
    shadow+=exp(-side*side*98.-along*along*16.);
  }else if(strength>1.){
    float drop=ripple-source.z;
    float crest=sin(drop*69.)*exp(-drop*drop*98.);
    wave=.56*crest*(1.-smoothstep(.36,.796,source.z));
  }
  return vec3(d/max(.017,r)*strength*wave,shadow);
}
vec3 nearby(vec4 source){
  if(source.w==0.)return vec3(0.);
  float w=abs(source.w);
  vec2 d=p.xz-source.xy;
  float r=length(d);
  if(source.w>4.){
    float t=source.z;
    float impulse=mod(w,4.);
    float crest=r-.776*t-.02*sin(t*2.+11.*d.y)*sin(12.*d.x);
    float strength=impulse*(1.-smoothstep(.094,1.61,t))*smoothstep(0.,.083,t);
    float pulse=sin(crest*65.)*exp(-93.*crest*crest);
    float foam=sin(89.*r-10.*t)*exp(-5.*r-3.1*t);
    float shade=step(8.,source.w)*exp(-r*r*141.);
    return vec3(d/max(.017,r)*strength*(pulse*1.18+foam*1.47),shade);
  }
  float phase=fract(time*.573+source.z*1.79);
  float radius=mix(.391,.846,min(w,1.));
  if(r>max(1.,w*1.47))return vec3(0.);
  float chop=.006*sin(21.*d.y+time*1.8)+.004*sin(27.*d.x-time*2.37)*sin(18.*d.y+time*.81);
  float offset=r-phase*radius+chop;
  float amp=sin(phase*3.14159)*(1.-smoothstep(.412,1.,r));
  float height=sin(offset*81.)*exp(-142.*offset*offset)*amp*w;
  float shade=exp(-dot(d,d)*141.);
  vec2 gradient=d/max(r,.007);
  if(source.w<0.){
    vec2 dir=vec2(sin(source.z),cos(source.z));
    vec2 local=vec2(abs(dot(d,vec2(dir.y,-dir.x))),-dot(d,dir));
    local/=max(.564,w);
    // The leading feather of the wake runs along the flanks, then
    // separates into two bending arms. Resolve the slope across each
    // arm so it bends the reflection instead of painting a bright line.
    float edge=local.x-.37*local.y-.086+chop*(.36+local.y);
    float stern=(1.-smoothstep(.46,1.43,local.y))*smoothstep(-.163,.23,local.y);
    float peak=exp(-edge*edge*153.);
    float arm=peak*stern*sin(edge*74.+.7*sin(time*4.32+local.y*8.))*.88;
    vec2 lateral=vec2(dir.y,-dir.x);
    vec2 axis=sign(dot(lateral,d))*lateral+.37*dir;
    float bow=length(vec2(local.x*1.33,local.y+.064));
    float crest=exp(-580.*(bow-.129)*(bow-.129))*sin((bow-.125)*73.);
    shade+=exp(-local.x*local.x*133.-local.y*local.y*48.)*1.82;
    return vec3(gradient*(height*.27+crest*.42)+axis*arm,shade);
  }
  return vec3(gradient*height,shade);
}
void main(){
  if(pass==2.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  vec3 ray=normalize(p-eye);
  float dist=length(p-eye);
  vec2 uv=clip.xy/clip.w*.5+.5;
  vec2 drift=vec2(time*.017,time*.0032);
  vec3 a=texture2D(ripple,p.xz*.128+drift).rgb-.5;
  vec3 b=texture2D(ripple,p.xz*.356-drift*1.26).rgb-.5;
  vec3 c=texture2D(ripple,p.zx*.637+drift*1.89).rgb-.5;
  vec2 wind=(a.xy+b.xy*.62+c.yx*.47)*vec2(.122,.117);
  vec3 capillary=texture2D(ripple,p.zx*1.318+drift.yx*2.69).rgb-.5;
  float gust=smoothstep(-.43,.34,a.z+b.z*.37+.074*c.z);
  wind+=capillary.yx*vec2(.054,.041)*(.51+gust);
  wind*=mix(.62,1.61,gust);
  vec3 wake=ring(ring0)+ring(ring1)+ring(ring2)+ring(ring3);
  vec2 cell=waveCell(p.xz);
  if(inGrid(cell)){
    vec4 source=texture2D(wakes,cell);
    vec4 peer=texture2D(wakes,cell+vec2(1./160.,0.));
    wake+=nearby(source)+nearby(peer);
  }
  vec2 slope=wind*(1.-mist*.49)+wake.xy*.047;
  vec3 normal=normalize(vec3(slope.x,1.,slope.y));
  vec3 reflected=reflect(ray,normal);
  vec2 disturb=vec2(dot(vec2(ray.z,-ray.x),slope),dot(ray.xz,slope));
  disturb*=vec2(.23,.826)*min(power,6.)*(.31+.62*smoothstep(2.,22.,dist));
  vec3 sky=texture2D(mirrorMap,clamp(uv+disturb,vec2(.001),vec2(.999))).rgb;
  float shallow=1.-smoothstep(.012,.19,st.x);
  vec3 body=mix(vec3(.101,.209,.166),vec3(.255,.263,.142),shallow);
  float fresnel=pow(clamp(1.-abs(dot(normal,ray)),0.,1.),3.3);
  vec3 col=mix(body,sky*vec3(.911,.956,.991),.255+.609*fresnel);
  // Short transverse ripples break up uniform patches of reflected sky.
  // The gradients vanish with the mip levels. Broad gusts survive at a
  // distance and remain coherent while turning or using the binoculars.
  float crosswind=capillary.y-.46*capillary.x+.43*b.x+.25*c.y;
  float facets=dot(slope,ray.xz)*.66+crosswind*(.071+.097*gust);
  col+=.018*(a.z+.19)+vec3(.83,.94,1.)*facets*(.45+.62*fresnel)*(1.-mist*.48);
  col+=.085*vec3(.66,.82,.97)*abs(wake.y+.62*wake.x);
  col*=1.-.232*min(wake.z,1.);
  // Unresolved capillary waves scatter the sun in a narrow broken path,
  // with calm patches between gusts. Keep highlights off the opposite bank.
  float d=length(reflected-sun);
  float shine=exp(-d*d*1770.)+exp(-d*d*175.)*.079;
  float side=dot(reflected.xz,vec2(sun.z,-sun.x));
  float facing=max(0.,dot(sun.xz,reflected.xz));
  float glint=dot(wind,-sun.xz)*26.+.14*c.z+.37*b.z+.09*a.z;
  float band=facing*exp(-side*side*346.-max(0.,reflected.y-sun.y)*8.5);
  float glitter=smoothstep(.27,.42,glint+.18*c.x);
  float light=(shine*1.28+band*(.136+glitter*1.88))*(1.-mist*.76);
  col+=vec3(1.,.726,.369)*light;
  col=mix(col,airColour(ray),1.-exp(-dist*(.00091+.0031*mist)));
  if(dist<29.)col*=1.-.174*shadowed();
  gl_FragColor=photo(col,dist);
}
