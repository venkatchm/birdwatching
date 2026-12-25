uniform sampler2D clouds;
void main(){
  vec3 ray=normalize(p-eye);
  float az=atan(ray.x,ray.z)-atan(sun.x,sun.z);
  float el=asin(clamp(ray.y,-1.,1.));
  vec2 tc=vec2(.6+az*.1591549,clamp(.998-el*.59,.0,.993));
  vec3 cloud=texture2D(clouds,tc).rgb;
  float d=length(ray-sun);
  float horizon=exp(-max(0.,el)*4.2);
  vec3 top=vec3(.19,.34,.535)+.20*exp(-3.*max(0.,el));
  vec3 c=mix(top,airColour(ray),horizon);
  float streak=smoothstep(.31,.95,cloud.r);
  c+=mix(vec3(.16,.142,.133),vec3(.38,.32,.225),horizon)*(streak-.43)*smoothstep(.006,.07,el);
  c+=vec3(.26,.09,.018)*exp(-d*2.6);
  c=mix(c,vec3(.81,.812,.79),.49*mist);
  c+=vec3(.32,.128,.046)*exp(-d*13.)+vec3(.31,.11,.036)*exp(-d*52.);
  c=mix(c,vec3(1.,1.,.975),1.-smoothstep(.0135,.0146,d));
  c+=(hash(gl_FragCoord.xy)-.5)*.004;
  gl_FragColor=photo(c,4000.);
}
