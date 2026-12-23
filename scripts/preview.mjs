#!/usr/bin/env node
/* Contact sheet of any .glb, whatever tool made it, so the shape can actually be looked at.
 *   node preview.mjs model.glb [out.png] [--style clay|toon|wire|silhouette|color] [--views front,q,side,back,qback,top,below,high (from above, for buildings and sets)]
 *                    [--focus x,y,z,size] [--size <pixels per view, 460>] [--pose "bone:x,y,z;..."]
 *                    [--three <folder with three.min.js and GLTFLoader.js>] [--browser <path>]
 * An output name ending in .html writes an interactive page instead: drag to rotate, wheel to zoom.
 * --pose "upperarm.L:0,0,-60;shin.L:50,0,0" rotates bones (degrees, added to the bind pose) to check deformation.
 * A view can carry a close-up and a pose: front@head, q@hand.L (any bone), q@pose, front@head@pose. @pose uses --pose, or a walking pose if none is given;
 *   without any @pose view, --pose applies to all of them. Example: --views front,q,side,back,front@head,q@pose
 * side@ a bone of the right half (.R) looks from the right, so the body does not hide it.
 * A tag with "|" is an animation clip of the file, shown at its end: front@hand.R@hand.R|fist, q@hand.R|point. With ~ and a part of its length, any moment: side@move|walk~.25. --clip "hand.R|fist" shows it in every view without a tag.
 *   + adds clips, * sets the strength of a face: q@head@move|walk~.3+face|happy*.5. "face|" also takes any shape key of the file: front@head@face|blinkLeft
 * The view "scale" shows the front next to a gray person (--person 1.65, height in meters) and a door frame of fitting size.
 * --with b.glb,c.glb puts more models beside the first one, all in true size: use it to compare characters, vehicles and buildings.
 * --focus frames a cube of that size around a point (same units as the file) for close-ups.
 * Needs Chrome, Edge, Chromium or Brave (found by browser.mjs, also Playwright and Puppeteer downloads). three.js r128 comes from a CDN unless --three points to local copies. */
import { readFileSync, writeFileSync, existsSync, mkdtempSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findBrowser } from './browser.mjs';

const pos = [], opt = { style: 'clay', views: 'front,q,side,back,top,below' };
for (let i = 2, a = process.argv; i < a.length; i++) a[i].startsWith('--') ? opt[a[i].slice(2)] = a[++i] : pos.push(a[i]);
if (!pos[0]) { console.error('usage: node preview.mjs model.glb [out.png] [--style clay|toon|wire|silhouette|color] [--views ...] [--focus x,y,z,size]'); process.exit(2); }
const out = resolve(pos[1] || pos[0].replace(/\.glb$/i, '') + '.png');

const browser = findBrowser(opt.browser);
if (!browser) { console.error('No Chrome/Edge/Chromium found. Pass --browser <path>, or tell the user the visuals were not checked.'); process.exit(3); }

