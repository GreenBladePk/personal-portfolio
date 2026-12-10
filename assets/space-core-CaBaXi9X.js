import{W as be,S as Le,P as Pe,C as J,B as g,a as m,b as B,A as T,c as H,G as A,M as K,d as de,e as ze,L as v,f as C,E as fe,I as ue,V as Te,g as pe,h as he,T as Ae,i as Ce}from"./three.module-CFopKrHL.js";function Se(){const n=document.createElement("canvas");n.width=64,n.height=64;const s=n.getContext("2d"),r=s.createRadialGradient(64/2,64/2,0,64/2,64/2,64/2);return r.addColorStop(0,"rgba(255, 255, 255, 1)"),r.addColorStop(.28,"rgba(180, 248, 255, 0.85)"),r.addColorStop(.65,"rgba(0, 229, 255, 0.22)"),r.addColorStop(1,"rgba(0, 0, 0, 0)"),s.fillStyle=r,s.fillRect(0,0,64,64),new Ce(n)}const Ge=`
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  void main() {
    vLocalPos = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`,Ee=`
  uniform float uTime;
  uniform float uLightTheme;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(n, v), 0.0), 2.2);

    float scan = 0.5 + 0.5 * sin(vLocalPos.y * 2.4 - uTime * 2.4);
    float grid = abs(sin(vLocalPos.x * 1.4 + uTime * 0.7) * cos(vLocalPos.z * 1.4 - uTime * 0.6));
    float pulse = smoothstep(0.55, 0.98, scan) * 0.6 + smoothstep(0.65, 1.0, grid) * 0.5;

    vec3 darkInner = vec3(0.05, 0.04, 0.14);
    vec3 lightInner = vec3(0.10, 0.18, 0.34);
    vec3 base = mix(darkInner, lightInner, uLightTheme);

    vec3 cyan = vec3(0.0, 0.90, 1.0);
    vec3 magenta = vec3(0.92, 0.22, 0.68);
    vec3 violet = vec3(0.45, 0.30, 1.0);

    vec3 col = base;
    col += mix(violet, cyan, scan) * (0.35 + 0.75 * pulse);
    col += mix(cyan, magenta, fresnel) * fresnel * 1.35;

    float alpha = mix(0.68, 0.85, fresnel);
    gl_FragColor = vec4(col, alpha);
  }
`;function me(o,n,s){const r=[];for(let c=0;c<n;c++){const l=c/n*Math.PI*2,x=o-s*(c%5===0?1.5:.75);r.push(Math.cos(l)*x,Math.sin(l)*x,0),r.push(Math.cos(l)*o,Math.sin(l)*o,0)}const i=new g;return i.setAttribute("position",new m(new Float32Array(r),3)),i}function we(o,n=128){const s=[];for(let i=0;i<n;i++){const c=i/n*Math.PI*2;s.push(Math.cos(c)*o,Math.sin(c)*o,0)}const r=new g;return r.setAttribute("position",new m(new Float32Array(s),3)),r}function Ie(o,n,s){var ce,le;if(!o)return;const r=o.querySelector("canvas");if(!r)return;let i;try{i=new be({canvas:r,antialias:!0,alpha:!0,powerPreference:"high-performance"})}catch{return}i.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));const c=new Le,l=new Pe(42,1,.1,300);l.position.z=84;const x=()=>document.documentElement.dataset.theme==="light",S=Se(),W=460,G=new Float32Array(W*3),E=new Float32Array(W*3);for(let e=0;e<W;e++){const t=42+Math.random()*75,u=Math.random()*Math.PI*2,p=Math.acos(2*Math.random()-1);G[e*3]=t*Math.sin(p)*Math.cos(u),G[e*3+1]=t*Math.sin(p)*Math.sin(u),G[e*3+2]=t*Math.cos(p)-18;const a=Math.random(),h=a<.6?new J(13236223):a<.85?new J(8952319):new J(16742348);E[e*3]=h.r,E[e*3+1]=h.g,E[e*3+2]=h.b}const k=new g;k.setAttribute("position",new m(G,3)),k.setAttribute("color",new m(E,3));const Q=new B({size:1.35,map:S,vertexColors:!0,transparent:!0,opacity:.78,depthWrite:!1,blending:T}),Z=new H(k,Q);c.add(Z);const d=new A;c.add(d);const b={uTime:{value:0},uLightTheme:{value:x()?1:0}},ve=new K(new de(6.4,48,48),new ze({vertexShader:Ge,fragmentShader:Ee,uniforms:b,transparent:!0}));d.add(ve);const N=new v({color:58879,transparent:!0,opacity:.34}),q=new C(new fe(new ue(13.8,1)),N);d.add(q);const $=new v({color:10182117,transparent:!0,opacity:.45}),j=new C(new fe(new ue(9.6,1)),$);d.add(j);const L=84,f=[],F=new Float32Array(L*3),ge=Math.PI*(3-Math.sqrt(5));for(let e=0;e<L;e++){const t=1-e/(L-1)*2,u=Math.sqrt(1-t*t),p=ge*e,a=15.2+e%3*.7,h=new Te(Math.cos(p)*u*a,t*a,Math.sin(p)*u*a);f.push(h),F[e*3]=h.x,F[e*3+1]=h.y,F[e*3+2]=h.z}const O=[];for(let e=0;e<L;e++)for(let t=e+1;t<L;t++)f[e].distanceTo(f[t])<7.6&&(O.push(f[e].x,f[e].y,f[e].z),O.push(f[t].x,f[t].y,f[t].z));const ee=new g;ee.setAttribute("position",new m(new Float32Array(O),3));const X=new v({color:3729663,transparent:!0,opacity:.24}),P=new A;P.add(new C(ee,X));const te=new g;te.setAttribute("position",new m(F,3));const Y=new B({size:1.9,map:S,color:6222591,transparent:!0,opacity:.95,depthWrite:!1,blending:T});P.add(new H(te,Y)),d.add(P);const y=new A;y.rotation.set(1.08,.35,.25);const ne=new v({color:58879,transparent:!0,opacity:.65});y.add(new pe(we(20.5,128),ne)),y.add(new C(me(21.4,72,.7),new v({color:58879,transparent:!0,opacity:.38})));const oe=new K(new de(.55,12,12),new he({color:16777215}));oe.position.set(20.5,0,0);const xe=new H(new g().setAttribute("position",new m(new Float32Array([20.5,0,0]),3)),new B({size:5.5,map:S,color:58879,transparent:!0,blending:T,depthWrite:!1}));y.add(oe,xe),d.add(y);const I=new A;I.rotation.set(-.78,.62,-.4);const ye=new K(new Ae(24.2,.08,8,120),new he({color:14696699,transparent:!0,opacity:.55})),Me=new H(new g().setAttribute("position",new m(new Float32Array([-24.2,0,0]),3)),new B({size:5.2,map:S,color:16731558,transparent:!0,blending:T,depthWrite:!1}));I.add(ye,Me),d.add(I);const z=new A;z.rotation.set(.32,-.82,.5),z.add(new pe(we(28.5,160),new v({color:7109631,transparent:!0,opacity:.32}))),z.add(new C(me(29.2,48,.8),new v({color:58879,transparent:!0,opacity:.35}))),d.add(z);function ae(){const e=x();N.color.setHex(e?30646:58879),N.opacity=e?.5:.34,$.color.setHex(e?6174129:10182117),X.color.setHex(e?34986:3729663),X.opacity=e?.36:.24,Y.color.setHex(e?30646:6222591),Y.blending=e?1:T,Q.opacity=e?.25:.78,ne.color.setHex(e?30646:58879)}ae();let _=0,R=0,V=!1,w=s.matches,U=0,D=0;function re(e){_=0;const t=R?Math.min(e-R,64):16;R=e;const u=x()?1:0;if(b.uLightTheme.value+=(u-b.uLightTheme.value)*.12,!w){const a=t*.001;b.uTime.value+=a,Z.rotation.y+=a*.015,q.rotation.y+=a*.14,q.rotation.x+=a*.06,j.rotation.y-=a*.22,j.rotation.z+=a*.1,P.rotation.y+=a*.11,P.rotation.x-=a*.04,y.rotation.z+=a*.42,I.rotation.z-=a*.31,z.rotation.z+=a*.16,d.rotation.x+=(D*.45-d.rotation.x)*.06,d.rotation.y+=(U*.65-d.rotation.y)*.06}i.render(c,l);const p=Math.abs(u-b.uLightTheme.value)>.005;V&&!document.hidden&&(!w||p)&&(_=requestAnimationFrame(re))}function M(){cancelAnimationFrame(_),R=0,ae(),V&&!document.hidden&&re(performance.now()),n&&(n.textContent=w?"Play motion":"Pause motion")}(ce=o.parentElement)==null||ce.addEventListener("pointermove",e=>{if(e.pointerType==="touch"||w)return;const t=o.parentElement.getBoundingClientRect();U=(e.clientX-t.left)/t.width-.5,D=(e.clientY-t.top)/t.height-.5}),(le=o.parentElement)==null||le.addEventListener("pointerleave",()=>{U=0,D=0}),n==null||n.addEventListener("click",()=>{w=!w,M()}),s.addEventListener("change",()=>{w=s.matches,M()}),window.addEventListener("themechange",M);const se=new ResizeObserver(()=>{const{width:e,height:t}=o.getBoundingClientRect();!e||!t||(i.setSize(e,t,!1),l.aspect=e/t,l.position.z=84/Math.min(1,l.aspect*1.05),l.updateProjectionMatrix(),i.render(c,l),o.classList.add("rendered"),n&&(n.hidden=!1))});se.observe(o);const ie=new IntersectionObserver(([e])=>{V=e.isIntersecting,M()});ie.observe(o),document.addEventListener("visibilitychange",M),r.addEventListener("webglcontextlost",()=>{se.disconnect(),ie.disconnect(),V=!1,M(),n&&(n.hidden=!0),o.classList.remove("rendered")})}export{Ie as mountSpaceCore};
