precision highp float;
attribute vec3 position,normal,pigment,feed,reachN,soar,soarN;
attribute vec2 motion;
uniform mat4 world,worldViewProjection;
uniform float studio,form;
uniform vec4 pose, walk, neck, rump, shoulder, jaw;
uniform float gulp, fold;
varying vec3 albedo, norm, local, pos;
varying float part, dorsal;

mat2 turn(float a){
  return mat2(cos(a),sin(a),-sin(a),cos(a));
}
void main(){
  float bone=abs(motion.x), w=motion.y, side=sign(motion.x);
  float glide=bone==4. ? max(pose.y*(1.-fold),pose.z) : pose.y;
  float strike=pose.x*(1.-glide);
  vec3 p=position+feed*strike+soar*glide;
  vec3 n=normalize(normal+reachN*strike+soarN*glide);
  float grounded=1.-pose.y;
  if(bone==1. || bone==6. || bone==7.){
    if(bone==7. && jaw.z>0.){
      mat2 hinge=turn(-side*jaw.z*.5);
      p.yz=hinge*(p.yz-jaw.xy)+jaw.xy;
      n.yz=hinge*n.yz;
    }
    if(bone==1. && gulp>0. && w<.999){
      p+=n*gulp*smoothstep(.2,.72,w)*(1.-smoothstep(.78,1.,w));
    }
    float g=w*grounded*(1.-strike);
    mat2 toSide=turn(neck.w*g);
    mat2 nod=turn(walk.w*g);
    p-=neck.xyz;
    p.yz=nod*p.yz;
    p.xz=toSide*p.xz;
    n.yz=nod*n.yz;
    n.xz=toSide*n.xz;
    p+=neck.xyz;
    p.y+=jaw.w*w;
  } else if(bone==2.){
    mat2 swing=turn(rump.w*grounded);
    p.yz=swing*(p.yz-rump.yz)+rump.yz;
    n.yz=swing*n.yz;
  } else if(bone==3.) {
    float phase=walk.x+(side<0.?3.14159265:0.);
    float lift=max(0.,sin(phase));
    // Nearly constant ground speed on the planted half of the step.
    p.z+=asin(clamp(-cos(phase),-1.,1.))*.63662*walk.y*w*grounded;
    p.y+=lift*walk.y*.48*w*grounded;
  } else if(bone==4.) {
    p.yz-=shoulder.yz;
    mat2 open=turn(-1.01*pose.z);
    float phase=pose.w-.61*smoothstep(.34,.98,w);
    float beat=sin(phase)*(.75+.29*w);
    if(form==2.)beat*=.57+.43*smoothstep(-.82,-.19,cos(pose.w*.17));
    if(form==3.)beat*=.83;
    if(form==4.){
      // Shallow dihedral in the long searching glides between a few strokes.
      float stroke=smoothstep(.13,.66,cos(pose.w*.089));
      beat=.185+.057*sin(phase*.21)+beat*stroke*.53;
    }
    if(studio>.5)beat=.04+beat*.84;
    float arch=.42-.54*smoothstep(.37,.954,w);
    mat2 flap=turn(side*(beat*pose.y*(1.-fold)+pose.z*arch));
    p.yz=open*p.yz;
    p.xy=flap*p.xy;
    n.yz=open*n.yz;
    n.xy=flap*n.xy;
    p.yz+=shoulder.yz;
  }
  p.y+=walk.z*(bone==3.?1.-w:1.);
  local=position*1000.;
  part=bone;
  dorsal=abs(normal.y);
  albedo=pigment;
  pos=(world*vec4(p,1.)).xyz;
  norm=mat3(world)*n;
  gl_Position=worldViewProjection*vec4(p,1.);
}
