precision highp float;
attribute vec3 position, normal;
attribute vec4 color;
attribute vec2 uv;
uniform mat4 viewProjection,world;
uniform vec3 eye,sun,shadowOrigin;
uniform float time,pass,mist;
#ifdef INSTANCES
attribute vec4 world0,world1,world2,world3;
#endif
varying vec3 p,n;
varying vec4 tint,clip;
varying vec2 st;
void main(){
  mat4 model=world;
  #ifdef INSTANCES
    model=mat4(world0,world1,world2,world3);
  #endif
  vec4 full=model*vec4(position,1.);
  p=full.xyz;
  mat3 transform=mat3(model);
  #ifdef INSTANCES
    vec3 axes=vec3(dot(transform[0],transform[0]),dot(transform[1],transform[1]),dot(transform[2],transform[2]));
    n=normalize(transform*(normal/max(vec3(.000001),axes)));
  #else
    n=normalize(transform*normal);
  #endif
  st=uv;
  tint=color;
  #if defined(FOLIAGE) || defined(LEAF) || defined(SPRITE) || defined(SPRIG)
    vec2 root=model[3].xz;
    float breeze=sin(p.z*1.4+time*1.6+sin(p.x*.83))+.42*sin(time*2.82-p.x*1.26+p.z);
    float swell=sin(time*.862+p.z*.37-p.x*.226);
    float gust=.55+.45*sin(.85*time-.63*p.x+.251*p.z);
    breeze=breeze*(.47+.88*gust)+.69*swell;
    float sway=color.w;
    #ifdef INSTANCES
      float height=max(0.,p.y-model[3].y);
      if(height<2.67)sway=min(1.35,.44*height*height);
      #ifdef LEAF
        p.y+=.0037*breeze;
      #endif
    #endif
    #ifdef SHADOW_PASS
      #if !defined(INSTANCES) && !defined(SPRIG)
        sway=0.;
      #endif
    #endif
    p.xz+=vec2(-.065,.029)*breeze*sway;
    #ifdef SPRIG
      p.y+=.024*sway*sin(time*3.88+p.z*4.3+p.x*3.);
    #endif
    n=normalize(n+vec3(.076,0.,-.049)*sway*breeze);
    #ifdef INSTANCES
      float varied=fract(sin(dot(root,vec2(.91,1.33)))*451.72);
      tint.rgb*=vec3(.86,.77,.73)+varied*vec3(.3,.37,.34);
    #endif
  #endif
  #ifdef SKY
    p+=eye;
  #endif
  #ifdef CABLES
    vec3 across=cross(n,eye-p);
    p+=across*(st.x/max(.0001,length(across)));
  #endif
  clip=viewProjection*vec4(p,1.);
  #ifdef SHADOW_PASS
    vec3 source=normalize(vec3(sun.x,.292,sun.z));
    vec3 u=normalize(cross(source,vec3(0.,1.,0.)));
    vec3 v=cross(u,source);
    vec3 d=p-shadowOrigin;
    gl_Position=vec4(dot(u,d)/17.,dot(v,d)/8.5,-dot(source,d)/39.,1.);
  #else
    gl_Position=clip;
  #endif
}
