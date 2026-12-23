// 島嶼/海蝕柱：封閉輪廓 + 崖壁掃描參數化，3D 雜訊做岩層與垂直裂隙；材質為三向投影 CC0 岩石 + 草頂 + 苔 + 濕線
import * as THREE from 'three';
import { pbr, GLSL_NOISE, noise3, fbm, ridge, smooth, clamp, lerp, rng } from './util.js';
import { patch } from './track.js';
export class TrackGrid { constructor(path, c = 24) { this.p = path; this.c = c; this.m = new Map(); for (let i = 0; i < path.n; i += 2) { const k = Math.floor(path.P[i * 3] / c) * 10007 + Math.floor(path.P[i * 3 + 2] / c); (this.m.get(k) || this.m.set(k, []).get(k)).push(i); } }
  // 水平距離內的所有取樣：回傳最近距離與該處高度（可能有上下兩層，取最低者）
  q(x, z, R = 40) { const c = this.c, P = this.p.P; let best = 1e9, y = 0, s = 0, ylow = 1e9; const n = Math.ceil(R / c), X = Math.floor(x / c), Z = Math.floor(z / c); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const a = this.m.get((X + i) * 10007 + Z + j); if (a) for (const k of a) { const dx = P[k * 3] - x, dz = P[k * 3 + 2] - z, d = dx * dx + dz * dz; if (d < best) { best = d; y = P[k * 3 + 1]; s = k; } if (d < 260 && P[k * 3 + 1] < ylow) ylow = P[k * 3 + 1]; } } let yb = y; if (best < 1e8) { const R3 = this.p.R, k = s * 3, l = Math.hypot(R3[k], R3[k + 2]) || 1, sd = ((x - P[k]) * R3[k] + (z - P[k + 2]) * R3[k + 2]) / l; yb = y + R3[k + 1] / l * Math.max(-11, Math.min(11, sd)); } return { d: Math.sqrt(best), y, yb, s, ylow: ylow < 1e8 ? ylow : y }; } }
