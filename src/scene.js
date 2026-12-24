import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FOOD, layout } from './foods.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const FOV = 28, HX = 0.73, OPEN = 2.2, PULL = 0.43;

/* ---------- 材质：光影都在贴图里，这里只补高光和同色软边 ---------- */
const VS = `varying vec2 vUv; varying vec3 vN, vW; varying vec3 vC;
void main(){ vUv=uv;
#ifdef USE_COLOR
 vC=color.rgb;
#elif defined(USE_COLOR_ALPHA)
 vC=color.rgb;
#else
 vC=vec3(0.);
#endif
 vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const LIB = `varying vec2 vUv; varying vec3 vN, vW; varying vec3 vC;
float win(vec3 r, vec3 d, vec2 s, float b){ vec3 x=normalize(cross(vec3(0.,1.,0.),d)), y=cross(d,x); float k=dot(r,d); vec2 p=vec2(dot(r,x),dot(r,y))/max(k,.001);
 vec2 q=smoothstep(s+b,s-b,abs(p)); return k>0.?q.x*q.y:0.; }
vec3 L1=normalize(vec3(-.55,.62,.75)), L2=normalize(vec3(.95,.15,.5));`;
const FS = `uniform sampler2D map; uniform vec3 tint, trim; uniform float gloss; ${LIB}
void main(){ vec3 c=texture2D(map,vUv).rgb; vec3 n=normalize(vN), v=normalize(cameraPosition-vW);
 float k=min(1.,vC.r+vC.g); if(k>0.){ vec3 l=c*1.85; l/=pow(1.+pow(l,vec3(5.)),vec3(.2)); vec3 p=mix(trim,tint,vC.r/max(k,.001));   // 白釉上色：提亮，暗处往同色加深，不发灰
  c=mix(c,l*pow(p,1.+.25*(1.-l)),k); }
 float ndv=clamp(dot(n,v),0.,1.), e=pow(1.-ndv,3.2);
 vec3 deep=c*c/max(max(c.r,max(c.g,c.b)),.05); c=mix(c,deep*.80,e*.62);
 vec3 r=reflect(-v,n); float f=.35+.65*pow(1.-ndv,2.);
 float s=win(r,L1,vec2(.34,.46),.20)+.30*win(r,L2,vec2(.12,.7),.12);
 c+=gloss*(.35+.65*vC.r+.0)*s*f*vec3(1.,.985,.97)*1.1;
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
const FS_CHROME = `${LIB} void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW), r=reflect(-v,n);
 float y=r.y; vec3 c=mix(vec3(.62,.52,.60),vec3(.93,.88,.93),smoothstep(-.9,-.05,y)); c=mix(c,vec3(.20,.17,.24),smoothstep(-.10,.02,y)*(1.-smoothstep(.10,.34,y))*.8);
 c=mix(c,vec3(.97,.97,1.),smoothstep(.30,.75,y)); c+=win(r,L1,vec2(.3,.5),.1)*.8+win(r,L2,vec2(.12,.9),.05)*.6;
 c*=.82+.18*dot(n,v); gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
const FS_GLASS = `uniform vec3 col; uniform float base; ${LIB} void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW); if(dot(n,v)<0.)n=-n; vec3 r=reflect(-v,n);
 float e=pow(1.-clamp(dot(n,v),0.,1.),2.5); float s=win(r,L1,vec2(.5,.35),.12); gl_FragColor=vec4(mix(col,vec3(1.),s*.8),clamp(base+e*.38+s*.28,0.,.85));
 #include <colorspace_fragment>
}`;
const FS_FLOOR = `varying vec2 vUv; varying vec3 vN, vW, vC; void main(){ vec2 p=vW.xz*1.55; vec2 g=fract(p*.5)-.5; vec2 w=fwidth(p)*.75; vec2 i=clamp(g/(w+1e-4)*2.,-1.,1.); float k=.5-.5*i.x*i.y;
 k=mix(k,.5,smoothstep(.25,.9,max(w.x,w.y)));
 vec3 c=mix(vec3(1.,.955,.975),vec3(.955,.80,.885),k); float d=length(vW.xz*vec2(1.,.85)-vec2(0.,.4)); float a=smoothstep(4.6,1.2,d);
 vec2 q=(vW.xz-vec2(0.,-.42))/vec2(.86,.60); float sh=1.-.42*exp(-pow(length(q*q*q),.75)*.9); gl_FragColor=vec4(c*mix(vec3(.60,.42,.60),vec3(1.),sh),a);
 #include <colorspace_fragment>
}`;
const shared = { tint: { value: new THREE.Color('#ffe07a') }, trim: { value: new THREE.Color('#fff0b8') } };
const baked = (map, gloss, vertexColors = false) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, vertexColors, uniforms: { map: { value: map }, gloss: { value: gloss }, ...shared } });
/* 描边：沿平滑法线往外撑一圈，只露背面。颜色取物体自己贴图的深一号，粗细按屏幕像素算，远近都是细细一条 */
const VS_LINE = `attribute vec3 sn; uniform float px, thin; uniform vec2 res; varying vec2 vUv; varying vec3 vC;
void main(){ vUv=uv;
#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
 vC=color.rgb;
#else
 vC=vec3(0.);
#endif
 vec4 e=modelViewMatrix*vec4(position,1.); e.xyz*=1.+.004/max(-e.z,.1); vec4 p=projectionMatrix*e; vec2 d=(projectionMatrix*vec4(mat3(modelViewMatrix)*sn,0.)).xy*res; p.xy+=d/max(length(d),1e-5)*px*thin*2./res*p.w; gl_Position=p; }`;
const FS_LINE = `uniform sampler2D map; uniform vec3 tint, trim; varying vec2 vUv; varying vec3 vC;
void main(){ vec3 c=texture2D(map,vUv).rgb; float k=min(1.,vC.r+vC.g); if(k>0.) c=mix(c,mix(trim,tint,vC.r/max(k,.001))*.95,k);
 float m=max(c.r,max(c.g,c.b)), lo=min(c.r,min(c.g,c.b)), sat=(m-lo)/max(m,.05); vec3 deep=mix(c,c*c/max(m,.05),.7);
 gl_FragColor=vec4(mix(deep*vec3(.50,.36,.46),deep*vec3(.46,.40,.40),smoothstep(.15,.6,sat))+vec3(.030,.018,.024),1.);
#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
 gl_FragColor.rgb=mix(gl_FragColor.rgb,c,.32);   // 冰箱自己的线再淡一点，让吃的更显眼
#endif
 #include <colorspace_fragment>
}`;
const line = { px: { value: 1.3 }, res: { value: new THREE.Vector2(1, 1) } };
const FINE = { sprouts: .4, enoki: .45, cilantro: .5, chives: .6, spinach: .7, strawberry: .75, grape: .8, bamboo: .7, water_spinach: .7, nuts: .7, seeds: .8, popcorn: .7, durian: .7, sea_cucumber: .7, crayfish: .7, eel: .7, pomegranate: .7, shaomai: .8, lamb: .6, duck: .6, goose: .6, jianbing: .8 };   // 细碎的东西线要更细，不然糊成一团
const lined = (map, vertexColors = false, thin = 1) => new THREE.ShaderMaterial({ vertexShader: VS_LINE, fragmentShader: FS_LINE, vertexColors, side: THREE.BackSide, uniforms: { map: { value: map }, thin: { value: thin }, ...shared, ...line } });
function smooth(g) {          // 同一位置的顶点共用一个法线，硬棱处描边才不会裂开
  const p = g.attributes.position, n = g.attributes.normal, M = new Map(), id = new Uint32Array(p.count), acc = [];
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 4e3)},${Math.round(p.getY(i) * 4e3)},${Math.round(p.getZ(i) * 4e3)}`; let q = M.get(k); if (q === undefined) { q = acc.length / 3; M.set(k, q); acc.push(0, 0, 0); } id[i] = q; acc[q * 3] += n.getX(i); acc[q * 3 + 1] += n.getY(i); acc[q * 3 + 2] += n.getZ(i); }
  // 籽、芝麻这种小碎块不描边，不然全是黑点
  const nq = acc.length / 3, up = Uint32Array.from({ length: nq }, (_, i) => i), ix = g.index, find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, bx = new Float32Array(nq * 6).fill(1e9);
  for (let i = 0; i < ix.count; i += 3) { const a = find(id[ix.getX(i)]), b = find(id[ix.getX(i + 1)]); up[a] = b; up[find(id[ix.getX(i + 2)])] = find(b); }
  for (let i = 0; i < p.count; i++) { const q = find(id[i]) * 6, v = [p.getX(i), p.getY(i), p.getZ(i)]; for (let k = 0; k < 3; k++) { bx[q + k] = Math.min(bx[q + k], v[k]); bx[q + 3 + k] = Math.min(bx[q + 3 + k], -v[k]); } }
  const tiny = i => { const q = find(id[i]) * 6; return Math.max(-bx[q + 3] - bx[q], -bx[q + 4] - bx[q + 1], -bx[q + 5] - bx[q + 2]) < .030; };
  const o = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { if (tiny(i)) continue; const q = id[i] * 3, l = Math.hypot(acc[q], acc[q + 1], acc[q + 2]) || 1; o[i * 3] = acc[q] / l; o[i * 3 + 1] = acc[q + 1] / l; o[i * 3 + 2] = acc[q + 2] / l; }
  g.setAttribute('sn', new THREE.BufferAttribute(o, 3));
}
const chrome = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_CHROME });
const glassy = (c, b) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_GLASS, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { col: { value: new THREE.Color(c) }, base: { value: b } } });

function blobTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 6, 64, 64, 62);
  r.addColorStop(0, 'rgba(96,60,104,.62)'); r.addColorStop(.55, 'rgba(96,60,104,.30)'); r.addColorStop(1, 'rgba(96,60,104,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}
function glowTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.filter = 'blur(7px)'; g.fillStyle = 'rgba(255,120,170,.75)'; g.beginPath(); g.roundRect(18, 18, 220, 92, 26); g.fill();
  g.filter = 'none'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 4; g.setLineDash([12, 9]); g.beginPath(); g.roundRect(26, 24, 204, 80, 22); g.stroke();
  return new THREE.CanvasTexture(c);
}

/* 每一格的范围（three 坐标，挂在各自的门/抽屉上） */
const ZONES = {
  freezer: { p: 'root', y: 2.318, x: [-.58, .14], z: [-.80, -.26], h: .55, name: '冷冻层', door: 'freezer' },
  s2: { p: 'root', y: 1.668, x: [-.60, .60], z: [-.80, -.29], h: .42, name: '上层', door: 'main' },
  s1: { p: 'root', y: 1.208, x: [-.60, .60], z: [-.80, -.29], h: .44, name: '中层', door: 'main' },
  s0: { p: 'root', y: .728, x: [-.60, .60], z: [-.80, -.29], h: .46, name: '下层', door: 'main' },
  drawer: { p: 'drawer', y: .264, x: [-.58, .58], z: [-.81, -.30], h: .44, name: '果蔬抽屉', door: 'main' },
  b2: { p: 'main', y: 1.576, x: [HX - .53, HX + .53], z: [-.155, -.153], h: .55, name: '门上格', door: 'main', s: .84, bin: 1 },
  b1: { p: 'main', y: .986, x: [HX - .53, HX + .53], z: [-.155, -.153], h: .55, name: '门中格', door: 'main', s: .84, bin: 1 },
  b0: { p: 'main', y: .316, x: [HX - .53, HX + .53], z: [-.155, -.153], h: .60, name: '门下格', door: 'main', s: .84, bin: 1 },
};
export { ZONES, FOOD };

const VIEWS = {
  closed: { t: [.10, 1.50, 0], yaw: .30, pitch: .07, w: 2.16, h: 4.05 },
  main: { t: [-.02, 1.20, -.2], yaw: .10, pitch: .10, w: 1.62, h: 2.5 },
  freezer: { t: [0, 2.22, -.2], yaw: .08, pitch: .05, w: 1.62, h: 1.6 },
  drawer: { t: [0, .90, -.05], yaw: .02, pitch: .80, w: 1.52, h: 1.6 },
  door: { t: [-1.12, 1.12, .62], yaw: .80, pitch: .12, w: 1.42, h: 2.5 },
};

/* 手里那样东西的白边：先画一张剪影，再往外扩一圈，像剪下来的贴纸 */
const FS_CUT = `uniform sampler2D map; uniform vec2 px; uniform float r; varying vec2 vUv;
void main(){ float a=texture2D(map,vUv).a, s=0.; for(int i=0;i<20;i++){ float t=float(i)*.31416; vec2 d=vec2(cos(t),sin(t))*px; a=max(a,texture2D(map,vUv+d*r).a); if(i<10){ vec2 e=vec2(cos(t*2.),sin(t*2.))*px; a=max(a,texture2D(map,vUv+e*r*.55).a); s+=texture2D(map,vUv+e*r*1.15+vec2(0.,r*1.25)*px).a; } }
 a=smoothstep(.25,.75,a); s=s*.1*.34; float o=a+s*(1.-a); gl_FragColor=vec4(mix(vec3(.60,.24,.40),vec3(1.),a/max(o,.001)),o); }`;
/* 拿起来时的角度，默认正面微侧；散开的东西换个角度让它们聚拢 */
const POSE = { strawberry: [.3, 1.2] };

