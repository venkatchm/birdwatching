import{e as y,c as w,s as $,g as k,a as x,R as r,v as j}from"./index-D1uFKtIY.js";function R(s,h,v,f,l){const e=s.sim;let d=!1;const o={pause(a=!0){d=a,f(a)},step(a=1){e.advance(a),s.draw()},act(a){return e.act(a)},snapshot:()=>e.snapshot(),subjects:()=>e.birds.map(a=>a.subject),passage:()=>({age:e.rising.age,phase:e.rising.phase,circuits:e.rising.circuits}),trace:()=>e.trace(),frame:()=>e.frame(s.aspect),capture:async()=>{const{target:a,visible:p,counts:b}=await s.capture(),m=Object.fromEntries(e.birds.map((t,i)=>[t.id,b[i+1]]));return{target:a,visible:p,pixels:m}},resolution:()=>s.resolution,modelStats:()=>s.modelStats(),stage(a,p=!1,b=6){v.stop(),e.act({type:"stage",species:a,blocked:p,range:b}),s.draw()}};Object.assign(window,{marsh:o}),l.has("pause")&&o.pause(),l.has("yaw")&&e.act({type:"look",yaw:Number(l.get("yaw")),pitch:Number(l.get("pitch"))}),l.has("bin")&&e.act({type:"optics",on:!0,aspect:s.aspect}),l.has("tick")&&o.step(Number(l.get("tick")));const u=document.createElement("button");u.id="dev",u.textContent="Dev",u.title="Developer controls",u.onclick=g,l.has("hideDev")||y("field").append(u);function g(){const{x:a,z:p,yaw:b,pitch:m}=e.player;h.show("dev",`${w}<div class="sheet">
      <div class="overline">Seed ${e.seed} · Tick ${e.tick}</div><h2 id="dialog-title" tabindex="-1">Encounter lab</h2>
      <form id="lab">
        <label>Species<select name="species">${$.map(t=>`<option value="${t}">${k[t].name}</option>`).join("")}</select></label>
        <label>Range in m<input type="number" name="range" value="6" min="2" max="50" step="0.1"></label>
        <button type="button" class="line-button" data-act="show">Clear encounter</button>
        <button type="button" class="line-button" data-act="block">Obscured encounter</button>
        <label>Trail stop<select name="place">${x.map(t=>`<option value="${t.id}" ${t.id==="rising"?"selected":""}>${t.title}</option>`).join("")}</select></label>
        <label>Seconds after arrival<input type="number" name="elapsed" value="0" min="0" max="300" step=".1"></label>
        <button type="button" class="line-button" data-act="scenario">Load stop</button>
        <button type="button" class="line-button" data-act="wave">Freeze mid-flight</button>
        <label>Player X<input type="number" step=".01" name="x" value="${a.toFixed(2)}"></label>
        <label>Player Z<input type="number" step=".01" name="z" value="${p.toFixed(2)}"></label>
        <label>Heading °<input type="number" step=".01" name="yaw" value="${(b/r).toFixed(2)}"></label>
        <label>Pitch °<input type="number" step=".01" name="pitch" value="${(m/r).toFixed(2)}"></label>
        <label>Weather<select name="weather">${["haze","mist","sunny"].map(t=>`<option ${e.weather===t?"selected":""}>${t}</option>`).join("")}</select></label>
        <label>Clock seconds after midnight<input type="number" name="seconds" value="${Math.floor(e.seconds)}"></label>
        <label>Clock rate<input type="number" name="rate" step="0.1" value="${e.rate}"></label>
        <label>Seed<input type="number" name="seed" value="${e.seed}"></label>
        <button type="button" class="solid" data-act="set">Set view & weather</button>
        <button type="button" class="line-button" data-act="seed">Load seed</button>
        <button type="button" class="line-button" data-act="pause">${d?"Resume":"Pause"}</button>
        <button type="button" class="line-button" data-act="step">Step 1 second</button>
        <button type="button" class="line-button" data-act="restore">Return to field</button>
        <button type="button" class="line-button" data-act="trace">Export trace</button>
      </form>
    </div>`,t=>{const i=new FormData(y("lab")),c=n=>Number(i.get(n));if(t==="trace"){const n=document.createElement("a");n.download="walk-"+e.seed+".json",n.href=URL.createObjectURL(new Blob([JSON.stringify(e.trace())],{type:"application/json"})),n.click(),setTimeout(()=>URL.revokeObjectURL(n.href),1e3);return}if(t==="seed"){location.search="?dev=1&seed="+c("seed");return}if(t==="scenario"||t==="wave"){const n=t==="wave";e.act({type:"arrive",aspect:s.aspect}),j(e,n?"rising":String(i.get("place")),s.aspect),n&&o.pause(),o.step(n?601:Math.round(30*Math.min(300,Math.max(0,c("elapsed")))))}t==="set"&&(e.act({type:"view",x:c("x"),z:c("z"),yaw:c("yaw")*r,pitch:c("pitch")*r}),e.act({type:"weather",value:i.get("weather")}),e.act({type:"clock",seconds:c("seconds"),rate:c("rate")})),(t==="show"||t==="block")&&o.stage(i.get("species"),t==="block",c("range")),t==="pause"&&o.pause(!d),t==="step"&&(o.pause(),o.step(30)),t==="restore"&&e.act({type:"arrive"}),h.dismiss()})}}export{R as tools};