export function islandMat() {
  const cl = pbr('cliff'), st = pbr('strata'), gr = pbr('grass'), gd = pbr('ground'), mo = pbr('mossrock');
  return patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true }), sh => {
    Object.assign(sh.uniforms, { aC: { value: cl.c }, aN: { value: cl.n }, bC: { value: st.c }, bN: { value: st.n }, gC: { value: gr.c }, gN_: { value: gr.n }, dC: { value: gd.c }, mC: { value: mo.c } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP,vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP=(modelMatrix*vec4(position,1.)).xyz; vWN=normalize(mat3(modelMatrix)*objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP,vWN; uniform sampler2D aC,aN,bC,bN,gC,gN_,dC,mC; float gR; vec3 gWN; ${GLSL_NOISE}
      vec3 tp(sampler2D t,vec3 p,vec3 w){ return texture2D(t,p.zy).rgb*w.x+texture2D(t,p.xz).rgb*w.y+texture2D(t,p.xy).rgb*w.z; }
      vec3 tn(sampler2D t,vec3 p,vec3 w,vec3 N,float k){ vec3 x=texture2D(t,p.zy).xyz*2.-1.,y=texture2D(t,p.xz).xyz*2.-1.,z=texture2D(t,p.xy).xyz*2.-1.; x.xy*=k;y.xy*=k;z.xy*=k; return normalize(vec3(0.,x.y,x.x)*w.x+vec3(y.x,0.,y.y)*w.y+vec3(z.x,z.y,0.)*w.z+N); }`)
      .replace('#include <map_fragment>', `{ vec3 N=normalize(vWN); vec3 w=pow(abs(N),vec3(5.)); w/=w.x+w.y+w.z; vec3 p=vWP; float L=length(p-cameraPosition); 
        vec3 warp=vec3(vn3(p*.05),vn3(p*.05+9.),vn3(p*.05+4.))*2.; float far=smoothstep(90.,420.,L);
        vec3 r1=tp(aC,(p+warp)/11.,w),r2=tp(aC,p.zxy/37.+.3,w.zxy); vec3 rk=mix(r1,r1*r2*3.2,.55); rk=mix(rk,r2*1.05,far*.55); vec3 sk=tp(bC,p/14.,w)*mix(vec3(1.),tp(bC,p/47.,w)*2.6,.5); 
        float lay=smoothstep(.44,.60,fb2(vec2(p.y*.10+fb2(p.xz*.02)*2.,3.))+.15*(vn3(p*.03)-.5)); vec3 c=mix(rk*vec3(1.98,1.84,1.66),sk*vec3(1.42,1.30,1.12),lay*.8); 
        float macro=fb3(p*.018); c*=.72+.62*macro; float crack=vColor.r; c*=mix(.40,1.22,crack); c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.10,1.0,.86),.30); 
        float stain=smoothstep(.55,.85,vn2(vec2(p.x*.45+p.z*.45,p.y*.035)))*(1.-w.y); c*=1.-stain*.32;
        vec3 n=normalize(mix(tn(aN,(p+warp)/11.,w,N,1.3),tn(bN,p/14.,w,N,1.2),lay*.75));
        float gm=smoothstep(.62,.80,N.y+(fb3(p*.16)-.47)*.75+(crack-.6)*.1)*smoothstep(2.5,7.,p.y+fb2(p.xz*.1)*4.);
        float mg=smoothstep(.53,.72,fb3(p*vec3(.10,.05,.10)+7.)+N.y*.48+(1.-crack)*.12-.05)*smoothstep(3.,12.,p.y); c=mix(c,mix(tp(mC,p/7.,w)*vec3(.70,.92,.42),vec3(.13,.235,.035),.45)*(.6+.8*fb3(p*.7)),mg*.78);
        vec3 g1=texture2D(gC,p.xz/3.7).rgb,g2=texture2D(gC,p.xz/29.+.4).rgb,gd=texture2D(dC,p.xz/5.).rgb; vec3 g=mix(g1,g1*g2*3.4,.6)*vec3(1.12,1.10,.55); g=mix(g,vec3(.105,.205,.030),.25+.35*macro); g=mix(g,gd*vec3(.95,1.,.6),smoothstep(.55,.72,fb2(p.xz*.045+3.))*.55); g*=.75+.6*fb2(p.xz*.09); g*=mix(.55,1.05,vColor.g);
        c=mix(c,g,gm); gWN=normalize(mix(n,normalize(N+vec3(texture2D(gN_,p.xz/3.7).xy-.5,0.).xzy*.8),gm)); gR=mix(.86,.93,gm);
        float wet=1.-smoothstep(.5,3.2,p.y+vn2(p.xz*.4)*1.6); c*=mix(1.,.38,wet); gR=mix(gR,.28,wet); float alg=smoothstep(4.6,2.,p.y+vn2(p.xz*.7)*2.)*(1.-wet)*.5; c=mix(c,vec3(.10,.13,.045),alg);
        diffuseColor.rgb*=c; }`).replace('#include <color_fragment>', '').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gWN,0.)).xyz);').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
 reflectedLight.indirectDiffuse*=1.42; reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.10,.27,.27)*(.55-.45*vWN.y)*exp(-max(vWP.y,0.)/22.); // 海面反光補亮崖腳`);
  }, 'island');
}
// o: {x,z,rx,rz,rot,h,seed,det,flat,hill}
export function makeIsland(o, grid, mat) {
  const nT = o.det[0], nC = o.det[1], nTop = Math.max(8, Math.round(nC * .34)), sd = o.seed * 17.3, avg = (o.rx + o.rz) / 2, cs = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0); const near = o.near !== false;
  const rim = a => { const c = Math.cos(a), s = Math.sin(a), e = 1 / Math.hypot(c / o.rx, s / o.rz); return e * (1 + .20 * fbm(c * 1.3 + sd, s * 1.3, 1.7, 3) * 2 + .06 * noise3(c * 7 + sd, s * 7, 4) + .025 * noise3(c * 19, s * 19 + sd, 2)); };
  const rows = nTop + nC + 1, pos = new Float32Array(rows * (nT + 1) * 3), col = new Float32Array(rows * (nT + 1) * 3); let k = 0; const xy = (a, r) => { const X = Math.cos(a) * r, Z = Math.sin(a) * r; return [o.x + X * cs - Z * sn, o.z + X * sn + Z * cs]; };
  const topY = (x, z, q) => { let y = o.h * (1 + (o.dome ?? .16) * (1 - q * q)) + fbm(x * .012 + sd, z * .012, 3, 4) * o.h * (o.hill ?? .42) + fbm(x * .07, z * .07 + sd, 1, 3) * 2.2; if (near && !o.flat) y += fbm(x * .034 + sd, z * .034, 8, 3) * o.h * .46 * (.45 + .55 * q); y -= Math.pow(q, 14) * Math.min(2.2, o.h * .06);
    if (near) { const t = grid.q(x, z, 44); if (t.d < 44) { const cl = t.ylow - 1.25; if (o.flat) { const w = 1 - smooth(8.5, 30, t.d); y = lerp(y, t.yb - .55 + (t.d < 8.7 ? -.6 : 0) + noise3(x * .15, z * .15, 2) * .25 * smooth(8, 14, t.d), w); } if (y > cl - 1.5) { const lim = cl - .3 + Math.max(0, t.d - 10.5) * (o.flat ? 1.2 : 2.6); y = Math.min(y, (o.flat ? t.yb - .55 : t.y - 4) - (o.flat && t.d < 8.7 ? .6 : 0) + Math.max(0, t.d - 10) * (o.flat ? .55 : 2.2)); } } } return y; };
  const contour = []; const h = o.h, bot = -14;
  for (let j = 0; j < rows; j++) for (let i = 0; i <= nT; i++) {
    const a = (i % nT) / nT * Math.PI * 2, R = rim(a); let x, y, z, ao = 1, gs = 1;
    if (j <= nTop) { const q = Math.sqrt(j / nTop) * .55 + (j / nTop) * .45; [x, z] = xy(a, R * q); y = topY(x, z, q); ao = .8; const c = noise3(x * .05, z * .05, sd); gs = .75 + c * .5; }
    else { const v = (j - nTop) / nC; const [x0, z0] = xy(a, R); const yT = topY(x0, z0, 1); y = lerp(yT, bot, Math.pow(v, .94)); const hh = clamp(y / Math.max(yT, 1), 0, 1); const c = Math.cos(a), s = Math.sin(a), X = c * R / 26, Z = s * R / 26, Y = y / 40;
      const col1 = ridge(X * 1.5 + sd, Y * .35, Z * 1.5, 3) - .45, bl = ridge(X * 3.6, Y * 2.2 + sd, Z * 3.6, 3) - .45, fine = noise3(X * 11, Y * 11, Z * 11 + sd); const lt = y / 11.5 + noise3(X * .8, sd, Z * .8) * 1.9 + noise3(sd, y * .045, 1) * 1.6, led = lt - Math.floor(lt), ledge = (smooth(0, .16, led) - .5) * smooth(-.25, .35, noise3(X * 1.3, y * .05, Z * 1.3 + sd)); const butt = noise3(X * .62 + sd, Y * .5, Z * .62), crk = Math.pow(1 - Math.abs(noise3(X * 2.3 + sd, Y * .22, Z * 2.3)), 9);
      const under = -Math.exp(-Math.pow((y - 1.2) / 2.6, 2)) * 2.2; let rr = R + (1 - hh) * avg * (o.slope ?? .10) + (butt * 10.5 + Math.max(0, noise3(X * .95 + sd, 3, Z * .95) + .12) * 13 * smooth(.62, .30, hh) + col1 * 6.6 + bl * 2.7 + fine * .75 + ledge * 1.7 - crk * 3.4) * Math.min(1.35, avg / 34) * smooth(0, .07, v) + under * Math.min(1, avg / 30);
      [x, z] = xy(a, rr); ao = clamp(.72 + col1 * .75 + bl * .5 + ledge * .22 + fine * .2 + butt * .2 - crk * .55, .10, 1); gs = .8;
      if (near) { const t = grid.q(x, z, 26); if (t.d < 15 && y > t.ylow - 5 && y < t.y + 16 && !o.flat) { const push = 15 - t.d; const nx = o.x - x, nz = o.z - z, l = Math.hypot(nx, nz); x += nx / l * push; z += nz / l * push; } else if (o.flat && t.d < 13 && y > t.ylow - 1.5) y = t.ylow - 1.5; }
    }
    pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; col[k] = ao; col[k + 1] = gs; col[k + 2] = 1; k += 3;
  }
  const idx = new Uint32Array((rows - 1) * nT * 6); k = 0; for (let j = 0; j < rows - 1; j++) for (let i = 0; i < nT; i++) { const a = j * (nT + 1) + i, b = a + 1, c = a + nT + 1, d = c + 1; idx[k++] = a; idx[k++] = b; idx[k++] = c; idx[k++] = b; idx[k++] = d; idx[k++] = c; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j < rows; j++) { const a = j * (nT + 1), b = a + nT; const v = [0, 1, 2].map(q => n.array[a * 3 + q] + n.array[b * 3 + q]), l = Math.hypot(...v) || 1; for (let q = 0; q < 3; q++) n.array[a * 3 + q] = n.array[b * 3 + q] = v[q] / l; }
  if (n.getY(nT * 2 + 3) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; }
  for (let i = 0; i < nT; i += Math.max(1, Math.round(nT / 96))) { for (let j = rows - 1; j > nTop; j--) { const a = (j * (nT + 1) + i) * 3; if (pos[a + 1] > 0) { const x = pos[a], z = pos[a + 2], l = Math.hypot(x - o.x, z - o.z) || 1; contour.push([x, z, (x - o.x) / l, (z - o.z) / l]); break; } } }
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; g.computeBoundingSphere();
  const at = (u, v) => { // 頂面隨機取點 u:角 v:半徑^2
    const i = Math.floor(u * nT) % nT, q = Math.sqrt(v) * .97; let j = 0; while (j < nTop - 1 && Math.sqrt((j + 1) / nTop) * .55 + ((j + 1) / nTop) * .45 < q) j++; const t = (j * (nT + 1) + i) * 3; const fx = (u * nT) % 1, a2 = t + 3, b2 = t + (nT + 1) * 3; const fy = .5; return { x: lerp(lerp(pos[t], pos[a2], fx), pos[b2], fy), y: lerp(lerp(pos[t + 1], pos[a2 + 1], fx), pos[b2 + 1], fy), z: lerp(lerp(pos[t + 2], pos[a2 + 2], fx), pos[b2 + 2], fy), ny: n.array[t + 1] }; };
  const rimPt = (a) => { const i = Math.round(((a / (Math.PI * 2)) % 1 + 1) % 1 * nT) % nT; const col = []; for (let j = nTop; j < rows; j++) { const t = (j * (nT + 1) + i) * 3; col.push([pos[t], pos[t + 1], pos[t + 2], n.array[t], n.array[t + 1], n.array[t + 2]]); } return col; };
  return { mesh: m, contour, at, rimPt, o, topY };
}