// keep three.js in the temp folder after the first run: faster, and safe when several previews run at once
if (!opt.three) try { const d = join(tmpdir(), 'preview-three-r128'), base = 'https://cdn.jsdelivr.net/npm/three@0.128.0/'; mkdirSync(d, { recursive: true });
  for (const [f, u] of [['three.min.js', 'build/three.min.js'], ['GLTFLoader.js', 'examples/js/loaders/GLTFLoader.js']]) if (!existsSync(join(d, f))) { const r = await fetch(base + u, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw 0; const t = join(d, f + '.' + process.pid); writeFileSync(t, await r.text()); renameSync(t, join(d, f)); } opt.three = d; } catch {}
const lib = opt.three
  ? ['three.min.js', 'GLTFLoader.js'].map(f => `<script>${readFileSync(join(opt.three, f), 'utf8').replace(/<\/script/g, '<\\/script')}</script>`).join('')
  : '<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"></script><script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js"></script>';
const views = opt.views.split(','), cols = +opt.cols || Math.min(3, views.length), rows = Math.ceil(views.length / cols), S = +opt.size || 460;

const more = (opt.with ? opt.with.split(',') : []).map(f => readFileSync(f).toString('base64'));
const page = `<!doctype html><head><meta charset=utf-8><style>body{margin:0;background:#dfe3e8;font:14px sans-serif}b{position:absolute;color:#345}</style><title>loading</title></head><body>${lib}<script>
const views=${JSON.stringify(views)},style=${JSON.stringify(opt.style)},focus=${JSON.stringify(opt.focus ? opt.focus.split(',').map(Number) : null)},pose=${JSON.stringify(opt.pose || '')},clip=${JSON.stringify(opt.clip || '')},live=${/\.html$/i.test(out)},person=${+opt.person || 1.65},more=${JSON.stringify(more)},S=${S},cols=${cols},rows=${rows};
const bin=Uint8Array.from(atob("${readFileSync(pos[0]).toString('base64')}"),c=>c.charCodeAt(0));
const die=e=>{console.log('PREVIEW FAILED: '+(e&&e.message||e));document.body.innerHTML='<h1>PREVIEW FAILED: '+(e&&e.message||e)+'</h1>'};
addEventListener('error',e=>die(e.message));
const WALK='upperarm.L:0,0,-16;upperarm.R:0,0,16;forearm.L:-40,0,0;forearm.R:-82,0,0;thigh.L:-28,0,0;shin.L:12,0,0;thigh.R:20,0,0;shin.R:34,0,0;chest:0,8,0;head:0,-6,3';
const TROT='shoulder.L:20,0,0;shoulder.R:-24,0,0;forepaw.R:42,0,0;thigh.L:-20,0,0;shin.L:8,0,0;thigh.R:18,0,0;hindpaw.R:22,0,0;neck:-4,0,0;head:4,8,0;tail1:0,10,0;tail2:0,14,0;wing1.L:0,0,-24;wing2.L:0,0,-16;wing3.L:0,0,-14;wing1.R:0,0,24;wing2.R:0,0,16;wing3.R:0,0,14';
const vert='varying vec3 vC,vN,vP;\\nvoid main(){\\n#ifdef USE_COLOR\\nvC=color;\\n#else\\nvC=vec3(1.);\\n#endif\\nvN=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*p;}';
const toon=(c,vc,side,metal)=>new THREE.ShaderMaterial({vertexColors:vc,side,uniforms:{base:{value:c},metal:{value:metal||0}},vertexShader:vert,fragmentShader:\`uniform vec3 base;uniform float metal;varying vec3 vC,vN,vP;
 void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 c=pow(vC*base,vec3(1./2.2)),L=normalize(vec3(-.45,.65,.6));float l=smoothstep(-.03,.03,dot(N,L)-.02);
 vec3 dark=pow(c,vec3(1.3))*vec3(.92,.80,.82);c=mix(dark,c*(1.+.05*smoothstep(.3,1.,dot(N,L))),l);
 float h=N.y*.75-N.x*.35+N.z*.2;c=mix(c,c*(.62+.5*smoothstep(-.1,.0,h))+vec3(.5,.47,.4)*smoothstep(.52,.56,h)*(1.-smoothstep(.78,.82,h)),metal); // banded metal
 c+=.12*smoothstep(.72,.8,1.-max(dot(N,normalize(-vP)),0.))*smoothstep(.1,.3,dot(N,normalize(vec3(.8,.35,-.1))));gl_FragColor=vec4(c,1.);}\`});
const ink=w=>new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'void main(){vec4 p=modelViewMatrix*vec4(position+normal*'+w.toFixed(6)+',1.);gl_Position=projectionMatrix*p;}',fragmentShader:'void main(){gl_FragColor=vec4(.2,.1,.1,1.);}'});
try{const others=Promise.all(more.map(m=>new Promise((ok,no)=>new THREE.GLTFLoader().parse(Uint8Array.from(atob(m),c=>c.charCodeAt(0)).buffer,'',ok,no))));new THREE.GLTFLoader().parse(bin.buffer,'',async g=>{try{
 if(more.length){g.scene.updateMatrixWorld(true);const row=new THREE.Box3().setFromObject(g.scene),gap=.25;g.scene.traverse(o=>{if(o.isSkinnedMesh)o.userData.off=new THREE.Matrix4().makeTranslation(0,-row.min.y,0)});g.scene.children.forEach(o=>o.position.y-=row.min.y);let x=row.max.x+gap;for(const e of await others){e.scene.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(e.scene),d=[x-b.min.x,-b.min.y,-(b.min.z+b.max.z)/2];e.scene.traverse(o=>{if(o.isSkinnedMesh)o.userData.off=new THREE.Matrix4().makeTranslation(...d)});const w=new THREE.Group();w.position.set(...d);w.add(e.scene);g.scene.add(w);x+=b.max.x-b.min.x+gap}}
 const scene=new THREE.Scene(),r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 r.setSize(S*cols,S*rows);r.setClearColor(0xdfe3e8);r.outputEncoding=style==='toon'?THREE.LinearEncoding:THREE.sRGBEncoding;document.body.append(r.domElement);
 g.scene.updateMatrixWorld(true);const spots={};{const bb=new THREE.Box3().setFromObject(g.scene),h=bb.max.y-bb.min.y,mid=bb.getCenter(new THREE.Vector3());spots[' ']=()=>[mid,h];
  spots.head=[new THREE.Vector3(mid.x,bb.max.y-h*.09,mid.z),h*.24];g.scene.traverse(o=>{if(!o.isBone)return;const p=o.getWorldPosition(new THREE.Vector3());if(o.name==='head'){let top=-1e9;g.scene.traverse(s=>{if(!s.isSkinnedMesh)return;const i=s.skeleton.bones.indexOf(o),J=s.geometry.attributes.skinIndex,W=s.geometry.attributes.skinWeight,P=s.geometry.attributes.position;for(let v=0;v<P.count;v++)if((J.getX(v)===i&&W.getX(v)>.6))top=Math.max(top,P.getY(v))});const k=(top>p.y?top:bb.max.y)-p.y;if(k>0)spots.head=[new THREE.Vector3(p.x,p.y+k*.42,p.z),k*1.75];let beast=false;g.scene.traverse(s=>{if(s.isBone&&/^(hindpaw|forepaw)/.test(s.name))beast=true});if(beast){const B=new THREE.Box3(),v3=new THREE.Vector3();g.scene.traverse(s=>{if(!s.isSkinnedMesh)return;const i=s.skeleton.bones.indexOf(o),a=s.geometry.attributes;for(let v=0;v<a.position.count;v++)if(a.skinIndex.getX(v)===i&&a.skinWeight.getX(v)>.9)B.expandByPoint(v3.fromBufferAttribute(a.position,v))});const z=B.getSize(new THREE.Vector3());spots.head=[B.getCenter(new THREE.Vector3()),Math.max(z.x,z.y,z.z)*1.25]}}else if(/^hand[LR]$/.test(o.name)){const c=new THREE.Vector3();let n=0;o.children.forEach(k=>{if(k.isBone&&!/^thumb/.test(k.name)){c.add(k.getWorldPosition(new THREE.Vector3()));n++}});spots[o.name]=n?[p.clone().lerp(c.multiplyScalar(1/n),.95),h*.15]:[p,h*.2]}else spots[o.name]=[p,h*.2]})}
 const rest={},there={},noted=t=>{there[t]={};g.scene.traverse(o=>{if(o.isBone)there[t][o.name]=o.matrixWorld.clone()})};g.scene.traverse(o=>{if(o.isBone)rest[o.name]=o.matrixWorld.clone()}); // close-ups follow a bone into its pose
 // states: every pose starts from the untouched file, so clips and walking pose can stand side by side in one picture
 g.scene.traverse(o=>{if(o.isBone){o.userData.q0=o.quaternion.clone();o.userData.p0=o.position.clone()}if(o.isSkinnedMesh)o.userData.g0=o.geometry});
 const reset=()=>g.scene.traverse(o=>{if(o.isBone){o.quaternion.copy(o.userData.q0);o.position.copy(o.userData.p0)}if(o.isSkinnedMesh)o.geometry=o.userData.g0});
 const setClip=tags=>{const face={};for(const tag of tags.split('+'))oneClip(tag,face);g.scene.traverse(o=>{const w=face[o.name],M=o.isSkinnedMesh&&o.geometry.morphAttributes.position;if(!w||!M)return;const p=o.userData.g0.attributes.position.clone(),e=o.geometry.clone();for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);M.forEach((m,k)=>{if(w[k]){x+=m.getX(i)*w[k];y+=m.getY(i)*w[k];z+=m.getZ(i)*w[k]}});p.setXYZ(i,x,y,z)}e.setAttribute('position',p);e.morphAttributes={};o.geometry=e});bend()};
 const oneClip=(tag,face)=>{const [name,much=1]=tag.split('*'),[n,at]=name.split('~'),a=(g.animations||[]).find(a=>a.name===n);if(!a||(at==null&&n.startsWith('face|'))){let key=0;if(n.startsWith('face|'))g.scene.traverse(o=>{const k=(o.morphTargetDictionary||{})[n.slice(5)];if(k!=null){key=1;const w=face[o.name]||(face[o.name]=[]);w[k]=(w[k]||0)+ +much}});if(key||a)return;die('no clip named '+n+'. Clips: '+((g.animations||[]).map(a=>a.name).join(', ')||'none'));return}for(const t of a.tracks){const [b,k]=t.name.split('.');if(k!=='quaternion'&&k!=='position'&&k!=='morphTargetInfluences')continue;const v=at==null?Array.from(t.values.slice(-t.getValueSize())):Array.from(t.createInterpolant().evaluate(a.duration*at));if(k==='morphTargetInfluences'){const w=face[b]||(face[b]=[]);v.forEach((q,i)=>w[i]=(w[i]||0)+q*much);continue}g.scene.traverse(o=>{if(o.isBone&&o.name===b)o[k].fromArray(v)})}};
 const bend=()=>{g.scene.updateMatrixWorld(true);
 g.scene.traverse(o=>{if(!o.isSkinnedMesh)return;o.skeleton.update();const p=o.geometry.attributes.position,t=new THREE.Vector3(),w=[];
  const n=o.geometry.attributes.normal,J=o.geometry.attributes.skinIndex,W=o.geometry.attributes.skinWeight,nn=[],m=new THREE.Matrix4(),d=new THREE.Vector3(),s=new THREE.Vector3(); // keep hand-edited normals: rotate them with the bones
  for(let i=0;i<p.count;i++){o.boneTransform(i,t);w.push(t.x,t.y,t.z);s.set(0,0,0);for(const k of ['getX','getY','getZ','getW']){const j=J[k](i),q=W[k](i);if(!q)continue;m.multiplyMatrices(o.skeleton.bones[j].matrixWorld,o.skeleton.boneInverses[j]);s.addScaledVector(d.fromBufferAttribute(n,i).transformDirection(m),q)}s.normalize();nn.push(s.x,s.y,s.z)}
  o.geometry=o.geometry.clone();o.geometry.boundingBox=o.geometry.boundingSphere=null;o.geometry.setAttribute('position',new THREE.Float32BufferAttribute(w,3));o.geometry.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3))})};
 const split=views.some(v=>v.includes('@pose')),setPose=(pose,loose)=>{const at=n=>{let p=null;n=THREE.PropertyBinding.sanitizeNodeName(n);g.scene.traverse(o=>{if(o.isBone&&o.name===n)p=o.getWorldPosition(new THREE.Vector3())});return p},busy=s=>{const a=at('forearm.'+s),b=at('hand.'+s);return a&&b&&b.z-a.z>.45*a.distanceTo(b)},keep=loose?['L','R'].filter(busy):[]; // arms already bent to hold something stay as they are
 for(const q of pose.split(';').filter(Boolean)){const [n,v]=q.split(':');if(keep.some(s=>n==='upperarm.'+s||n==='forearm.'+s))continue;const k=THREE.PropertyBinding.sanitizeNodeName(n.trim());let b=null;g.scene.traverse(o=>{if(o.isBone&&o.name===k)b=o});if(!b){if(loose)continue;die('no bone named '+n);return}
  v.split(',').forEach((a,i)=>{b.rotation['xyz'[i]]+=a*Math.PI/180})}
 bend()};
 if(pose&&!split)setPose(pose);if(clip)setClip(clip);g.scene.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(g.scene),c=box.getCenter(new THREE.Vector3()),z=box.getSize(new THREE.Vector3());let size=Math.max(z.x,z.y,z.z)*1.08;
 if(focus){c.set(focus[0],focus[1],focus[2]);size=focus[3]}
 let own=false;g.scene.traverse(o=>{if(o.isMesh&&/outline/i.test(o.name+o.material.name))own=true}); // the file brings its own contour
 const fill=scene=>g.scene.traverse(o=>{if(!o.isMesh)return;const m=o.material,glow=!!m.emissive&&m.emissive.r+m.emissive.g+m.emissive.b>.05,flat=m.isMeshBasicMaterial||glow,vc=!!o.geometry.attributes.color;
  const w=new THREE.Mesh(o.geometry);w.matrixAutoUpdate=false;w.matrix.copy(o.isSkinnedMesh?(o.userData.off||new THREE.Matrix4()):o.matrixWorld);
  if(/outline/i.test(o.name+o.material.name)&&style!=='toon'&&style!=='color')return;
  if(flat&&(style==='toon'||style==='color')){const c=m.color.clone();w.material=new THREE.ShaderMaterial({vertexColors:vc,side:m.side,uniforms:{base:{value:c}},vertexShader:vert,fragmentShader:'uniform vec3 base;varying vec3 vC;void main(){gl_FragColor=vec4(pow(vC*base,vec3(1./2.2)),1.);}'})}
  else if(style==='toon'){w.material=toon(m.color,vc,m.side,m.metalness);if(!own){const k=new THREE.Mesh(o.geometry,ink(size*.0022));k.matrixAutoUpdate=false;k.matrix.copy(w.matrix);scene.add(k)}}
  else if(style==='silhouette')w.material=new THREE.MeshBasicMaterial({color:0x1a2030,side:THREE.DoubleSide});
  else if(style==='wire'){w.material=new THREE.MeshLambertMaterial({color:0xd8dde4,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});const k=new THREE.Mesh(o.geometry,new THREE.MeshBasicMaterial({wireframe:true,color:0x2a4a70}));k.matrixAutoUpdate=false;k.matrix.copy(w.matrix);scene.add(k)}
  else if(style==='color')w.material=new THREE.MeshStandardMaterial({color:m.color,vertexColors:vc,roughness:m.roughness,metalness:m.metalness,side:m.side});
  else w.material=new THREE.MeshStandardMaterial({color:0x9a928a,roughness:.8,side:THREE.DoubleSide});
  scene.add(w);
  if(glow&&(style==='toon'||style==='color')){const b=new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position),d=b.getSize(new THREE.Vector3()).length();if(!o.isSkinnedMesh)b.applyMatrix4(o.matrixWorld);if(d<size*.25){ // soft halo, only to show that this part emits light
   const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),q=x.createRadialGradient(32,32,4,32,32,32),e=m.emissive.clone().convertLinearToSRGB(),h=[e.r,e.g,e.b].map(v=>Math.round(v*255)).join();q.addColorStop(0,'rgba('+h+',.75)');q.addColorStop(1,'rgba('+h+',0)');x.fillStyle=q;x.fillRect(0,0,64,64);
   const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));s.position.copy(b.getCenter(new THREE.Vector3()));s.scale.setScalar(d*2.4);scene.add(s)}}});
 fill(scene);
 const rig=new THREE.Group();scene.add(rig);
 for(const [col,i,p] of [[0xfff1e0,.95,[-.75,.8,.55]],[0xbfd4ff,.22,[1,.1,.5]],[0xffffff,.45,[.3,.6,-1]]]){const l=new THREE.DirectionalLight(col,i);l.position.set(...p);rig.add(l)}
 const sky=new THREE.HemisphereLight(0xffffff,0x8a8078,.35);scene.add(sky);
 const D={front:[0,0,1],q:[.75,.18,.75],side:[1,0,0],left:[-1,0,0],back:[0,0,-1],qback:[-.75,.18,-.75],top:[0,1,.001],below:[.25,-.75,.75],high:[.62,.5,.78],scale:[0,.06,1]};
 r.setScissorTest(true);
 const lamp=q=>rig.quaternion.copy(q);
 if(live){r.setScissorTest(false);let ry=.5,rx=.08,zoom=1,spin=true;const cam=new THREE.PerspectiveCamera(24,1,size*.02,size*20),el=r.domElement;
  const draw=()=>{const w=innerWidth,h=innerHeight;if(el.width!==w*r.getPixelRatio()||el.height!==h*r.getPixelRatio())r.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();
   const D=(focus?size/Math.min(1,cam.aspect):Math.max(z.y,Math.hypot(z.x,z.z)/cam.aspect)*1.12)/2/Math.tan(Math.PI/15)*zoom+(focus?0:Math.min(z.x,z.z)/2);cam.position.set(c.x+D*Math.sin(ry)*Math.cos(rx),c.y+D*Math.sin(rx),c.z+D*Math.cos(ry)*Math.cos(rx));cam.lookAt(c);cam.updateMatrixWorld();lamp(cam.quaternion);r.setViewport(0,0,w,h);r.render(scene,cam)};
  r.setPixelRatio(Math.min(devicePixelRatio,2));el.style.touchAction='none';el.style.cursor='grab';let last=null;
  el.onpointerdown=e=>{last=[e.clientX,e.clientY];spin=false;el.setPointerCapture(e.pointerId)};el.onpointerup=()=>{last=null};
  el.onpointermove=e=>{if(!last)return;ry-=(e.clientX-last[0])*.008;rx=Math.max(-1.4,Math.min(1.4,rx+(e.clientY-last[1])*.006));last=[e.clientX,e.clientY]};
  el.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.25,Math.min(2,zoom*(1+e.deltaY*.001)))},{passive:false});
  (function loop(){if(spin)ry+=.004;draw();requestAnimationFrame(loop)})();document.title='3D preview';return}
 const scenes={rest:scene},boxes={};if(views.includes('scale')){scenes.scale=new THREE.Scene();fill(scenes.scale)}
 for(const v of views)for(const t of v.split('@').slice(1))if(t.includes('|')&&!scenes[t]){reset();setClip(t);noted(t);fill(scenes[t]=new THREE.Scene());boxes[t]=box.clone().union(new THREE.Box3().setFromObject(scenes[t]))}if(split){reset();let beast=false;g.scene.traverse(o=>{if(o.isBone&&/^(hindpaw|forepaw)/.test(o.name))beast=true});setPose(pose||(beast?TROT:WALK),!pose);noted('pose');const s2=scenes.pose=new THREE.Scene();fill(s2)}
 let sbox=null;if(views.includes('scale')){const s=scenes.scale,p=person,x=box.min.x-p*.38,x2=x-p*.78,y=box.min.y,Z=box.max.z,gray=toon(new THREE.Color(.34,.36,.4),false,THREE.FrontSide,0),put=(G,a,b,c,e)=>{const m=new THREE.Mesh(G,gray);m.position.set(a,b,c);if(e)m.rotation.z=e;s.add(m)}; // gray person and door frame
  put(new THREE.SphereGeometry(p*.068,20,14),x,y+p*.93,Z);put(new THREE.CylinderGeometry(p*.028,p*.03,p*.06,12),x,y+p*.845,Z);{const G=new THREE.CylinderGeometry(p*.115,p*.085,p*.34,18);G.scale(1,1,.62);put(G,x,y+p*.66,Z)}{const G=new THREE.SphereGeometry(p*.1,18,12);G.scale(1,.7,.7);put(G,x,y+p*.5,Z)}for(const k of [1,-1]){put(new THREE.CylinderGeometry(p*.05,p*.03,p*.49,12),x+k*p*.05,y+p*.255,Z);put(new THREE.BoxGeometry(p*.06,p*.035,p*.14),x+k*p*.05,y+p*.0175,Z+p*.03);put(new THREE.CylinderGeometry(p*.026,p*.02,p*.42,10),x+k*p*.145,y+p*.61,Z,k*.13)}
  const dw=p*.64,dh=p*1.3,f=p*.045;for(const k of [1,-1])put(new THREE.BoxGeometry(f,dh+f,f),x2+k*(dw+f)/2,y+(dh+f)/2,Z);put(new THREE.BoxGeometry(dw+2*f,f,f),x2,y+dh+f/2,Z);sbox=box.clone();sbox.expandByPoint(new THREE.Vector3(x2-dw*.6,y+dh+f,Z))}
 views.forEach((v,i)=>{const tag=v.split('@'),posed=tag.includes('pose'),state=tag.find(t=>t.includes('|')),spot=tag.slice(1).find(t=>t!=='pose'&&t!==state),scene=scenes[state||(posed?'pose':tag[0]==='scale'?'scale':'rest')],keep=[c.clone(),size];v=tag[0];if(v==='scale')sbox.getCenter(c);scene.add(rig);scene.add(sky);
  if(spot){let s=spots[THREE.PropertyBinding.sanitizeNodeName(spot)];if(!s)return die('no bone named '+spot);const n=THREE.PropertyBinding.sanitizeNodeName(spot),q=there[state||(posed?'pose':'')];if(q&&q[n]&&rest[n])s=[s[0].clone().applyMatrix4(rest[n].clone().invert()).applyMatrix4(q[n]),s[1]];c.copy(s[0]);size=s[1]}
  const d=new THREE.Vector3(...(v==='side'&&/[.]?R$/.test(spot||'')?D.left:D[v]||D.front)).normalize(),cam=new THREE.PerspectiveCamera(20,1,size*.05,size*20);
  cam.position.copy(c).addScaledVector(d,size/2/Math.tan(Math.PI/18)*1.06);cam.lookAt(c);cam.updateMatrixWorld();
  if(!spot&&!focus)for(let k=0;k<3;k++){let m=0;for(let q=0;q<8;q++){const p=(b=>new THREE.Vector3(q&1?b.max.x:b.min.x,q&2?b.max.y:b.min.y,q&4?b.max.z:b.min.z))(v==='scale'?sbox:boxes[state]||box).project(cam);m=Math.max(m,Math.abs(p.x),Math.abs(p.y))}cam.position.sub(c).multiplyScalar(Math.max(.2,m*1.06)).add(c);cam.updateMatrixWorld()} // fill the frame
  rig.quaternion.copy(cam.quaternion);
  const x=i%cols*S,y=Math.floor(i/cols)*S;r.setViewport(x,S*rows-y-S,S,S);r.setScissor(x,S*rows-y-S,S,S);r.render(scene,cam);
  document.body.insertAdjacentHTML('beforeend','<b style="left:'+(x+8)+'px;top:'+(y+6)+'px">'+tag.join(' ').replace(/^qback\\b/,'three-quarter back').replace(/^q\\b/,'three-quarter')+(v==='scale'?': gray person '+person+' m, model '+z.y.toFixed(2)+' m high':'')+'</b>');c.copy(keep[0]);size=keep[1]});
 document.title='done';
}catch(e){die(e)}},die)}catch(e){die(e)}
</script>`;
if (/\.html$/i.test(out)) { writeFileSync(out, page); console.log(out); process.exit(0); }
const dir = mkdtempSync(join(tmpdir(), 'preview-')), file = join(dir, 'p.html');
writeFileSync(file, page);
const run = spawnSync(browser, ['--headless=new', `--user-data-dir=${join(dir, 'profile')}`, '--no-first-run', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-logging=stderr',
  '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${S * cols},${S * rows}`, '--virtual-time-budget=15000', `--screenshot=${out}`, pathToFileURL(file).href], { encoding: 'utf8', timeout: 120000 });
try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
const log = (run.stderr || '').split('\n').filter(l => /CONSOLE|PREVIEW/.test(l)).join('\n');
if (/PREVIEW FAILED|Error/.test(log)) { console.error(log); process.exit(1); }
if (!/bytes written/.test(run.stderr + run.stdout)) { console.error('Browser did not produce an image.\n' + (run.stderr || run.error)); process.exit(1); }
console.log(out);
