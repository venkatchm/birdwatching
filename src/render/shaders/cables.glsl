void main(){
  // This distant overlay is outside the playable marsh. Never tint the
  // shutter's object IDs, or overwrite the depth-of-field value in alpha.
  if(pass==2.)discard;
  float pixel=max(.00001,fwidth(st.x));
  float coverage=clamp(.5+(st.y-abs(st.x))/pixel,0.,min(1.,2.*st.y/pixel));
  float contrast=exp(-length(p-eye)*(.0024+.006*mist));
  gl_FragColor=vec4(1.-coverage*contrast*(1.-tint.rgb*.71),0.);
}
