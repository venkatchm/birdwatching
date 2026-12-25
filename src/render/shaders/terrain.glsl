uniform sampler2D soil,soilN,track,trackN,shadeLeaves;
uniform vec4 foot0,foot1,foot2;
float footShade(vec4 foot){
  if(foot.w<.5)return 1.;
  vec2 d=(p.xz-foot.xy)/foot.w;
  if(dot(d,d)>.28)return 1.;
  vec2 dir=vec2(sin(foot.z),cos(foot.z));
  vec2 axis=vec2(dir.y,-dir.x);
  float near=exp(-dot(d,d)*737.);
  d+=sun.xz*.082;
  float dx=dot(d,dir),dz=dot(d,axis);
  float castShade=exp(-dx*dx*225.-dz*dz*465.);
  return 1.-.51*near-.32*castShade;
}
// Small three-toed impressions in the damp silt. Each curved trail has
// its own stride length and alternates left and right feet.
float toe(vec2 q, vec2 v){
  float u=clamp(dot(q,v)/dot(v,v),0.,1.);
  return length(q-u*v)+u*.0014;
}
float tracks(vec2 q,float seed){
  float stepSize=.116+.028*seed;
  float line=floor(q.y/stepSize+.5);
  float shift=hash(vec2(line,seed));
  float s=line*stepSize;
  if(abs(s)>1.7||shift>.881)return 1.;
  q.y-=s+.019*(shift-.5);
  q.x-=.084*sin(s*3.1+seed*7.)+.02*sign(mod(line,2.)-.5)+.028*shift;
  float turn=.318*cos(s*3.1+seed*7.)+.43*(shift-.5);
  vec2 d=mat2(1.,turn,-turn,1.)*q;
  d*=1.04+.632*shift;
  return min(toe(d,vec2(.0,.034)),min(toe(d,vec2(-.022,.021)),toe(d,vec2(.024,.022))));
}
// 2:1 blocks laid in alternating diagonal runs, in the local coordinates
// of the path. A worn bevel and irregular joints give them grazing relief.
vec4 paving(vec2 xy,vec3 grain){
  vec2 uv=mat2(.707107,-.707107,.707107,.707107)*xy/.105;
  vec2 tile=floor(uv),cell=fract(uv);
  float k=mod(tile.x-tile.y,4.);
  vec2 local=k<2.?cell+vec2(k,0.):cell.yx+vec2(3.-k,0.);
  vec2 key=k<2.?tile-vec2(k,0.):tile-vec2(0.,3.-k);
  vec2 d=min(local,vec2(2.,1.)-local);
  float border=min(d.x,d.y)+.016*(noise(uv*10.)-.5);
  float fine=1.-smoothstep(.136,.77,length(fwidth(uv)));
  float joint=1.-smoothstep(.008,.033,border);
  float bevel=smoothstep(.02,.043,border)*(1.-smoothstep(.043,.079,border));
  float orientation=d.x<d.y?sign(local.x-1.):sign(local.y-.5)*(k<2.?1.:-1.);
  float age=hash(key)*.177+noise(xy*1.96)*.157+noise(uv*17.)*.16-.212;
  vec3 blockColour=mix(vec3(.424,.419,.409),vec3(.512,.476,.416),hash(key-42.7));
  vec3 base=blockColour*(1.+age+dot(grain-.38,vec3(.36,.32,.17)));
  base=base*(1.-.57*joint+.187*bevel*orientation);
  return vec4(mix(vec3(.451,.442,.418),base,fine),fine*bevel*orientation);
}
void main(){
  if(pass==1. && p.y<-.002)discard;
  float lump=noise(p.xz*.59);
  float detail=noise(p.xz*5.9);
  float path=1.-smoothstep(1.05,1.82,abs(st.x)+.26*(detail-.48)+.46*(lump-.5));
  float wet=1.-smoothstep(.005,.15,p.y+.049*(detail-.55));
  vec2 u=p.xz*.695+vec2(.031,.061)*lump;
  vec2 v=vec2(st.x*.31,p.z*.274);
  vec3 dirt=texture2D(soil,u).rgb;
  dirt*=mix(vec3(.64,.63,.54),vec3(1.,.95,.82),lump);
  vec3 pathCol=texture2D(track,v).rgb;
  vec3 normalMap=mix(texture2D(soilN,u).rgb,texture2D(trackN,v).rgb,path);
  float grains=0.;
  float margin=(1.-path)*(1.-smoothstep(9.,16.,length(eye-p)));
  if(margin>.001){
    vec2 fine=mat2(.701,.713,-.713,.701)*p.xz*3.44;
    vec3 silt=texture2D(soil,fine).rgb;
    grains=dot(silt,vec3(.23,.67,.1))-.35;
    normalMap.xy+=margin*.51*(texture2D(soilN,fine).rg-.5);
    dirt*=1.+margin*(.083+1.06*grains);
  }
  vec3 normal=normalize(n+vec3(normalMap.r-.5,.0,normalMap.g-.5)*1.38);
  vec3 albedo=mix(dirt,pathCol*vec3(1.31,1.2,1.08),path);
  if(abs(st.x)<1.46){
    vec4 slab=paving(vec2(st.x,p.z),pathCol);
    normal=normalize(mix(vec3(0.,1.,0.),normal,.156)+vec3(.145,.0,.11)*slab.w);
    float leaves=smoothstep(1.09,1.45,abs(st.x))*(.21+.54*noise(p.xz*4.73));
    albedo=mix(slab.rgb,pathCol,leaves);
  }
  albedo*=.77+.34*noise(p.xz*.39)+.1*detail;
  vec3 col=lit(albedo,normal,.14+.88*dot(normal,sun),1.);
  col*=mix(1.,.65,wet);
  vec3 vdir=normalize(p-eye);
  float glint=pow(max(0.,dot(reflect(vdir,normal),sun)),18.);
  col+=vec3(.72,.55,.4)*wet*(.079+.66*glint);
  // Low films of water collect in the mud. Short ripples catch the sky
  // exactly where the edge of a pool breaks into wet ground.
  float film=(1.-smoothstep(.018,.073,p.y+.055*(lump-.48)+.04*(detail-.49)))*(1.-path);
  float glancing=pow(1.-max(.0,-vdir.y),3.);
  col=mix(col,airColour(vdir)*vec3(.6,.65,.67),film*(.126+.38*glancing));
  col+=film*vec3(.38,.35,.24)*smoothstep(.73,.973,glint);
  if(margin>.001){
    float level=.58*detail+.42*noise(p.xz*2.64+p.zx*.77)+.55*grains;
    float pool=(1.-smoothstep(.16,.276,level))*margin*wet;
    vec3 sky=airColour(vdir)*vec3(.67,.711,.76);
    col=mix(col,sky,pool*(.29+.52*glancing));
    col+=vec3(.12,.086,.054)*pool*smoothstep(.45,.89,glint);
    if(abs(p.z+28.)<2.42&&st.x>2.95&&st.x<7.15){
      vec2 q=p.xz+vec2(52.54,28.);
      float d=min(tracks(mat2(.89,-.456,.456,.89)*(q-vec2(.43,-.21)),.353),
                  tracks(mat2(-.616,-.788,.788,-.616)*(q+vec2(.51,-.32)),.922));
      float edge=smoothstep(.003,.006,d)*(1.-smoothstep(.005,.009,d));
      float fade=noise(p.xz*55.);
      float cleft=1.-smoothstep(.0019,.005,d+.0051*grains+.0024*(fade-.47));
      col*=1.+margin*(.15*edge-.401*cleft)*(.131+.45*detail+.51*fade);
    }
  }
  vec2 cell=waveCell(p.xz);
  if(p.y<.154 && inGrid(cell)){
    for(int i=0;i<2;i++){
      vec4 source=texture2D(wakes,cell+vec2(float(i)/160.,0.));
      if(source.w>0.&&(source.w<4.||source.w>=8.)){
        vec2 d=p.xz-source.xy;
        float stain=exp(-dot(d,d)*186.);
        d+=sun.xz*.154;
        col*=1.-.4*stain-.23*exp(-dot(d,d)*69.);
      }
    }
  }
  col*=footShade(foot0)*footShade(foot1)*footShade(foot2);
  // Soft overhead occlusion from different scales of leaf clusters. Direct
  // light is shadowed separately by the projecting branches and fronds.
  if(abs(st.x)<4.1){
    vec2 sampleAt=p.xz+vec2(.055,.03)*sin(p.z*.6+time*1.36+sin(p.x+time));
    float mass=texture2D(shadeLeaves,sampleAt*.204).a;
    float broken=texture2D(shadeLeaves,sampleAt*.527+vec2(.25,.1)).a;
    float mask=1.-smoothstep(2.41,4.1,abs(st.x));
    float cover=mask*(.14+.86*smoothstep(.19,.73,noise(p.xz*.28)))*(.55*mass+.45*broken);
    col*=mix(vec3(1.14,1.087,1.013),vec3(.51,.551,.635),cover);
  }
  float shade=shadowed();
  col*=1.-shade*vec3(.56,.45,.325);
  gl_FragColor=photo(haze(col),length(p-eye));
}
