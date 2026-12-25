precision highp float;
attribute vec3 position,normal;
attribute vec4 color;
attribute vec2 uv;
attribute vec4 world0,world1,world2,world3,handling;
uniform mat4 viewProjection;
varying vec3 p,n;
varying vec4 tint,clip;
varying vec2 st;
void main(){
  mat4 model=mat4(world0,world1,world2,world3);
  vec3 q=position;
  float z=q.z;
  float phase=handling.x;
  float free=handling.y;
  float lift=handling.w;
  float power=free*(.15+.85*lift);
  float tail=max(0.,-z);
  float edge=color.w;
  float bend=0.;
  vec3 normalLocal=normal;
  // Keep the bite at z=0 fixed. Sweep the tail around the spine
  // and draw the last rings in as the tail folds to conserve length.
  if(uv.x==1.){
    float beat=sin(phase*35.+5.8*z+.9*sin(phase*11.));
    float arch=sin(phase*24.+3.9*z);
    bend=power*tail*(beat*.702+.17);
    q.x-=bend*tail;
    q.y+=power*tail*tail*arch*.28;
    q.z+=.44*tail*bend*bend;
    normalLocal.xz=mat2(cos(bend),sin(bend),-sin(bend),cos(bend))*normal.xz;
  }else if(uv.x==2.){
    float kick=.5+.5*sin(phase*19.3+sign(q.x)*1.49);
    float a=power*edge*(.55+.45*kick);
    q.y+=a*(.19*kick-.15);
    q.x+=a*(.102*sin(phase*17.)+sign(q.x)*.041);
    q.z-=a*.083;
    q.y+=free*(1.-lift)*.016*sin(phase*11.);
  }else if(uv.x==3.){
    float s=phase*8.67;
    float u=max(0.,tail-.034);
    float k=free*smoothstep(.0,.25,abs(z));
    q.x+=k*(sin(s+z*17.86)*.071+sin(s*.42+z*9.)*.063);
    q.y+=k*lift*sin(s+z*15.)*.094;
    q.z+=k*u*(.138+.041*cos(s+z*13.));
    float roll=cos(s+z*17.86)*.83*k;
    normalLocal.xz=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*normal.xz;
  }else if(uv.x==4. || uv.x==8.){
    float curl=free*smoothstep(.0,.28,abs(z));
    q.x+=curl*.104*sin(phase*12.7+z*10.);
    q.y+=curl*lift*.056*cos(phase*13.7-z*11.);
    q.z-=z*curl*.081;
    // The short end droops over the bill. A grub curls less.
    float d=free*lift*smoothstep(.0,.315,z)*(uv.x==4.?1.:.51);
    q.z-=d*z*1.36;
    q.y-=d*.157;
    q.x+=d*.096;
  }else if(uv.x==5.){
    q.y+=power*tail*tail*(.48+.41*sin(phase*27.));
    q.x+=edge*power*.024*sin(phase*25.3+z*13.);
  }else if(uv.x==6.){
    q.y+=edge*free*.052*sin(phase*33.+z*20.+q.x*6.);
    q.x+=edge*free*.045*cos(phase*29.+z*24.);
  }else{
    q.y-=free*lift*tail*tail*.285;
    q.x+=free*tail*.065*sin(phase*11.6+z*4.22);
  }
  // The part entering the open mouth narrows at the base of the bill.
  float entering=1.-smoothstep(.0,.28,handling.z-z);
  q.xy*=1.-entering*.62;
  st=vec2(handling.z-z,uv.x);
  p=(model*vec4(q,1.)).xyz;
  n=normalize(mat3(model)*normalLocal);
  tint=color;
  clip=viewProjection*vec4(p,1.);
  gl_Position=clip;
}
