import { chromium } from 'playwright-core'; import fs from 'fs';
const D='../../public/hero'; fs.mkdirSync(D,{recursive:true});
const u=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
const b=await chromium.launch({channel:'chrome',headless:true}); const p=await b.newPage(); p.setDefaultTimeout(0);
const save=async(n,d)=>{const x=Buffer.from(d.split(',')[1],'base64');fs.writeFileSync(`${D}/${n}.webp`,x);console.log(n,(x.length/1024).toFixed(0)+'KB');};
const lib=`window.L=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=s});window.C=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};window.ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};`;
await p.evaluate(lib);
for(const n of ['moon','rocket']){ const d=await p.evaluate(async([a,e,n])=>{const A=await L(a),E=await L(e);const W=A.width,H=A.height;
 const g=C(E.width,E.height),x=g.getContext('2d');x.drawImage(E,0,0);const im=x.getImageData(0,0,g.width,g.height);for(let i=0;i<im.data.length;i+=4){const al=im.data[i+3]/255,m=Math.max(im.data[i],im.data[i+1],im.data[i+2])*al;const k=m>0?255/(m/al):0;im.data[i]*=k;im.data[i+1]*=k;im.data[i+2]*=k;im.data[i+3]=m;}x.putImageData(im,0,0);
 const c=C(W,H),y=c.getContext('2d');y.imageSmoothingQuality='high';
 for(const [bl,o] of [[46,.5]]){y.filter='blur('+bl+'px)';y.globalAlpha=o;y.drawImage(g,0,0,W,H);} y.filter='none';y.globalAlpha=1;const t=C(W,H),tx=t.getContext('2d');tx.drawImage(A,0,0);if(n==='moon'){const q=tx.getImageData(0,0,W,H),d=q.data;for(let i=0;i<d.length;i+=4){const mx=Math.max(d[i],d[i+1],d[i+2]),mn=Math.min(d[i],d[i+1],d[i+2]),k=1-Math.min(1,(mx-mn)/90);const l=(d[i]+d[i+1]+d[i+2])/3;d[i]+=(l*.8-d[i])*k;d[i+1]+=(l*.92-d[i+1])*k;d[i+2]+=(l*1.22-d[i+2])*k;}tx.putImageData(q,0,0);}y.drawImage(t,0,0);
 y.globalCompositeOperation='screen';for(const [bl,o] of [[7,.5],[26,.5]]){y.filter='blur('+bl+'px)';y.globalAlpha=o;y.drawImage(g,0,0,W,H);}y.filter='none';y.globalAlpha=1;
 if(n==='moon'){y.globalCompositeOperation='destination-in';const k=y.createLinearGradient(0,H*.72,0,H*.97);k.addColorStop(0,'#000');k.addColorStop(1,'transparent');y.fillStyle=k;y.fillRect(0,0,W,H);}
 window.f=c;return [c.toDataURL('image/webp',.86),(()=>{const s=C(1100,1100*H/W);const z=s.getContext('2d');z.imageSmoothingQuality='high';z.drawImage(c,0,0,s.width,s.height);return s.toDataURL('image/webp',.84)})(),c.toDataURL('image/png')]},[u(`out-${n}.png`),u(`out-${n}-e.png`),n]);
 await save(n,d[0]);await save(n+'-sm',d[1]);fs.writeFileSync(`f-${n}.png`,Buffer.from(d[2].split(',')[1],'base64'));}
for(const n of ['ring','gas','rock']) await save('planet-'+n,await p.evaluate(async a=>{const A=await L(a),c=C(A.width,A.height);c.getContext('2d').drawImage(A,0,0);return c.toDataURL('image/webp',.86)},u(`out-${n}.png`)));
// nuvens de dia -> noite: luz no topo, azul profundo na sombra
const Z='../../zenite/files/layers/';
for(const i of [1,2,3,4,6,7]) await save('cloud-'+i,await p.evaluate(async a=>{const A=await L(a),c=C(A.width,A.height),x=c.getContext('2d');x.drawImage(A,0,0);const im=x.getImageData(0,0,c.width,c.height),d=im.data;let lo=255,hi=0;const hs=new Uint32Array(256);let n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>120){const l=.3*d[i]+.5*d[i+1]+.2*d[i+2]|0;hs[l]++;n++;}let s=0;for(let l=0;l<256;l++){s+=hs[l];if(s<n*.02)lo=l;if(s<n*.985)hi=l;}
 const st=[[0,[6,14,38]],[.35,[18,40,96]],[.65,[52,92,178]],[.88,[130,168,232]],[1,[206,224,255]]];
 for(let i=0;i<d.length;i+=4){const yy=(i/4/c.width|0)/c.height;let t=((.3*d[i]+.5*d[i+1]+.2*d[i+2])-lo)/(hi-lo);t=Math.min(1,Math.max(0,t));t=Math.pow(t,1.35)*(1-.45*yy);let k=1;while(k<4&&t>st[k][0])k++;const q=(t-st[k-1][0])/(st[k][0]-st[k-1][0]);for(let j=0;j<3;j++)d[i+j]=st[k-1][1][j]+(st[k][1][j]-st[k-1][1][j])*q;}
 x.putImageData(im,0,0);return c.toDataURL('image/webp',.88)},u(Z+`cloud-${i}.png`)));
await b.close();