/* model(键) → 模型文件的 ArrayBuffer，由入口决定从哪读 */
export async function createScene(canvas, model, hooks) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!hooks.keep });
  renderer.autoClear = false; renderer.setClearColor(0xffffff, 0);
  const scene = new THREE.Scene(), front = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, .5, .05, 40);
  const root = new THREE.Group(); scene.add(root);
  const loader = new GLTFLoader();
  const parse = async k => { const raw = await model(k); return new Promise((ok, no) => loader.parse(raw, '', ok, no)); };

  const fg = await parse('fridge');
  const N = {}; fg.scene.updateMatrixWorld(true);
  [...fg.scene.children].forEach(o => { N[o.name] = o; });
  const GL = { body: .22, door_main: .42, door_freezer: .42, drawer: .15, ice_tray: .3 };
  const mesh = o => o.isMesh ? o : o.children[0];
  for (const [k, o] of Object.entries(N)) o.traverse(m => {
    if (!m.isMesh || m.userData.line) return; m.userData.part = k;
    if (GL[k] !== undefined) { const t = m.material.map; t.anisotropy = 4; m.material = baked(t, GL[k], true); smooth(m.geometry); const h = new THREE.Mesh(m.geometry, lined(t, true)); h.raycast = () => { }; h.userData.line = 1; m.userData.hull = h; }
    else if (k.endsWith('_chrome')) m.material = chrome;
    else if (k === 'glass') { m.material = glassy('#e6f3ff', .13); m.renderOrder = 2; }
    else if (k === 'drawer_clear') { m.material = glassy('#fff1f7', .15); m.renderOrder = 4; }
    else if (k === 'ice') { m.material = glassy('#dcf1ff', .5); m.renderOrder = 1; }
  });
  for (const o of Object.values(N)) { const a = []; o.traverse(m => m.userData.hull && a.push(m)); a.forEach(m => m.add(m.userData.hull)); }
  const drawer = new THREE.Group(); root.add(drawer); drawer.add(N.drawer, N.drawer_clear);
  for (const k of ['body', 'body_chrome', 'glass', 'ice_tray', 'ice']) root.add(N[k]);
  const doorG = {};
  for (const k of ['main', 'freezer']) { const g = new THREE.Group(); g.position.set(-HX, 0, .03); N['door_' + k].position.set(0, 0, 0); N['door_' + k + '_chrome'].position.set(0, 0, 0); g.add(N['door_' + k], N['door_' + k + '_chrome']); root.add(g); doorG[k] = g; }
  const parents = { root, drawer, main: doorG.main };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_FLOOR, transparent: true, depthWrite: false })); floor.renderOrder = -5; scene.add(floor);
  const blobT = blobTexture(), blobM = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, opacity: .8 });
  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const doorShade = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, opacity: 0 })); doorShade.scale.set(1.7, 1, .5); doorShade.position.set(.75, .004, .05); doorShade.renderOrder = -4; doorG.main.add(doorShade);

  /* 食物模板：用到哪样才解哪样 */
  const T = {}, pend = {};
  const load = k => pend[k] ??= parse(k).then(f => {
    let m; f.scene.traverse(o => { if (o.isMesh) m = o; }); const g = m.geometry, q = g.attributes.position, p = new Float32Array(q.count * 3);
    for (let i = 0; i < q.count; i++) { p[i * 3] = q.getX(i) * m.scale.x + m.position.x; p[i * 3 + 1] = q.getY(i) * m.scale.y + m.position.y; p[i * 3 + 2] = q.getZ(i) * m.scale.z + m.position.z; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.boundingBox = g.boundingSphere = null; g.computeBoundingBox(); smooth(g); const map = m.material.map; map.anisotropy = 4;
    T[k] = { g, m: baked(map, m.userData.gloss ?? .4), l: lined(map, false, FINE[k]), b: g.boundingBox };
  }).catch(e => { delete pend[k]; console.error(k, e); });
  const figure = k => { const g = new THREE.Group(); g.add(new THREE.Mesh(T[k].g, T[k].m), new THREE.Mesh(T[k].g, T[k].l)); return g; };

  /* 缩略图：打包时先画好存进页面，手机上不用现画 */
  async function drawThumbs() {
    const out = {}, c2 = new THREE.PerspectiveCamera(24, 1, .1, 10); renderer.setPixelRatio(1); renderer.setSize(320, 320, false); line.res.value.set(320, 320); line.px.value = 2.6; const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    for (const k in FOOD) {
      await load(k); const s = new THREE.Scene(); s.add(figure(k)); const b = T[k].b.getCenter(V()), r = T[k].b.getSize(V()).length() / 2, d = r / Math.sin(.21) * .86;
      const e = d * 1.10, a = /^(yogurt|noodlecup|pasta|soda|sauce|juice|can|milk|water|tea|beer|wine|soysauce|oil|honey|jam|pickles|petcan|milkpowder|soymilk|coffee|milktea|spice)$/.test(k) ? .02 : .28; c2.position.set(b.x + e * a, b.y + e * .32, b.z + e * .9); c2.lookAt(b); renderer.clear(); renderer.render(s, c2); x.clearRect(0, 0, 160, 160); x.drawImage(canvas, 0, 0, 160, 160); out[k] = c.toDataURL('image/webp', .86);
    }
    resize(); return out;
  }

  /* ---------- 物品 ---------- */
  const items = new Map();
  function dress(it) {
    const o = it.o, F = FOOD[it.key]; o.clear();
    const lay = layout(it.key, it.count, T[it.key].b); const box = new THREE.Box3();
    it.body = new THREE.Group(); o.add(it.body);
    lay.forEach(([x, y, z, r = 0]) => { const m = figure(it.key); m.position.set(x, y, z); m.rotation.y = r; m.scale.setScalar(F.s); it.body.add(m); m.updateMatrix(); box.union(T[it.key].b.clone().applyMatrix4(m.matrix)); });
    const s = box.getSize(V()), c = box.getCenter(V());
    it.box = box; it.hx = s.x / 2; it.hz = s.z / 2; it.cx = c.x; it.cz = c.z; it.ht = s.y;
    it.body.position.set(-c.x, 0, -c.z);
    it.shade = new THREE.Mesh(plane, blobM); it.shade.scale.set(s.x * 1.22, 1, s.z * 1.28); it.shade.position.y = .004; it.shade.renderOrder = 3; o.add(it.shade);
    it.proxy = new THREE.Mesh(new THREE.BoxGeometry(s.x * .94, s.y, s.z * .94), new THREE.MeshBasicMaterial({ visible: false })); it.proxy.position.y = s.y / 2; it.proxy.userData.item = it.id; o.add(it.proxy);
  }
  const fits = (z, it) => !z.bin || it.hz * 2 * z.s < .25;
  function spot(zk, it, wx, wz) {        // 找最不挤的位置，不设件数上限
    const z = ZONES[zk], s = z.s || 1, hx = it.hx * s, hz = it.hz * s; let best = null;
    const lim = (a, h) => a[1] - a[0] > 2 * h ? [a[0] + h, a[1] - h] : [(a[0] + a[1]) / 2, (a[0] + a[1]) / 2];
    const X = lim(z.x, hx), Z = lim(z.z, hz); const nx = X[1] > X[0] ? 18 : 0, nz = Z[1] > Z[0] ? 5 : 0;
    wx = clamp(wx ?? X[0], X[0], X[1]); wz = clamp(wz ?? Z[1], Z[0], Z[1]);
    for (let i = -1; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const x = i < 0 ? wx : X[0] + (X[1] - X[0]) * (nx ? i / nx : 0), y = i < 0 ? wz : Z[0] + (Z[1] - Z[0]) * (nz ? j / nz : 0); let ov = 0;
      for (const q of items.values()) { if (q === it || q.zone !== zk || q.away) continue; const s2 = z.s || 1; const ox = hx + q.hx * s2 - Math.abs(q.x - x), oz = hz + q.hz * s2 - Math.abs(q.z - y); if (ox > .012 && oz > .012) ov += ox * oz; }
      const cost = ov * 60 + Math.hypot(x - wx, y - wz); if (!best || cost < best.cost) best = { x, z: y, cost, ov };
      if (i < 0) break;
    }
    return best;
  }
  // 起点再与网格比较，拖到空处就停在手放的地方
  function settle(it, zk, wx, wz) {
    const z = ZONES[zk]; const p = spot0(zk, it, wx, wz); it.zone = zk; it.x = p.x; it.z = p.z; it.away = false; return z;
  }
  function spot0(zk, it, wx, wz) {
    if (wx !== undefined) { const a = spot(zk, it, wx, wz); if (a.ov < .002) return a; }
    const z = ZONES[zk], s = z.s || 1, hx = it.hx * s, hz = it.hz * s, lim = (a, h) => a[1] - a[0] > 2 * h ? [a[0] + h, a[1] - h] : [(a[0] + a[1]) / 2, (a[0] + a[1]) / 2];
    const X = lim(z.x, hx), Z = lim(z.z, hz); let best = null; const tx = wx ?? X[0], tz = wz ?? Z[0];
    for (let i = 0; i <= 24; i++) for (let j = 0; j <= 6; j++) {
      const x = X[0] + (X[1] - X[0]) * i / 24, y = Z[0] + (Z[1] - Z[0]) * j / 6; let ov = 0, hide = 0;
      for (const q of items.values()) { if (q === it || q.zone !== zk || q.away) continue; const ox = hx + q.hx * s - Math.abs(q.x - x), oz = hz + q.hz * s - Math.abs(q.z - y); if (ox > .01 && oz > .01) ov += ox * oz; if (ox > 0) hide += ox / (2 * Math.min(hx, q.hx * s)); }
      const cost = ov * 60 + (wx === undefined ? hide * 3 : 0) + Math.hypot(x - tx, y - tz); if (!best || cost < best.cost) best = { x, z: y, cost, ov, hide };
    }
    return best;
  }
  function crowd(it) {
    const s = ZONES[it.zone].s || 1, r = []; for (const q of items.values()) { if (q === it || q.zone !== it.zone || q.away) continue; const x = (it.hx + q.hx) * s - Math.abs(q.x - it.x), z = (it.hz + q.hz) * s - Math.abs(q.z - it.z); if (x > .012 && z > .012 && x * z > .002) r.push([x * z, q]); }
    return r.sort((a, b) => b[0] - a[0]).map(a => a[1]);
  }
  function autoZone(it) {
    const cold = it.st ? it.st === 'f' : FOOD[it.key].zone[0] === 'freezer'; if (cold && fits(ZONES.freezer, it)) return 'freezer';      // 说了冷冻就进冷冻层；冷冻的再挤也不放冷藏
    const order = [...FOOD[it.key].zone.filter(k => k !== 'freezer'), 's0', 's1', 's2', 'drawer', 'b1', 'b0', 'b2'].filter((k, i, a) => a.indexOf(k) === i && fits(ZONES[k], it));
    // 自动摆放先找前后都不挡人的位置，都满了才往后排塞
    const like = FOOD[it.key].zone, wide = like.some(k => k[0] === 's') || like[0] === 'freezer' ? [...like.filter(k => k !== 'freezer'), 's1', 's0', 's2'] : like.filter(k => k !== 'freezer');
    for (const cover of [.25, .7]) for (const k of wide) if (fits(ZONES[k], it)) { const p = spot0(k, it); if (p.ov < .002 && p.hide < cover) return k; }
    let best = null; for (const k of order) { const p = spot0(k, it); if (p.ov < .002) return k; if (!best || p.ov < best.ov) best = { k, ov: p.ov }; } return best.k;
  }
  const FLAT = new THREE.Quaternion(), TURN = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI);   // 门格里的东西正面朝人
  const home = it => { const z = ZONES[it.zone]; return { p: V(it.x, z.y, it.z), s: z.s || 1, parent: parents[z.p], q: z.bin ? TURN : FLAT }; };
  function seat(it) { const h = home(it); h.parent.add(it.o); it.o.position.copy(h.p); it.o.quaternion.copy(h.q); it.o.scale.setScalar(h.s); it.shade.visible = true; it.mode = 'rest'; }
  function rezone(id, st) { const it = items.get(id); if (!it) return; it.st = st; settle(it, autoZone(it)); if (it.mode === 'rest') seat(it); else if (it.mode === 'fly') flyHome(it); wake(); }      // 改了放法，换到该去的那层
  let turn = 0;
  async function setItems(list) {
    const my = ++turn; await Promise.all(list.map(d => load(d.key))); if (my !== turn) return; list = list.filter(d => T[d.key]);
    const seen = new Set();
    for (const d of list) {
      seen.add(d.id); let it = items.get(d.id);
      if (!it) {
        it = { id: d.id, key: d.key, count: d.count, st: d.st, o: new THREE.Group() }; items.set(d.id, it); dress(it);
        const zk = d.zone || autoZone(it); settle(it, zk, d.x, d.z); seat(it); if (d.pop) { it.o.scale.multiplyScalar(.01); it.mode = 'fly'; it.fly = { t: 0, pop: 1 }; it.v = V(); }
      } else if (it.key !== d.key || it.count !== d.count) { it.key = d.key; it.count = d.count; dress(it); if (!fits(ZONES[it.zone], it)) settle(it, autoZone(it)); else settle(it, it.zone, it.x, it.z); if (it.mode === 'rest') seat(it); else if (show?.it === it) { it.shade.visible = false; it.away = held === it; it.fit = null; } }
    }
    for (const [id, it] of items) if (!seen.has(id)) { it.o.removeFromParent(); items.delete(id); if (held === it) held = null; if (show?.it === it) { show.it = null; if (show.end === undefined) leave(); } }
    wake();
  }

  /* ---------- 门和抽屉：有重量的弹簧 ---------- */
  const mk = () => ({ a: 0, v: 0, t: 0, drag: false });
  const J = { main: mk(), freezer: mk(), drawer: mk() };
  const MAX = { main: OPEN, freezer: OPEN, drawer: PULL };
  let view = 'closed', held = null, dragIt = null;
  const orbit = { y: 0, p: 0, ty: 0, tp: 0 };
  const camS = { t: V(0, 1.52, 0), yaw: .3, pitch: .07, w: 2.02, h: 4.05 };
  function open(k, on) { J[k].t = on ? MAX[k] : 0; if (k === 'main' && !on) J.drawer.t = 0; if (k === 'drawer' && on) J.main.t = MAX.main; wake(); changed(); }
  const isOpen = k => J[k].t > MAX[k] * .4;
  function go(v) {
    view = v; if (v === 'closed') { open('main', false); open('freezer', false); }
    if (v === 'main' || v === 'door') open('main', true); if (v === 'main' || v === 'door') open('drawer', false);
    if (v === 'freezer') open('freezer', true); if (v === 'drawer') open('drawer', true);
    orbit.ty = orbit.tp = 0; wake(); changed();
  }
  function changed() { hooks.state?.({ view, main: isOpen('main'), freezer: isOpen('freezer'), drawer: isOpen('drawer') }); }

  /* ---------- 门上贴纸 ---------- */
  const FACE = { main: { y0: .12, y1: 2.203 }, freezer: { y0: 2.227, y1: 3.0 } };
  const stickers = [];
  function faceZ(k, x, y) { const f = FACE[k], hw = .70, hh = (f.y1 - f.y0) / 2 - .05, cy = (f.y0 + f.y1) / 2; const s = clamp(1 - Math.max(Math.abs(x) / hw, Math.abs(y - cy) / hh), 0, 1); return .131 + .055 * (1 - Math.pow(1 - s, 2.4)) + .006; }
  function wrap(s) {
    const p = s.m.geometry.attributes.position, b = s.base, c = Math.cos(s.r), n = Math.sin(s.r);
    for (let i = 0; i < p.count; i++) { const u = b[i * 2] * s.w * s.k, v = b[i * 2 + 1] * s.h * s.k, x = s.x + u * c - v * n, y = s.y + u * n + v * c; p.setXYZ(i, x + HX, y, faceZ(s.door, x, y) + s.lift - .03); }
    p.needsUpdate = true; s.m.geometry.computeBoundingSphere();
  }
  function addSticker(d) {
    const g = new THREE.PlaneGeometry(1, 1, 10, 10), t = new THREE.CanvasTexture(d.canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    const s = { ...d, m, k: 1, lift: 0, t, base: [] }; for (let i = 0; i < g.attributes.position.count; i++) s.base.push(g.attributes.position.getX(i), g.attributes.position.getY(i));
    m.userData.sticker = s; m.renderOrder = stickers.length ? stickers.at(-1).m.renderOrder + 1e-3 : 5; stickers.push(s); doorG[s.door].add(m); wrap(s); return s;
  }

  function removeSticker(s) { const i = stickers.indexOf(s); if (i < 0) return; stickers.splice(i, 1); s.m.removeFromParent(); s.t.dispose(); s.m.material.dispose(); s.m.geometry.dispose(); wake(); }
  function restick(s) { const f = FACE[s.door], r = .5 * s.w; s.x = clamp(s.x, -.72 + r, .72 - r); s.y = clamp(s.y, f.y0 + r * .9, f.y1 - r * .9); wrap(s); wake(); }

  /* ---------- 拖放高亮 ---------- */
  const glow = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, depthTest: false, opacity: 0 })); glow.renderOrder = 6;
  const zoneBox = {};
  for (const [k, z] of Object.entries(ZONES)) {
    const bin = z.bin, w = z.x[1] - z.x[0], d = bin ? .24 : z.z[1] - z.z[0] + .06;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w + .06, z.h, d), new THREE.MeshBasicMaterial({ visible: false })); m.position.set((z.x[0] + z.x[1]) / 2, z.y + z.h / 2, (z.z[0] + z.z[1]) / 2); m.userData.zone = k; parents[z.p].add(m); zoneBox[k] = m;
  }
  const zoneOpen = k => { const z = ZONES[k]; if (z.door === 'freezer') return J.freezer.a > 1; if (J.main.a < 1) return false; return k !== 'drawer' || J.drawer.a > PULL * .5; };

  /* ---------- 输入 ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let P = null, W = 1, H = 1;
  const aim = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ndc, cam); };
  function pick() {
    const obs = [...[...items.values()].filter(i => i.mode === 'rest').map(i => i.proxy), ...stickers.map(s => s.m), ...['body', 'door_main', 'door_freezer', 'door_main_chrome', 'door_freezer_chrome', 'drawer', 'drawer_clear', 'ice_tray'].map(k => N[k])];
    const hs = ray.intersectObjects(obs, true); if (!hs.length) return null;
    let h = hs[0]; const part = q => q.object.userData.part;
    // 抽屉是透明的：先看后面有没有菜
    if (part(h) === 'drawer_clear' || part(h) === 'drawer') { const i = hs.find(q => q.object.userData.item && items.get(q.object.userData.item).zone === 'drawer'); if (i && J.drawer.a > PULL * .5) return { item: items.get(i.object.userData.item), pt: i.point }; return { joint: 'drawer', pt: h.point }; }
    if (h.object.userData.item) { const it = items.get(h.object.userData.item); if (it.zone === 'drawer' && J.drawer.a < PULL * .5) return { joint: 'drawer', pt: h.point }; return { item: it, pt: h.point }; }
    if (h.object.userData.sticker) { const s = h.object.userData.sticker; if (J[s.door].a < .3) return { sticker: s, pt: h.point }; return { joint: s.door, pt: h.point }; }
    const k = part(h); if (k.startsWith('door_main')) return { joint: 'main', pt: h.point }; if (k.startsWith('door_freezer')) return { joint: 'freezer', pt: h.point };
    return { body: true, pt: h.point };
  }
  canvas.addEventListener('pointerdown', e => {
    if (P) return; canvas.setPointerCapture(e.pointerId); aim(e);
    P = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: false, hit: held ? { held: true } : pick() };
    if (P.hit?.joint) P.a0 = J[P.hit.joint].a; wake();
  });
  canvas.addEventListener('pointermove', e => {
    if (!P || e.pointerId !== P.id) return; const dx = e.clientX - P.x, dy = e.clientY - P.y, h = P.hit;
    if (!P.moved && Math.hypot(dx, dy) > 7) {
      P.moved = true; hooks.touch?.();
      if (h?.item) { dragIt = h.item; dragIt.mode = 'drag'; dragIt.v = V(); scene.attach(dragIt.o); dragIt.shade.visible = false; dragIt.away = true; P.plane = new THREE.Plane().setFromNormalAndCoplanarPoint(cam.getWorldDirection(V()).negate(), h.pt); dragIt.goal = dragIt.o.position.clone(); dragIt.gs = 1; }
      if (h?.sticker) h.sticker.up = true;
    }
    if (!P.moved) return; aim(e);
    if (h?.held) { if (!held || show.t < FREEZE) return; held.ry += (e.clientX - P.lx) * .012; held.rx = clamp(held.rx + (e.clientY - P.ly) * .008, -.5, .9); }
    else if (dragIt) hover();
    else if (h?.sticker) stickTo(h.sticker);
    else if (h?.joint) {
      const j = J[h.joint]; j.drag = true; const u = W * (view === 'closed' ? .62 : .8);
      j.t = clamp(h.joint === 'drawer' ? P.a0 + dy / H * 1.5 : P.a0 - dx / u * OPEN, 0, MAX[h.joint]); if (h.joint === 'drawer' && J.main.a < 1) j.t = 0;
    } else { orbit.ty = clamp(orbit.ty - (e.clientX - P.lx) * .0045, -.5, .5); orbit.tp = clamp(orbit.tp + (e.clientY - P.ly) * .003, -.12, .4); }
    P.lx = e.clientX; P.ly = e.clientY; wake();
  });
  const up = e => {
    if (!P || e.pointerId !== P.id) return; const p = P, h = p.hit; P = null; wake();
    if (dragIt) return drop();
    if (h?.sticker && p.moved) { h.sticker.up = false; hooks.stuck?.(h.sticker); return; }
    if (h?.joint && p.moved) {
      const j = J[h.joint]; j.drag = false; const on = j.a + j.v * .18 > MAX[h.joint] * (p.a0 > MAX[h.joint] * .5 ? .72 : .28);
      open(h.joint, on); view = h.joint === 'drawer' ? (on ? 'drawer' : 'main') : on ? (h.joint === 'main' ? 'main' : 'freezer') : isOpen('main') ? 'main' : isOpen('freezer') ? 'freezer' : 'closed'; changed(); return;
    }
    if (p.moved || e.type === 'pointercancel') return; hooks.sticker?.(h?.sticker || null);
    if (h?.held) { if (!held || held.bite || held.toss) return; if (show.t < FREEZE) return freeze(); aim(e); held.o.updateMatrixWorld(true); if (!ray.intersectObject(held.proxy).length) putBack(); return; }
    if (h?.item) return hold(h.item.id);
    if (h?.sticker) { h.sticker.wig = 1; return; }
    if (h?.joint === 'drawer') return go(isOpen('drawer') ? 'main' : 'drawer');
    if (h?.joint) { const on = !isOpen(h.joint); if (on) go(h.joint); else { open(h.joint, false); view = isOpen('main') ? 'main' : isOpen('freezer') ? 'freezer' : 'closed'; changed(); } return; }
    if (view === 'drawer' || view === 'door') go('main');
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  function stickTo(s) {
    const hs = ray.intersectObjects([N.door_main, N.door_freezer], true); if (!hs.length) return; const q = hs[0].point; const d = q.y > 2.215 ? 'freezer' : 'main'; if (J[d].a > .3) return;
    if (d !== s.door) { s.door = d; doorG[d].add(s.m); } const f = FACE[d], r = .5 * Math.max(s.w, s.h); s.x = clamp(q.x, -.72 + r, .72 - r); s.y = clamp(q.y, f.y0 + r * .9, f.y1 - r * .9);
  }
  function hover() {
    const hs = ray.intersectObjects(Object.values(zoneBox).filter(b => zoneOpen(b.userData.zone))).filter(q => fits(ZONES[q.object.userData.zone], dragIt)); let zk = hs[0]?.object.userData.zone;
    if (dragIt.over !== zk) { dragIt.over = zk; hooks.over?.(zk ? ZONES[zk].name : ''); }
    if (zk) {
      const z = ZONES[zk], par = parents[z.p], inv = par.matrixWorld.clone().invert(), lr = ray.ray.clone().applyMatrix4(inv); const fl = lr.intersectPlane(new THREE.Plane(V(0, 1, 0), -z.y), V()); const lp = par.worldToLocal(hs[0].point.clone());
      const wz = fl && fl.z > z.z[0] - .1 && fl.z < z.z[1] + .3 && lr.direction.y < -.05 ? fl.z : (z.z[0] + z.z[1]) / 2; const p = spot(zk, dragIt, lp.x, wz); dragIt.wx = p.x; dragIt.wz = p.z;
      dragIt.goal = par.localToWorld(V(p.x, z.y + .05, p.z)); dragIt.gs = z.s || 1;
      par.add(glow); glow.position.set((z.x[0] + z.x[1]) / 2, z.y + .008, (z.z[0] + z.z[1]) / 2); glow.scale.set(z.x[1] - z.x[0] + .12, 1, z.bin ? .24 : z.z[1] - z.z[0] + .1);
    } else { const q = ray.ray.intersectPlane(P.plane, V()); if (q) { q.y -= dragIt.ht / 2; q.addScaledVector(cam.getWorldDirection(V()), -.35); dragIt.goal = q; dragIt.gs = 1; } }
    glow.userData.on = !!zk;
  }
  function drop() {
    const it = dragIt; dragIt = null; glow.userData.on = false; hooks.over?.(''); it.away = false;
    if (it.over) {
      const from = { k: it.zone, x: it.x, z: it.z }, sw = []; settle(it, it.over, it.wx, it.wz);
      for (let n = 0; n < 4; n++) {        // 这层满了：把压到的那样换到它原来的地方，不让它们叠在一起
        const q = crowd(it)[0]; if (!q || from.k === it.zone) break;
        q.away = true; const f = [from.k, ...FOOD[q.key].zone, 's0', 's1', 's2'].find(k => k !== it.zone && fits(ZONES[k], q) && spot0(k, q, k === from.k ? from.x : undefined, k === from.k ? from.z : undefined).ov < .002);
        q.away = false; if (!f) break; settle(q, f, f === from.k ? from.x : undefined, f === from.k ? from.z : undefined); flyHome(q); sw.push(q.id); settle(it, it.over, it.wx, it.wz);
      }
      hooks.moved?.(it.id, ZONES[it.zone].name, sw);
    } it.over = null; flyHome(it);
  }
  function flyHome(it) { const h = home(it); h.parent.attach(it.o); it.mode = 'fly'; it.fly = { t: 0 }; it.v = V(); wake(); }

  /* ---------- 拿到手里：缩一下 → 转一圈变速放大 → 定格成贴纸 ---------- */
  const FREEZE = .72, SETTLE = .19, BLOOM = .30, LEAVE = .24; let show = null;       // show：海报这一场，t 是走到第几秒，end 是收回走了几秒
  function hold(id) {
    const it = items.get(id); if (!it || held === it) return; if (held) putBack(); if (show) curtain();
    const z = ZONES[it.zone]; if (z.door === 'freezer') { if (!isOpen('freezer')) go('freezer'); } else if (it.zone === 'drawer') { if (!isOpen('drawer')) go('drawer'); } else if (z.bin) { if (view !== 'door') go('door'); } else if (!isOpen('main')) go('main');
    const p = POSE[it.key] || [.16, -.25]; held = it; it.mode = 'held'; it.away = true; it.rx = p[0]; it.ry = p[1]; it.v = V(); it.bite = it.toss = 0; it.fit = null; front.attach(it.o); it.shade.visible = false;
    show = { it, t: 0, p: it.o.position.clone(), q: it.o.quaternion.clone(), s: it.o.scale.x, stale: true }; hooks.stage?.('start'); hooks.hold?.(id); if (calm.matches) freeze(); wake();
  }
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  function freeze() { if (!show || show.t >= FREEZE) return; show.t = FREEZE; hooks.stage?.('freeze'); wake(); }
  function leave() { const o = show.it?.o; if (o) { show.s = o.scale.y; show.q.copy(o.quaternion); show.p.copy(o.position).addScaledVector(V(0, 1, 0).applyQuaternion(show.q), show.it.ht * show.s / 2); } show.end = 0; show.stale = true; hooks.stage?.('close'); wake(); }
  function curtain() { const it = show.it; show = null; if (it) { scene.attach(it.o); flyHome(it); } hooks.stage?.('off'); }
  function putBack() { const it = held; if (!it) return; held = null; it.away = false; it.bite = it.toss = 0; leave(); hooks.hold?.(null); }
  /* 按真实轮廓量大小，每样东西拿起来都占满中间那块 */
  function fit(it) {
    const q = new THREE.Quaternion().setFromEuler(e1.set(it.rx, it.ry, 0)), b = new THREE.Box2(), v = V(), w = new THREE.Vector2(), c = V(0, it.ht / 2, 0); it.body.updateMatrix();
    for (const f of it.body.children) { f.updateMatrix(); const m = it.body.matrix.clone().multiply(f.matrix), p = f.children[0].geometry.attributes.position; for (let i = 0; i < p.count; i += 2) { v.fromBufferAttribute(p, i).applyMatrix4(m).sub(c).applyQuaternion(q); b.expandByPoint(w.set(v.x, v.y)); } }
    const s = b.getSize(w); return { w: s.x, h: s.y, x: (b.min.x + b.max.x) / 2, y: (b.min.y + b.max.y) / 2 };
  }
  function nibble(cb) { const it = held; if (!it) return cb(); it.bite = 1; it.cb = cb; wake(); }
  function toss(cb) { const it = held; if (!it) return cb(); it.toss = 1e-3; it.cb = cb; wake(); }

  /* ---------- 每帧 ---------- */
  let last = 0, until = 0, raf = 0; let gone = false; const wake = (ms = 1500) => { if (gone) return; until = Math.max(until, performance.now() + ms); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const q1 = new THREE.Quaternion(), e1 = new THREE.Euler();
  function place(dt) {
    const v = VIEWS[view], k = 1 - Math.exp(-dt * 5.2); camS.t.lerp(V(...v.t), k); for (const n of ['yaw', 'pitch', 'w', 'h']) camS[n] += (v[n] - camS[n]) * k;
    if (!P) { orbit.ty *= Math.exp(-dt * 1.2); orbit.tp *= Math.exp(-dt * 1.2); } orbit.y += (orbit.ty - orbit.y) * (1 - Math.exp(-dt * 9)); orbit.p += (orbit.tp - orbit.p) * (1 - Math.exp(-dt * 9));
    const t = Math.tan(FOV * Math.PI / 360), d = Math.max(camS.h / 2 / t, camS.w / 2 / (t * cam.aspect)), y = camS.yaw + orbit.y, p = camS.pitch + orbit.p;
    cam.position.set(camS.t.x + d * Math.sin(y) * Math.cos(p), camS.t.y + d * Math.sin(p), camS.t.z + d * Math.cos(y) * Math.cos(p)); cam.lookAt(camS.t); cam.updateMatrixWorld();
  }
  function step(dt) {
    let busy = false;
    for (const k in J) {
      const j = J[k], K = j.drag ? 190 : k === 'drawer' ? 60 : 34, C = j.drag ? 26 : k === 'drawer' ? 13 : 8.4;
      if (k === 'main' && j.t === 0 && J.drawer.a > .02) { J.drawer.t = 0; if (J.drawer.a > .10) continue; }
      if (k === 'drawer' && j.t > 0 && J.main.a < 1.5) continue;
      j.v += ((j.t - j.a) * K - j.v * C) * dt; j.a += j.v * dt; if (j.a < 0) { j.a = 0; j.v *= -.18; } if (Math.abs(j.v) + Math.abs(j.t - j.a) > .002) busy = true;
    }
    doorG.main.rotation.y = -J.main.a; doorG.freezer.rotation.y = -J.freezer.a; drawer.position.z = J.drawer.a; doorShade.material.opacity = clamp(J.main.a / 1.2, 0, 1) * .55;
    place(dt);
    for (const s of stickers) { const L = s.up ? .05 : 0, K = s.up ? 1.14 : 1; s.lift += (L - s.lift) * Math.min(1, dt * 14); s.k += (K - s.k) * Math.min(1, dt * 14); if (s.wig) { s.wig = Math.max(0, s.wig - dt * 1.6); s.r = s.r0 + Math.sin(s.wig * 22) * .16 * s.wig; busy = true; } if (s.up || s.wig !== undefined || s.lift > .001) wrap(s); }
    glow.material.opacity += ((glow.userData.on ? 1 : 0) - glow.material.opacity) * Math.min(1, dt * 12);
    for (const it of items.values()) {
      if (it.mode === 'drag') { const d = it.goal.clone().sub(it.o.position); it.o.position.addScaledVector(d, 1 - Math.exp(-dt * 16)); it.o.scale.lerp(V(it.gs, it.gs, it.gs), 1 - Math.exp(-dt * 12)); const par = it.over ? parents[ZONES[it.over].p] : null; par ? par.getWorldQuaternion(q1) : q1.identity(); if (par && ZONES[it.over].bin) q1.multiply(TURN); e1.set(0, 0, clamp(-d.x * 1.6, -.35, .35)); q1.multiply(new THREE.Quaternion().setFromEuler(e1)); it.o.quaternion.slerp(q1, 1 - Math.exp(-dt * 10)); busy = true; }
      else if (it.mode === 'fly') {
        const h = home(it), f = it.fly; f.t += dt; const d = h.p.clone().sub(it.o.position); it.v.addScaledVector(d, 120 * dt).multiplyScalar(Math.exp(-dt * 15)); it.o.position.addScaledVector(it.v, dt); const s = it.o.scale.x; it.sv = ((it.sv || 0) + (h.s - s) * 150 * dt) * Math.exp(-dt * 14); it.o.scale.setScalar(Math.max(.01, s + it.sv * dt)); it.o.quaternion.slerp(h.q, 1 - Math.exp(-dt * 9)); busy = true;
        if (f.t > .95) seat(it);
      }
    }
    if (show) busy = act(dt) || busy;
    return busy;
  }
  const ramp = (t, a, b) => clamp((t - a) / (b - a), 0, 1), soft = x => x * x * (3 - 2 * x), qs = new THREE.Quaternion(), UP = V(0, 1, 0);
  function act(dt) {
    const it = show.it, t0 = show.t; if (show.end !== undefined) show.end += dt; else show.t += dt; const t = show.t;
    if (show.end === undefined) { if (t0 < BLOOM && t >= BLOOM) hooks.stage?.('bloom'); if (t0 < FREEZE && t >= FREEZE) hooks.stage?.('freeze'); }
    if (show.end >= LEAVE) { curtain(); return true; } if (!it) return true;
    const F = it.fit ??= fit(it), D = 2.6, u = 2 * D * Math.tan(FOV * Math.PI / 360) / H, box = hooks.spot.getBoundingClientRect(), r = canvas.getBoundingClientRect(), S = Math.min(box.width * u / F.w, box.height * u / F.h);
    const R = V(1, 0, 0).applyQuaternion(cam.quaternion), upv = V(0, 1, 0).applyQuaternion(cam.quaternion), goal = cam.position.clone().addScaledVector(cam.getWorldDirection(V()), D).addScaledVector(R, (box.left + box.width / 2 - r.left - W / 2) * u - F.x * S).addScaledVector(upv, (H / 2 - (box.top + box.height / 2 - r.top)) * u - F.y * S);
    q1.copy(cam.quaternion).multiply(qs.setFromEuler(e1.set(it.rx, it.ry, 0)));
    const sit = (p, q, s, y = 1) => { it.o.quaternion.copy(q); it.o.scale.set(s / Math.sqrt(y), s * y, s / Math.sqrt(y)); it.o.position.copy(p).addScaledVector(V(0, 1, 0).applyQuaternion(q), -it.ht * s * y / 2); };
    if (show.end !== undefined) { const k = show.end / LEAVE; q1.copy(show.q).multiply(qs.setFromAxisAngle(UP, -2.4 * k * k)); sit(show.p, q1, show.s * (1 + .06 * Math.sin(Math.min(1, k * 2.5) * Math.PI) - .55 * k * k)); return true; }
    if (t < FREEZE + SETTLE) {
      // 转、放大、飞到中间走同一条曲线，不等它停：还带着速度时字和卡片就盖上来，剩下一点接着同样的速度一起落稳。摆放角度本来就要转一点，挑反方向补，合起来不超过一圈
      const run = t => 1 - Math.pow(1 - Math.pow(ramp(t, .07, .94), 1.5), 2.6), go = t < FREEZE ? run(t) : 1 - (1 - run(FREEZE)) * (1 - (t - FREEZE) / SETTLE) ** 2, puff = 1 + .09 * Math.sin(ramp(t, FREEZE - .30, FREEZE + SETTLE) * Math.PI) ** 2, dip = Math.sin(ramp(t, 0, .14) * Math.PI);
      show.spin ??= (qs.copy(show.q).invert().multiply(q1), Math.sin(2 * Math.atan2(qs.y, qs.w)) > 0 ? -1 : 1) * Math.PI * 2;
      const from = show.p.clone().addScaledVector(V(0, 1, 0).applyQuaternion(show.q), it.ht * show.s / 2), s = (show.s * (1 - go) * (1 - .16 * dip) + S * go) * puff;
      from.lerp(goal, go).addScaledVector(upv, .10 * Math.sin(go * Math.PI)); qs.copy(show.q).slerp(q1, go); qs.multiply(new THREE.Quaternion().setFromAxisAngle(UP, show.spin * go)); sit(from, qs, s, 1 - .14 * dip + .10 * Math.sin(ramp(t, .12, .40) * Math.PI)); return true;
    }
    let sc = S, busy = t < FREEZE + SETTLE + .1;
    if (it.bite) { busy = true; it.bite = Math.max(0, it.bite - dt * 1.7); sc = S * (1 - .30 * Math.abs(Math.sin((1 - it.bite) * Math.PI * 2)) - .25 * (1 - it.bite)); if (!it.bite) { const c = it.cb; it.cb = null; c?.(); if (held === it) it.o.visible = false; return true; } }
    if (it.toss) { busy = true; it.toss += dt * 1.9; const k = it.toss; goal.addScaledVector(upv, .5 * Math.sin(Math.min(1, k) * Math.PI) - 1.1 * k * k); sc = S * Math.max(.05, 1 - k * .8); it.ry += dt * 9; if (k > 1) { const c = it.cb; it.toss = 0; it.cb = null; c?.(); if (held === it) it.o.visible = false; return true; } }
    show.q.slerp(q1, t0 < FREEZE + SETTLE + .02 ? 1 : 1 - Math.exp(-dt * 22)); if (show.q.angleTo(q1) > .002) busy = true; sit(goal, show.q, sc); return busy;
  }
  /* 海报要夹在冰箱和食物中间：冰箱画面印到后面那张画布上，这张只画手里的 */
  const mask = new THREE.WebGLRenderTarget(4, 4, { samples: 4 }), flat = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide }), cutU = { map: { value: mask.texture }, px: { value: new THREE.Vector2() }, r: { value: 5 } }, cutS = new THREE.Scene(), cutC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  cutS.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: FS_CUT, uniforms: cutU, transparent: true, depthTest: false, depthWrite: false })));
  const seen = new Float32Array(20), shotG = hooks.shot?.getContext('2d');
  function moved() { const v = [...cam.matrixWorld.elements, J.main.a, J.freezer.a, J.drawer.a, camS.w]; let m = false; for (let i = 0; i < 20; i++) { if (Math.abs(v[i] - seen[i]) > 2e-4) m = true; } if (m) seen.set(v); return m; }
  function draw() {
    const pr = renderer.getPixelRatio(), cw = canvas.width, ch = canvas.height; line.res.value.set(W * pr, H * pr); line.px.value = 1.25 * pr * clamp(W / 390, .9, 1.4); renderer.clear();
    if (!show) { renderer.render(scene, cam); return; }
    const hidden = show.end === undefined && show.t > FREEZE + SETTLE; if (!hidden && (moved() || show.stale)) { show.stale = false; renderer.render(scene, cam); if (hooks.shot.width !== cw || hooks.shot.height !== ch) { hooks.shot.width = cw; hooks.shot.height = ch; } shotG.clearRect(0, 0, cw, ch); shotG.drawImage(canvas, 0, 0); renderer.clear(); }
    if (!show.it) return; line.px.value *= 1.45; const mw = cw >> 1, mh = ch >> 1; if (mask.width !== mw || mask.height !== mh) mask.setSize(mw, mh);
    front.overrideMaterial = flat; renderer.setRenderTarget(mask); renderer.clear(); renderer.render(front, cam); renderer.setRenderTarget(null); front.overrideMaterial = null;
    cutU.px.value.set(1 / W, 1 / H); cutU.r.value = W / 390 * (show.end !== undefined ? 7 : 2.5 * ramp(show.t, .1, .3) + 4.5 * ramp(show.t, FREEZE, FREEZE + .08)); renderer.render(cutS, cutC); renderer.clearDepth(); renderer.render(front, cam);
  }
  function frame(now) { raf = 0; if (gone) return; let dt = Math.min(.05, (now - last) / 1000); last = now; let b = false; const n = Math.max(1, Math.ceil(dt / .012)); for (let i = 0; i < n; i++) b = step(dt / n) || b; draw(); if (b || P || now < until) raf = requestAnimationFrame(frame); }
  function resize() { const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return; W = r.width; H = r.height; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); if (show) show.stale = true; wake(); }
  const sized = new ResizeObserver(() => { const r = canvas.getBoundingClientRect(); if (Math.abs(r.width - W) > .5 || Math.abs(r.height - H) > .5) resize(); }); sized.observe(canvas); resize(); canvas.addEventListener('webglcontextrestored', () => { if (show) show.stale = true; wake(); });
  return {
    destroy() { gone = true; cancelAnimationFrame(raf); sized.disconnect(); renderer.dispose(); renderer.forceContextLoss(); },
    drawThumbs, setItems, rezone, go, open, hold, putBack, nibble, toss, addSticker, removeSticker, restick, stickers: () => stickers, wake,
    zoneOf: id => items.get(id)?.zone, canvasInfo: () => renderer.info.render,
    paint(c, t) { shared.tint.value.set(c); shared.trim.value.set(t); wake(); },
    retex(s) { s.t.needsUpdate = true; wake(); },
    skip(ms) { for (let i = 0; i < ms / 12; i++) step(.012); draw(); },
    screen(id) { const it = items.get(id), p = it.o.localToWorld(V(0, it.ht / 2, 0)).project(cam), r = canvas.getBoundingClientRect(); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; },
    at(x, y, z) { const p = V(x, y, z).project(cam), r = canvas.getBoundingClientRect(); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; },
    state: () => ({ view, J: { main: J.main.a, freezer: J.freezer.a, drawer: J.drawer.a }, held: held?.id, show: show && [show.t, show.end], items: [...items.values()].map(i => [i.id, i.zone, +i.x.toFixed(2), +i.z.toFixed(2), i.mode]) }),
  };
}
