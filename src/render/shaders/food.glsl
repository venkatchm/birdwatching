uniform float studio;
void main(){
  if(st.x<0.||(pass==1. && p.y<-.003))discard;
  if(pass==2.){
    // A meal is never a second bird or a positive ID pixel.
    gl_FragColor=vec4(0.,0.,0.,1.);
    return;
  }
  vec3 ray=normalize(eye-p);
  vec3 norm=normalize(n);
  if(dot(norm,ray)<0.)norm=-norm;
  float edge=1.-clamp(dot(norm,ray),0.,1.);
  float spec=max(0.,dot(norm,normalize(ray+sun)));
  float wet=st.y==7.?.12:st.y==1.?.92:.53;
  float diffuse=clamp(dot(norm,sun)*.58+.41,.0,1.);
  vec3 col=lit(tint.rgb,norm,diffuse,.93);
  col+=wet*(vec3(.97,.82,.62)*.67*pow(spec,21.)+vec3(.53,.68,.74)*.48*edge*edge);
  col*=.48+.52*smoothstep(.0,.21,st.x);
  if(studio>.5){
    gl_FragColor=vec4(col,1.);
  }else{
    gl_FragColor=photo(haze(col),length(eye-p));
  }
}
