uniform sampler2D bark,timber,leaves;
void main(){
  if(pass==1. && p.y<-.003)discard;
  vec3 ray=normalize(p-eye);
  vec3 normal=normalize(n);
  vec3 base=tint.rgb;
  float edge=pow(1.-abs(dot(normal,-ray)),3.);
  float strength=dot(normal,sun);
  vec3 col;
  #if defined(SPRIG)
    vec4 group=texture2D(leaves,st);
    if(group.a<.295)discard;
    base*=group.rgb;
    float height=smoothstep(.18,.75,fract(st.y*2.));
    float through=pow(max(0.,dot(ray,sun)),3.);
    float sunlit=clamp(.35+strength*.63,0.,1.);
    col=lit(base,normal,sunlit,1.-.17*height);
    col+=base*vec3(.53,.354,.092)*(1.-height*.6)*through;
    col+=vec3(.16,.137,.053)*smoothstep(.69,.95,group.r)*sunlit;
  #elif defined(FOLIAGE) || defined(LEAF) || defined(SPRITE)
    #ifdef SPRITE
      vec4 sampleColour=texture2D(leaves,st);
      if(sampleColour.a<.41)discard;
      base*=sampleColour.rgb;
    #else
      float vein=sin(st.x*23.+st.y*2.1)*.027+.088*smoothstep(.0,.14,.127-abs(st.x-.5));
      if(length(p-eye)<9.*min(power,3.)){
        float grain=hash(floor(vec2(p.x*170.+p.z*271.,p.y*324.)));
        float fleck=noise(st*vec2(6.,43.));
        vein+=(grain-.54)*.16+(fleck-.63)*.28;
        #ifdef LEAF
          float vein2=sin(abs(st.x-.5)*14.-st.y*38.);
          vein+=.035*vein2-.25*abs(st.x-.5);
        #endif
      }
      if(st.x>=6. && st.x<=7.){
        float d=abs(st.x-6.5);
        float veinAngle=st.y-d*(.67+.535*st.y)-d*d*.471;
        float rib=abs(fract(veinAngle*8.)-.5);
        vein=.215*(1.-smoothstep(.002,.022,d));
        vein+=.072*(1.-smoothstep(.0,.077,rib))*(1.-st.y*.66);
        vein+=.14*(noise(st*vec2(37.,32.))-.51);
        vein+=.18*(noise(st*vec2(11.,14.))-.5);
        vein-=.203*smoothstep(.371,.48,d);
        base+=.032*pow(abs(dot(normal,normalize(sun-ray))),18.);
      }
      base*=1.+vein;
    #endif
    float light=abs(strength);
    float scatter=pow(max(0.,dot(ray,sun)),5.)*(1.-mist*.58);
    float high=smoothstep(.02,.8,st.y);
    col=lit(base,normal,light*(high*.66+.27),.84);
    col+=vec3(1.,.681,.268)*base.r*(.095+high*.31)*scatter;
    col+=vec3(.31,.225,.095)*edge*scatter*high;
    #ifdef LEAF
      col+=.193*pow(max(.0,abs(dot(normal,normalize(sun-ray)))),16.);
      col*=.79+.34*smoothstep(.0,.07,p.y);
    #endif
  #elif defined(DEW)
    col=mix(vec3(.36,.39,.42),vec3(1.,.95,.82),clamp(edge+.56*normal.y+.62*strength+.32,.0,1.));
  #elif defined(CITY)
    float pattern=hash(floor(st*vec2(.265,.35)));
    vec2 b=fract(st*vec2(.265,.35));
    float glass=step(.21,b.y)*step(.095,b.x);
    vec3 windowCol=mix(vec3(.233,.36,.42),vec3(.47,.49,.511),pattern);
    if(tint.w>.5 && abs(n.y)<.5)base=mix(base,windowCol,glass*.96);
    col=lit(base,normal,strength,1.);
  #elif defined(WOOD)
    if(tint.w<-.5){
      float ring=st.y+.019*noise(st*vec2(4.,.6))+.03*sin(st.x*7.);
      float scar=smoothstep(.06,.19,fract(8.7*ring));
      base*=.56+.25*scar+.31*noise(st*vec2(4.,12.));
    }
    if(tint.w>1.5){
      float t=length(st)+noise(st*2.7)*.09;
      base*=.73+.136*sin(86.*t)+.113*noise(st*39.);
    }
    vec3 wood=tint.w>.5?texture2D(timber,st).rgb:texture2D(bark,st).rgb;
    if(abs(tint.w)<.5){
      float ridge=noise(st*vec2(76.,4.));
      float pit=noise(st*vec2(19.,3.));
      float dark=mix(.64,1.24,smoothstep(.23,.72,pit+.15*(ridge-.5)));
      wood*=mix(1.,dark,.56)*(.884+.21*ridge);
      wood+=.03*smoothstep(.58,.84,ridge);
    }
    col=lit(base*wood*1.59,normal,strength,.76+.24*smoothstep(-.05,.91,p.y));
    col+=.086*edge*vec3(1.,.7,.36);
    col*=.67+.33*smoothstep(-.06,.14,p.y);
  #elif defined(WIRE)
    vec2 axis=(st.x+vec2(st.y,-st.y)*.874)/.084;
    vec2 segment=fract(axis)-.5;
    float wire=min(abs(segment.x),abs(segment.y));
    float f=length(fwidth(axis));
    float fade=1.-smoothstep(.27,.86,f);
    if(fade<.06 || wire>.023*fade)discard;
    float thread=step(abs(segment.x),abs(segment.y));
    float sheen=smoothstep(.004,.016,wire);
    col=lit(base,normal,abs(strength),1.)+vec3(.11,.15,.13)*sheen;
    col*=.85+.13*sin((axis.x+axis.y)*1.57+thread*3.);
  #elif defined(IRON)
    float oxide=noise(st*vec2(177.,77.))+.24*noise(st*11.);
    base=mix(base,vec3(.31,.214,.13),smoothstep(.817,.941,oxide));
    col=lit(base,normal,strength,.98)+.31*pow(max(.0,dot(normal,normalize(sun-ray))),36.)+.06*edge;
  #elif defined(STONE)
    if(tint.a>1.5){
      vec2 uv=vec2(p.x+p.z*.79,p.y+p.x*.48);
      float d=noise(uv*109.)-.5;
      float pit=noise(uv*13.37);
      float damp=(1.-smoothstep(.36,1.,p.y+.33*pit))*.48;
      base=mix(base,base*vec3(.48,.591,.39),damp);
      base*=.861+.21*pit+.43*d-.21*smoothstep(.76,.993,noise(uv*63.13));
    }
    col=lit(base,normal,strength,1.);
  #else
    col=lit(base,normal,strength,1.);
  #endif
  #ifndef CITY
    if(length(p-eye)<28.)col*=1.-shadowed()*vec3(.42,.344,.287);
  #endif
  gl_FragColor=photo(haze(col),length(p-eye));
}
