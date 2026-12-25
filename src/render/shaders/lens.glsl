precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform vec2 texel;
uniform float power;
void main(){
  vec2 uv=vUV;
  float r=length(vUV-.5);
  vec4 sharp=texture2D(textureSampler,uv);
  vec3 c=sharp.rgb;
  if(power>1.015 && sharp.a>.022){
    vec2 radius=texel*min(10.,12.*sharp.a);
    vec2 dir=vec2(1.,0.);
    float mass=1.;
    for(int i=1;i<=16;i++){
      dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      vec4 q=texture2D(textureSampler,uv+dir*radius*sqrt(float(i)/16.));
      float w=smoothstep(-.22,.02,q.a-sharp.a);
      c+=q.rgb*w;
      mass+=w;
    }
    c/=mass;
  }
  c=(c-.43)*1.054+.43;
  c*=1.-smoothstep(.21,.84,r)*.236;
  c+=vec3(.012,.013,.012);
  gl_FragColor=vec4(c,1.);
}
