import type {Food} from '../sim/feeding'
import {TAU} from '../sim/math'
import {Batch,blend,rgb,unit,type Vec} from './geometry'

// Original small forms in units of whole prey length. Z runs towards the
// nose, zero is where the bill closes. W controls flexible extremities.
type Ring=[number,number,number,number] // z, y, half width, half depth
function body(b:Batch,path:Ring[],colour:(s:number,h:number,z:number,i:number)=>Vec,n=12){
  for(const [j,[z,y,r,h]] of path.entries()){
    const a=path[Math.max(0,j-1)],c=path[Math.min(path.length-1,j+1)]
    for(let i=0;i<=n;i++){
      const side=Math.cos(i*TAU/n),up=Math.sin(i*TAU/n)
      const axis=-(side*side*(c[2]-a[2])+up*up*(c[3]-a[3])+up*(c[1]-a[1]))/(c[0]-a[0])
      const k=b.vert([side*r,y+h*up,z],unit([side*h/r,up,axis]),colour(side,up,z,j))
      if(i&&j)b.bridge(k-n-2,k-1)
    }
  }
}
function oval(b:Batch,[x,y,z]:Vec,[rx,ry,rz]:Vec,col:number,w=0,n=8){
  const c=rgb(col)
  for(let j=0;j<=6;j++){
    const t=(j/6-.5)*Math.PI,co=Math.cos(t),a=Math.sin(t)
    for(let i=0;i<=n;i++){
      const q=Math.cos(i*TAU/n)*co,h=Math.sin(i*TAU/n)*co
      const k=b.vert([x+rx*q,y+ry*h,z+rz*a],unit([q/rx,h/ry,a/rz]),c,0,0,w)
      if(i&&j)b.bridge(k-n-2,k-1)
    }
  }
}
function fry(b:Batch){
  const back=rgb(0x264440),belly=rgb(0xfdf1c4),flank=rgb(0xbad5d8),line=rgb(0x496963)
  body(b,[[-.511,-.01,.012,.022],[-.412,-.013,.018,.035],[-.313,-.009,.034,.062],
    [-.18,0,.051,.09],[-.064,.003,.07,.106],[.066,.004,.071,.114],[.152,0,.06,.101],
    [.217,-.002,.049,.084],[.281,-.012,.031,.052],[.337,-.018,.004,.009],[.34,-.021,.001,.001]],
    (_,h,z)=>h>.08?blend(flank,back,Math.pow(h,1.6)):h<-.074?blend(flank,belly,-h):z<.14?line:flank,20)
  const fin=rgb(0x938156),spine=rgb(0xdfbf78)
  for(const s of [-1,1]){
    b.quad([0,0,-.39],[0,.025*s,-.412],[0,0,-.572],[0,.132*s,-.676],fin,[s,0,0])
    b.quad([0,.015*s,-.476],[0,.101*s,-.64],[0,.026*s,-.476],[0,.131*s,-.675],spine,[s,0,0])
    b.quad([s*.06,.014,.125],[s*.071,-.024,.113],[s*.11,-.031,-.032],[s*.104,-.056,.01],fin)
    oval(b,[s*.049,.028,.209],[.012,.033,.033],0xdab15e)
    oval(b,[s*.06,.028,.209],[.009,.022,.022],0x0c191c)
    oval(b,[s*.067,.041,.216],[.004,.006,.007],0xfefbd6)
    b.tube([[s*.043,.074,.15],[s*.069,.008,.131],[s*.038,-.077,.163]],[.004,.009,.003],rgb(0x874c38))
  }
  b.quad([0,.069,.088],[0,.181,-.085],[0,.062,-.172],[0,.101,-.229],fin,[1,0,0])
  b.quad([0,-.085,-.066],[0,-.069,-.237],[0,-.145,-.194],[0,-.086,-.264],fin,[1,0,0])
}
function frog(b:Batch){
  const belly=rgb(0xe7d196),moss=rgb(0x879238),mottle=rgb(0x403c1a)
  body(b,[[-.35,.014,.012,.01],[-.301,.012,.103,.073],[-.215,0,.148,.117],
    [-.084,0,.157,.142],[.019,.003,.134,.117],[.121,.017,.152,.104],
    [.218,.01,.161,.084],[.3,0,.105,.052],[.343,.004,.024,.013],[.348,.007,.003,.002]],
    (side,h,_,i)=>h<-.14?blend(moss,belly,Math.min(1,-2.1*h)):blend(moss,mottle,
      .22+.58*Math.max(0,Math.sin(i*4.11+side*16.1))**3),16)
  for(const s of [-1,1]){
    const olive=rgb(0x73813c)
    b.tube([[s*.122,.024,.097],[s*.145,.019,.167],[s*.122,.023,.263]],[.032,.027,.007],mottle)
    oval(b,[s*.114,.09,.18],[.055,.065,.063],0x656e2a)
    oval(b,[s*.155,.109,.193],[.026,.041,.045],0xc79538)
    oval(b,[s*.178,.116,.2],[.012,.015,.033],0x1a150c)
    oval(b,[s*.187,.124,.211],[.004,.009,.009],0xffffcf)
    b.tube([[s*.103,.078,.162],[s*.101,.101,-.02],[s*.124,.079,-.216]],[.011,.016,.005],rgb(0xcdbe62))
    // Shoulder, elbow, wrist and splayed fingers.
    b.tube([[s*.109,-.008,.062],[s*.203,-.066,-.054],[s*.242,-.106,.054],[s*.271,-.121,.102]],
      [.038,.042,.026,.017],olive,8,.24)
    // Folded thighs and long shanks. Ankles extend on release from mud.
    b.tube([[s*.088,.019,-.219],[s*.167,.01,-.214],[s*.212,-.033,-.085]],
      [.062,.081,.052],olive,9,.17)
    b.tube([[s*.212,-.033,-.085],[s*.244,-.066,-.229],[s*.173,-.059,-.426],[s*.128,-.064,-.487]],
      [.046,.057,.033,.019],rgb(0x927c37),9,1)
    for(let i=-1;i<=1;i++){
      b.tube([[s*.268,-.117,.095],[s*(.32+i*.059),-.13,.167-.024*i]],[.013,.004],rgb(0xcbad62),5,.24)
      b.tube([[s*.128,-.064,-.48],[s*(.137+i*.062),-.085,-.58],[s*(.187+i*.096),-.077,-.659+.045*i*i]],
        [.017,.014,.003],olive,5,1)
    }
  }
}
function snake(b:Batch){
  const path:Ring[]=[]
  for(let i=0;i<=48;i++){
    const u=i/48,r=.026*(.04+.96*Math.sin(1.9*u)**.73)
    path.push([u*.94-.818,0,r,r*.96])
  }
  path.push([.139,0,.033,.025],[.155,0,.036,.024],[.173,0,.023,.017],[.182,0,.003,.002])
  body(b,path,(s,h,_,i)=>h<-.4?rgb(0xe1cc87):rgb((i+(h>.44?0:2)+(s<0?1:0))%4<2?0x342a1e:0x988037))
  for(const s of [-1,1])oval(b,[s*.032,.008,.151],[.006,.007,.007],0x11130b)
}
function annelid(b:Batch,grub:boolean){
  const path:Ring[]=[]
  for(let i=0;i<=40;i++){
    const u=i/40
    const r=(grub?.092:.041)*(.935+.065*(i%2))*(.065+.935*Math.sin(Math.PI*u)**.27)
    path.push([u-.65,0,r,r])
  }
  body(b,path,(_,h,z,i)=>blend(rgb(grub?(z>.216?0x4e341a:0xf1c77e):z>.069&&z<.213?0xe19968:0xb45434),
    rgb(grub?0x87512d:0x5a2a29),.19+.17*(i%2)-h*.11),9)
}
function shrimp(b:Batch){
  const shell=rgb(0xb87b43),gold=rgb(0xf9d999)
  body(b,[[-.523,-.133,.011,.019],[-.42,-.08,.025,.051],[-.366,-.015,.033,.067],
    [-.267,.026,.044,.076],[-.157,.038,.056,.084],[-.065,.02,.067,.088],[.018,.011,.08,.098],
    [.146,.009,.086,.097],[.262,.006,.054,.069],[.415,.096,.002,.003]],
    (_,h,__,i)=>blend(shell,gold,.41-.31*h-.084*(i%2)))
  for(const s of [-1,1]){
    oval(b,[s*.057,.068,.228],[.027,.036,.031],0x1b1817)
    b.quad([0,-.06,-.39],[s*.05,-.07,-.37],[0,-.203,-.55],[s*.113,-.178,-.561],shell)
    b.tube([[s*.03,.04,.273],[s*.093,.135,.37],[s*.18,.178,.513]],[.009,.005,.002],gold)
    for(let i=0;i<5;i++){
      const z=.123-i*.067
      b.tube([[s*.049,-.023,z],[s*.13,-.097,z+.026],[s*.097,-.21,z-.091]],[.011,.008,.001],gold,5,1)
    }
  }
}
function beetle(b:Batch){
  const leg=rgb(0x53331a)
  oval(b,[0,0,-.119],[.207,.14,.337],0x251c14)
  oval(b,[0,.02,.137],[.202,.152,.156],0x84652d)
  oval(b,[0,-.006,.29],[.136,.105,.125],0x291f1a)
  for(const s of [-1,1]){
    oval(b,[s*.097,.055,-.143],[.115,.115,.303],0x55672e)
    oval(b,[s*.121,.032,.316],[.033,.039,.041],0x0e151a)
    b.tube([[s*.061,.01,.34],[s*.152,.068,.453],[s*.199,.102,.51]],[.014,.01,.006],leg)
    for(let i=-1;i<=1;i++){
      const z=.178*i
      b.tube([[s*.147,-.037,z],[s*.264,.014,z*1.29],[s*.312,-.119,z*1.86],[s*.373,-.141,z*1.92]],
        [.024,.027,.014,.007],leg,6,1)
    }
  }
}
function shoot(b:Batch){
  b.tube([[0,0,-.553],[0,0,-.312],[.01,0,-.015],[0,.01,.205],[.011,.027,.397]],
    [.011,.025,.024,.016,.005],rgb(0xd4c468),7)
  for(const s of [-1,1]){
    const z=s>0?-.23:.047
    for(const side of [-1,1]){
      const c=rgb(side===s?0x849636:0x53712d)
      b.quad([0,0,z],[0,0,z],[s*.083,.029,z+.195],[s*.084+side*.062,.004,z+.195],c)
      b.quad([s*.083,.029,z+.195],[s*.084+side*.062,.004,z+.195],[s*.079,.124,z+.415],[s*.087,.121,z+.419],c)
    }
  }
}
export const shapes:Record<Food,(b:Batch)=>void>={
  fish:fry,frog,snake,worm:b=>annelid(b,false),shrimp,beetle,shoot,larva:b=>annelid(b,true)
}
