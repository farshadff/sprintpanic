import * as T from './deps/three/build/three.module.js';
import { RoundedBoxGeometry } from './deps/three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from './deps/three/examples/jsm/utils/BufferGeometryUtils.js';

export const crewSpecs = [
  { role: 'Frontend', label: 'Frontend · Ally', signature: 'massage', bench: 'front', x: 4.54, z: 2.21, shirt: 0x7f86e0, skin: 0xe0a074, hair: 0x292231, style: 'waves', glasses: true },
  { role: 'Backend', label: 'Backend · Trader', signature: 'trader', bench: 'west', x: -2.72, z: -1.65, shirt: 0xf0705a, skin: 0xca845c, hair: 0x302322, style: 'bald' },
  { role: 'Design', signature: 'cat', bench: 'east', x: 2.40, z: -1.65, shirt: 0xffbe2b, skin: 0xe5a780, hair: 0x41253a, style: 'bun' },
  { role: 'QA', signature: 'stamp', bench: 'east', x: 5.02, z: -1.65, shirt: 0x5574b8, skin: 0xbc7958, hair: 0x2f242b, style: 'bun' },
  { role: 'CPO', signature: 'banana-bonk', bench: 'cpo', x: -.42, z: -3.93, shirt: 0x3f9a5f, skin: 0xd59b6c, hair: 0x49382d, style: 'bald', glasses: true, immune: true },
  { role: 'Backend', label: 'Backend · Soheil', bench: 'rear', signature: 'imp', x: 2.07, z: -4.29, shirt: 0x2b57c9, skin: 0xdb9e72, hair: 0x442d32, style: 'waves', pointing: true },
  { role: 'Frontend', label: 'Frontend · Ava', bench: 'front', signature: 'yell', x: 6.71, z: 2.21, shirt: 0xf0609a, skin: 0xca8b70, hair: 0x392738, style: 'bob', glasses: true },
  { role: 'Frontend', label: 'Frontend Jr. · Guest', signature: 'cookies', bench: 'junior', x: -5.72, z: 1.64, shirt: 0xa88bf0, skin: 0xe5b28d, hair: 0x593740, style: 'pigtails', guest: true, immune: true },
  { role: 'Design', bench: 'west', x: -5.04, z: -1.65, shirt: 0xff8aa0, skin: 0xc48666, hair: 0x392c41, style: 'bob', glasses: true },
  { role: 'PM', signature: 'plane', bench: 'product', x: -3.75, z: -3.93, shirt: 0x7dcdb2, skin: 0xe8b08c, hair: 0x4a2c26, style: 'long' },
].map((spec, i) => {
  const name = ['Mahdi', 'Ali', 'Neli', 'Mahsa', 'Naser', 'Soheil', 'Mahshid', 'Naghme', 'Mohadese', 'Aidin'][i];
  return { ...spec, name, label: `${name} · ${spec.guest ? 'Frontend Jr.' : spec.role}` };
});

// How high above the floor a bench turns.
export const benchPivot = .6;
const benchDepth = { west: -.43, east: -.43, cpo: -2.97, rear: -3.30, front: 3.30, junior: 2.83, product: -2.97 };

// BackHome tokens. Everything architectural in the room is built from these.
export const brand = {
  navy: 0x142339, navyDark: 0x0e1a2b, navyMid: 0x1f3247, turquoise: 0x0fb2c0, turquoiseDeep: 0x0a8b97,
  cream: 0xfffdf7, pale: 0xe7f7f6, coral: 0xff5a54, saffron: 0xffbe2b, green: 0x1e6f5c, cobalt: 0x2b43c9, rose: 0xff8aa0, border: 0xe7e3d6,
};
export const roleColors = { Backend: brand.cobalt, Frontend: brand.turquoise, QA: brand.saffron, Design: brand.rose, CPO: brand.green, PM: brand.coral };

const palette = {
  ink: 0x1f3247, charcoal: 0x24384f, black: 0x142339, steel: 0x8a9bb0,
  wall: 0xfbf1dd, paint: 0xfffdf7, desk: 0xf3cf9b, legs: 0xfffdf7,
  glass: 0x8fe0e4, purple: 0x0fb2c0, mint: 0x7dcdb2,
};
const coarse = matchMedia('(pointer: coarse)').matches;

const mats = new Map();
const shapes = new Map();
const sphere = coarse ? new T.SphereGeometry(1, 16, 12) : new T.SphereGeometry(1, 20, 14);
const smallSphere = new T.SphereGeometry(1, 12, 8);
const circle = new T.CylinderGeometry(1, 1, 1, 24);
let seed = 451;

function random() {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
}

// Soft edge light. The camera is orthographic, so the view-space normal is all the fresnel needs.
function addRim(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    float rim = pow(1. - clamp(normal.z, 0., 1.), 2.6) * smoothstep(-.5, .7, normal.y);
    totalEmissiveRadiance += (diffuseColor.rgb * .55 + vec3(.10, .15, .17)) * rim;`);
}

const toyMaterial = new T.MeshStandardMaterial({ vertexColors: true, roughness: .56 });
toyMaterial.onBeforeCompile = addRim;
const roomMaterial = new T.MeshLambertMaterial({ vertexColors: true, color: new T.Color(1.42, 1.40, 1.36) });
const plainMaterials = new Set();

export function material(color) {
  if (!mats.has(color)) {
    const paint = new T.MeshStandardMaterial({ color, roughness: .56 });
    paint.onBeforeCompile = addRim;
    plainMaterials.add(paint);
    mats.set(color, paint);
  }
  return mats.get(color);
}

export function shade(color, amount) {
  return new T.Color(color).lerp(new T.Color(amount < 0 ? 0x142339 : 0xffffff), Math.abs(amount)).getHex();
}

// Merges every plain-coloured mesh under a group into one vertex-coloured mesh. Parts in `keep` stay movable.
export function fuse(root, keep = [], paint = toyMaterial) {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const movable = new Set(keep);
  const solids = [];
  const gather = parent => {
    for (const child of parent.children) {
      if (movable.has(child)) continue;
      if (child.isMesh && plainMaterials.has(child.material)) solids.push(child);
      gather(child);
    }
  };
  gather(root);
  if (!solids.length) return root;
  const pieces = solids.map(object => {
    const piece = object.geometry.clone();
    if (!piece.index) piece.setIndex(Array.from({ length: piece.attributes.position.count }, (_, i) => i));
    piece.clearGroups();
    for (const name of Object.keys(piece.attributes)) if (name !== 'position' && name !== 'normal') piece.deleteAttribute(name);
    piece.applyMatrix4(object.matrixWorld.clone().premultiply(inverse));
    const { r, g, b } = object.material.color;
    const colors = new Float32Array(piece.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) { colors[i] = r; colors[i + 1] = g; colors[i + 2] = b; }
    piece.setAttribute('color', new T.BufferAttribute(colors, 3));
    return piece;
  });
  const merged = new T.Mesh(mergeGeometries(pieces), paint);
  pieces.forEach(piece => piece.dispose());
  merged.castShadow = merged.receiveShadow = true;
  for (const object of solids) object.removeFromParent();
  root.add(merged);
  return root;
}

function mesh(parent, geometry, color, x, y, z) {
  const object = new T.Mesh(geometry, typeof color === 'number' ? material(color) : color);
  object.position.set(x, y, z);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function roundedBox(w, h, d, bevel) {
  const thin = Math.min(w, h, d);
  // Corner detail follows size: tiny parts never show it, and huge slabs need little.
  const detail = thin < .13 || Math.max(w, h, d) > 3 ? 1 : 2;
  const geometry = new RoundedBoxGeometry(w, h, d, detail, Math.min(bevel, w / 2, h / 2, d / 2));
  geometry.deleteAttribute('uv');
  return mergeVertices(geometry);
}

export function box(parent, color, w, h, d, x, y, z, bevel = 0) {
  const key = [w, h, d, bevel].join('/');
  if (!shapes.has(key)) {
    shapes.set(key, bevel ? roundedBox(w, h, d, bevel) : new T.BoxGeometry(w, h, d));
  }
  return mesh(parent, shapes.get(key), color, x, y, z);
}

export function ball(parent, color, w, h, d, x, y, z) {
  const object = mesh(parent, Math.max(w, h, d) < .11 ? smallSphere : sphere, color, x, y, z);
  object.scale.set(w, h, d);
  return object;
}

export function cylinder(parent, color, r, h, x, y, z) {
  const object = mesh(parent, circle, color, x, y, z);
  object.scale.set(r, h, r);
  return object;
}

export function group(parent, x = 0, y = 0, z = 0) {
  const object = new T.Group();
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function painted(w, h, draw, luminous = false) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return luminous ? new T.MeshBasicMaterial({ map }) : new T.MeshLambertMaterial({ map, color: new T.Color(1.42, 1.40, 1.36) });
}

function panel(parent, mat, w, h, x, y, z) {
  const surface = mesh(parent, new T.PlaneGeometry(w, h), mat, x, y, z);
  surface.castShadow = false;
  return surface;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}

// World metres to floor-texture pixels, so rugs and lanes can be placed from the desk layout.
function floorMaterial() {
  const W = 16.55, D = 11.45;
  return painted(coarse ? 1024 : 2048, coarse ? 708 : 1417, (ctx, w, h) => {
    const s = w / W;
    const px = x => (x + W / 2) * s, pz = z => (z + D / 2) * s;
    ctx.fillStyle = '#eec994'; ctx.fillRect(0, 0, w, h);
    const plank = .46 * s;
    for (let row = 0; row * plank < h; row++) {
      let x = -random() * 2 * s;
      while (x < w) {
        const length = (1.5 + random() * 1.5) * s;
        ctx.fillStyle = ['#f2cf9d', '#efc992', '#f5d5a6', '#ecc38a', '#f1cc98'][Math.floor(random() * 5)];
        ctx.fillRect(x, row * plank, length - 2, plank - 2);
        ctx.fillStyle = '#fff3d855'; ctx.fillRect(x, row * plank, length - 2, 2);
        ctx.strokeStyle = '#c9935430'; ctx.lineWidth = 1.2;
        for (let grain = 0; grain < 3; grain++) {
          const y = (row + .2 + grain * .27) * plank;
          ctx.beginPath(); ctx.moveTo(x + 8, y);
          ctx.bezierCurveTo(x + length * .3, y + random() * 7 - 3, x + length * .7, y + random() * 7 - 3, x + length - 10, y); ctx.stroke();
        }
        x += length;
      }
    }
    // Soft contact shade where the floor meets the two walls.
    for (const [x2, y2, rw, rh] of [[0, .8 * s, w, .8 * s], [.8 * s, 0, .8 * s, h]]) {
      const edge = ctx.createLinearGradient(0, 0, x2 === 0 ? 0 : x2, y2 === 0 ? 0 : y2);
      edge.addColorStop(0, '#5a3d2a52'); edge.addColorStop(1, '#5a3d2a00');
      ctx.fillStyle = edge; ctx.fillRect(0, 0, rw, rh);
    }
    // The walking lane: one open loop past every desk.
    const lane = (x1, z1, x2, z2) => roundRect(ctx, px(x1), pz(z1), (x2 - x1) * s, (z2 - z1) * s, .42 * s);
    ctx.fillStyle = '#0fb2c0';
    lane(-1.16, -2.16, .98, 5.3); lane(-7.5, .52, 7.55, 1.32); lane(-7.5, 4.06, 7.55, 5.12);
    ctx.fillStyle = '#c9efee';
    lane(-1.08, -2.08, .90, 5.22); lane(-7.42, .60, 7.47, 1.24); lane(-7.42, 4.14, 7.47, 5.04);
    ctx.fillStyle = '#ffffffb0';
    for (let z = -1.75; z < 5; z += .72) roundRect(ctx, px(-.13), pz(z), .08 * s, .36 * s, .04 * s);
    for (const z of [.90, 4.56]) for (let x = -7.1; x < 7.2; x += .72) if (Math.abs(x) > 1.1) roundRect(ctx, px(x), pz(z), .36 * s, .07 * s, .04 * s);
    // One rug per bench keeps the desks readable as islands.
    const rug = (x, z, rw, rd, edge, fill) => {
      ctx.fillStyle = '#5a3d2a30'; roundRect(ctx, px(x - rw / 2) + 4, pz(z - rd / 2) + 7, rw * s, rd * s, .34 * s);
      ctx.fillStyle = edge; roundRect(ctx, px(x - rw / 2), pz(z - rd / 2), rw * s, rd * s, .34 * s);
      ctx.fillStyle = fill; roundRect(ctx, px(x - rw / 2 + .1), pz(z - rd / 2 + .1), (rw - .2) * s, (rd - .2) * s, .26 * s);
      ctx.strokeStyle = edge; ctx.lineWidth = .035 * s; ctx.setLineDash([.16 * s, .12 * s]);
      ctx.beginPath(); ctx.roundRect(px(x - rw / 2 + .2), pz(z - rd / 2 + .2), (rw - .4) * s, (rd - .4) * s, .2 * s); ctx.stroke(); ctx.setLineDash([]);
    };
    rug(-3.9, -1.02, 5.1, 2.75, '#1f3247', '#355070');
    rug(3.71, -1.02, 5.2, 2.75, '#1f3247', '#355070');
    rug(5.625, 2.72, 4.75, 2.5, '#0a8b97', '#57c9cf');
    rug(-5.72, 2.2, 3.7, 2.5, '#e09a00', '#ffd675');
  });
}

function windowTexture(mountain) {
  return painted(768, 384, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#5fcbe0'); sky.addColorStop(.62, '#c9f1ee'); sky.addColorStop(1, '#fff3d0');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffffd9';
    for (const [x, y, r] of [[130, 130, 26], [162, 116, 34], [200, 131, 25], [560, 158, 20], [586, 145, 28], [616, 159, 20]]) {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    if (mountain) {
      ctx.fillStyle = '#8fbfd0'; ctx.beginPath(); ctx.moveTo(60, h); ctx.lineTo(384, 96); ctx.lineTo(720, h); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(384, 96); ctx.lineTo(470, 171); ctx.lineTo(430, 164); ctx.lineTo(402, 196);
      ctx.lineTo(375, 166); ctx.lineTo(338, 192); ctx.lineTo(296, 176); ctx.fill();
      ctx.fillStyle = '#6fb39a'; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, 292); ctx.quadraticCurveTo(210, 238, 430, 308);
      ctx.quadraticCurveTo(610, 262, w, 300); ctx.lineTo(w, h); ctx.fill();
    }
    for (let i = 0; i < 24; i++) {
      const height = 34 + random() * (mountain ? 58 : 150);
      const x = i * 33 + random() * 8;
      ctx.fillStyle = ['#7fc3cf', '#a4d8dc', '#f5c99b', '#5fa9ba'][i % 4]; ctx.fillRect(x, h - height, 27, height);
      ctx.fillStyle = '#fff6d8c0';
      for (let y = h - height + 8; y < h - 6; y += 14) for (let c = 0; c < 2; c++) if (random() < .7) ctx.fillRect(x + 5 + c * 11, y, 6, 7);
    }
    ctx.fillStyle = '#fffdf7f0';
    for (let y = 0; y < 62; y += 12) { ctx.fillRect(0, y, w, 9); }
    ctx.fillStyle = '#ffffff3d';
    ctx.beginPath(); ctx.moveTo(90, 0); ctx.lineTo(190, 0); ctx.lineTo(60, h); ctx.lineTo(-40, h); ctx.fill();
  }, true);
}

function windowUnit(parent, mountain, width, height, x, y, z, turn) {
  const root = group(parent, x, y, z);
  root.rotation.y = turn;
  box(root, brand.navy, width + .26, height + .26, .13, 0, 0, -.02, .06);
  panel(root, windowTexture(mountain), width, height, 0, 0, .057);
  for (const column of [-.5, -.165, .165, .5]) box(root, palette.paint, .085, height + .06, .09, width * column, 0, .08, .02);
  for (const row of [-.5, .5]) box(root, palette.paint, width + .1, .1, .1, 0, height * row, .08, .02);
  box(root, palette.paint, width + .34, .12, .34, 0, -height / 2 - .1, .12, .04);
}

function plant(parent, x, y, z, size, potColor = brand.coral) {
  const root = group(parent, x, y, z);
  root.scale.setScalar(size);
  cylinder(root, potColor, .21, .27, 0, .135, 0);
  cylinder(root, shade(potColor, .25), .25, .075, 0, .28, 0);
  cylinder(root, 0x57433b, .19, .03, 0, .312, 0);
  for (let i = 0; i < 13; i++) {
    const angle = i * 2.4;
    const reach = i < 5 ? .07 : .17;
    const leaf = ball(root, [0x2f9e6b, 0x55c07a, 0x1e8a66, 0x86d57f][i % 4], .095, .26 + random() * .13, .04,
      Math.cos(angle) * reach, (i < 5 ? .70 : .52) + random() * .12, Math.sin(angle) * reach);
    leaf.rotation.set(Math.sin(angle) * (i < 5 ? .3 : .85), -angle, -Math.cos(angle) * (i < 5 ? .3 : .85));
  }
}

// Low laptops keep faces and wind-ups visible. The lid carries the role colour.
function laptop(parent, x, z, color, angle) {
  const root = group(parent, x, 1.012, z);
  root.rotation.y = angle;
  box(root, 0xc9d3de, .66, .035, .42, 0, .02, 0, .016);
  box(root, palette.ink, .56, .012, .2, 0, .041, -.06, .005);
  const lid = group(root, 0, .035, .205);
  lid.rotation.x = .24;
  box(lid, color, .66, .40, .032, 0, .2, 0, .015);
  box(lid, shade(color, .35), .60, .025, .006, 0, .365, .017, .002);
  ball(lid, 0xfffdf7, .045, .045, .008, 0, .2, .017);
}

function mug(parent, x, y, z, color) {
  cylinder(parent, color, .096, .155, x, y + .08, z);
  cylinder(parent, 0x493a38, .074, .012, x, y + .159, z);
  const handle = mesh(parent, new T.TorusGeometry(.056, .017, 8, 12), color, x + .095, y + .086, z);
  handle.rotation.y = .22;
}

function desk(parent, x, z, width, depth, top = palette.desk) {
  box(parent, top, width, .13, depth, x, .945, z, .06);
  box(parent, shade(top, -.18), width - .06, .05, depth - .06, x, .87, z, .02);
  for (const side of [-1, 1]) {
    for (const edge of [-1, 1]) {
      box(parent, palette.legs, .12, .88, .12, x + side * (width / 2 - .16), .44, z + edge * (depth / 2 - .14), .045);
      box(parent, brand.turquoise, .128, .1, .128, x + side * (width / 2 - .16), .07, z + edge * (depth / 2 - .14), .03);
    }
  }
  box(parent, brand.pale, width - .3, .2, .06, x, .76, z + depth / 2 - .19, .018);
  return { x, z, halfWidth: width / 2, halfDepth: depth / 2 };
}

function keyboard(parent, x, z, index) {
  box(parent, palette.ink, .55, .044, .24, x, 1.03, z, .019);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 9; col++) {
      const color = (col + row + index) % 7 === 0 ? brand.coral : 0xf4f7f8;
      box(parent, color, .039, .015, .043, x + (col - 4) * .053, 1.057, z + (row - 1) * .062, .005);
    }
  }
  ball(parent, palette.charcoal, .069, .035, .102, x + .427, 1.04, z);
}

function chair(parent, x, z, turn = 0, color = brand.turquoise) {
  const root = group(parent, x, 0, z);
  root.rotation.y = turn;
  cylinder(root, palette.steel, .064, .38, 0, .23, 0);
  box(root, color, .65, .13, .59, 0, .476, 0, .06);
  const back = box(root, color, .66, .74, .15, 0, .835, -.31, .07);
  box(root, shade(color, .3), .46, .5, .04, 0, .85, -.225, .018).rotation.x = -.09;
  back.rotation.x = -.09;
  for (let i = 0; i < 5; i++) {
    const leg = group(root); leg.rotation.y = i * Math.PI * .4;
    box(leg, palette.steel, .063, .045, .28, 0, .095, .15, .014);
    ball(leg, palette.black, .045, .046, .048, 0, .055, .3);
  }
  for (const side of [-1, 1]) {
    box(root, palette.steel, .04, .19, .055, side * .345, .57, -.048, .009);
    box(root, palette.charcoal, .085, .062, .32, side * .345, .683, -.047, .019);
  }
  return root;
}

function pinboard(parent, x, y, z) {
  box(parent, brand.navy, 3.3, 1.74, .1, x, y, z, .09);
  const board = painted(1024, 528, (ctx, w, h) => {
    ctx.fillStyle = '#fffdf7'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#142339'; ctx.fillRect(0, 0, w, 112);
    ctx.fillStyle = '#fffdf7'; ctx.font = '800 58px Vazirmatn, sans-serif'; ctx.fillText('Sprint board', 40, 77);
    ctx.fillStyle = '#0fb2c0'; ctx.beginPath(); ctx.roundRect(w - 190, 36, 150, 40, 20); ctx.fill();
    ['To do', 'Doing', 'Shipped'].forEach((label, i) => {
      const start = 34 + i * 326;
      ctx.fillStyle = '#e7f7f6'; roundRect(ctx, start, 134, 304, 372, 22);
      ctx.fillStyle = '#142339'; ctx.font = '700 36px Vazirmatn, sans-serif'; ctx.fillText(label, start + 22, 184);
      for (let j = 0; j < 3 - i; j++) {
        const top = 206 + j * 97;
        ctx.fillStyle = '#14233922'; roundRect(ctx, start + 20, top + 5, 264, 82, 14);
        ctx.fillStyle = ['#ffbe2b', '#ff8aa0', '#0fb2c0'][(i + j) % 3]; roundRect(ctx, start + 18, top, 264, 82, 14);
        ctx.fillStyle = '#142339a0'; roundRect(ctx, start + 38, top + 22, 150, 10, 5); roundRect(ctx, start + 38, top + 46, 96, 10, 5);
        ctx.fillStyle = '#fffdf7'; ctx.beginPath(); ctx.arc(start + 248, top + 42, 16, 0, Math.PI * 2); ctx.fill();
      }
    });
  }, true);
  panel(parent, board, 3.08, 1.55, x, y, z + .056);
}

// The official BackHome mark, drawn from the supplied file on a cream sign with clear space around it.
function brandSign(parent, x, y, z) {
  box(parent, brand.turquoise, 2.28, 2.1, .12, x, y, z, .06);
  const sign = painted(768, 704, (ctx, w, h) => { ctx.fillStyle = '#fffdf7'; ctx.fillRect(0, 0, w, h); }, true);
  const face = new T.Shape();
  const w = 1.06, h = .97, r = .14;
  face.moveTo(-w + r, -h); face.lineTo(w - r, -h); face.quadraticCurveTo(w, -h, w, -h + r); face.lineTo(w, h - r);
  face.quadraticCurveTo(w, h, w - r, h); face.lineTo(-w + r, h); face.quadraticCurveTo(-w, h, -w, h - r);
  face.lineTo(-w, -h + r); face.quadraticCurveTo(-w, -h, -w + r, -h);
  const geometry = new T.ShapeGeometry(face);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + w) / (2 * w), (uv.getY(i) + h) / (2 * h));
  const surface = mesh(parent, geometry, sign, x, y, z + .066);
  surface.castShadow = false;
  const logo = new Image();
  logo.onload = () => {
    const canvas = sign.map.image;
    // The mark sits at 365,321 to 736,737 in the 1080 square master.
    const height = 470, width = height * 371 / 416;
    canvas.getContext('2d').drawImage(logo, 365, 321, 371, 416, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    sign.map.needsUpdate = true;
  };
  logo.src = 'data:image/png;base64,__BACKHOME_LOGO_PNG__';
}

function wallClock(parent, x, y, z) {
  const root = group(parent, x, y, z);
  const rim = cylinder(root, brand.navy, .42, .1, 0, 0, 0); rim.rotation.x = Math.PI / 2;
  const dial = cylinder(root, brand.cream, .35, .1, 0, 0, .02); dial.rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    box(root, brand.turquoise, .025, i % 3 ? .04 : .075, .02, Math.sin(angle) * .29, Math.cos(angle) * .29, .076).rotation.z = -angle;
  }
  box(root, brand.navy, .035, .2, .02, .05, .075, .085, .008).rotation.z = -.6;
  box(root, brand.coral, .025, .27, .02, -.055, .11, .095, .008).rotation.z = .5;
}

let shadowPaint;
// A soft contact shadow. It grounds furniture and people without a post-processing pass.
export function groundShadow(parent, width, depth, x, z, opacity = .34) {
  shadowPaint ??= painted(128, 128, ctx => {
    const blur = ctx.createRadialGradient(64, 64, 6, 64, 64, 63);
    blur.addColorStop(0, '#142339ff'); blur.addColorStop(.55, '#14233988'); blur.addColorStop(1, '#14233900');
    ctx.fillStyle = blur; ctx.fillRect(0, 0, 128, 128);
  }, true);
  const paint = shadowPaint.clone();
  Object.assign(paint, { transparent: true, depthWrite: false, opacity, toneMapped: false });
  const shadow = panel(parent, paint, width, depth, x, .012, z);
  shadow.receiveShadow = false;
  shadow.rotation.x = -Math.PI / 2;
  return shadow;
}

function sunPatch(parent, x, z, width, depth) {
  const light = new T.Shape();
  light.moveTo(-width / 2, -depth / 2); light.lineTo(width / 2, -depth / 2 + .5); light.lineTo(width / 2, depth / 2 + .5); light.lineTo(-width / 2, depth / 2);
  const patch = mesh(parent, new T.ShapeGeometry(light), new T.MeshBasicMaterial({
    color: 0xffe2a0, transparent: true, opacity: .10, depthWrite: false, blending: T.AdditiveBlending }), x, .016, z);
  patch.rotation.x = -Math.PI / 2;
  patch.castShadow = patch.receiveShadow = false;
}

// Each desk shows its owner's special move before it is ever cast.
function deskKeepsake(parent, spec, x, z) {
  const y = 1.01;
  const place = (kind, scale, lift = 0) => {
    const prop = makeProp(parent, kind);
    prop.position.set(x, y + lift, z);
    prop.scale.multiplyScalar(scale);
    return prop;
  };
  if (spec.signature === 'trader') {
    for (const [i, offset] of [[-.13, 0], [.13, 0], [0, .15]].entries()) {
      const bar = place('gold', .48, .04 + offset[1]); bar.position.x += offset[0]; bar.rotation.y = i * .12;
    }
  } else if (spec.signature === 'cookies') place('duck', .85).rotation.y = .4;
  else if (spec.signature === 'banana-bonk') place('banana', .8);
  else if (spec.signature === 'plane') place('pizza', 1, .03).rotation.y = .5;
  else if (spec.signature === 'stamp') {
    box(parent, 0xd8413b, .36, .05, .26, x, y + .03, z, .012);
    box(parent, 0xc98d4e, .38, .09, .28, x, y + .10, z, .02);
    cylinder(parent, 0xc98d4e, .05, .18, x, y + .23, z);
    ball(parent, 0xd8413b, .09, .08, .09, x, y + .35, z);
  } else if (spec.signature === 'cat') {
    ball(parent, 0x965020, .13, .045, .10, x, y + .05, z + .06);
    for (const toe of [-1.5, -.5, .5, 1.5]) {
      ball(parent, 0xe9a33b, .039, .035, .046, x + toe * .083, y + .04, z - .12 + .035 * Math.abs(toe));
    }
  } else if (spec.role === 'Design') {
    const arrow = mesh(parent, new T.ExtrudeGeometry(new T.Shape([[0, 0], [0, -1], [.24, -.78], [.41, -1.16], [.59, -1.08], [.43, -.71], [.74, -.70]].map(p => new T.Vector2(...p))),
      { depth: .16, bevelEnabled: true, bevelSize: .05, bevelThickness: .04, bevelSegments: 2 }), brand.rose ?? 0xff8aa0, x - .12, y + .50, z);
    arrow.scale.setScalar(.40);
  }
  else if (spec.signature === 'imp') {
    ball(parent, 0x2a1b18, .1, .12, .09, x, y + .12, z); ball(parent, 0x2a1b18, .11, .1, .09, x, y + .28, z);
    for (const side of [-1, 1]) {
      mesh(parent, new T.ConeGeometry(.032, .12, 8), 0xffbe2b, x + side * .07, y + .4, z).rotation.z = -side * .3;
      ball(parent, 0xffe08a, .024, .024, .012, x + side * .04, y + .29, z + .085);
    }
  } else if (spec.signature === 'yell') {
    const horn = mesh(parent, new T.CylinderGeometry(.05, .16, .3, 20), brand.coral, x, y + .16, z); horn.rotation.set(1.25, 0, .5);
    ball(parent, brand.cream, .06, .06, .06, x + .06, y + .12, z - .16);
  } else if (spec.signature === 'massage') {
    box(parent, 0x455b71, .31, .30, .11, x, y + .17, z, .045);
    box(parent, 0xa2b9c9, .25, .24, .12, x, y + .17, z, .045);
    box(parent, brand.turquoise, .052, .16, .025, x, y + .17, z + .064, .01);
    box(parent, brand.turquoise, .16, .052, .025, x, y + .17, z + .064, .01);
  }
}

let glassMaterial;
function glassPaint() {
  return glassMaterial ??= new T.MeshStandardMaterial({ color: palette.glass, roughness: .12, transparent: true, opacity: .42, depthWrite: false, side: T.DoubleSide });
}

function tree(parent, x, z, size, warm = false) {
  const root = group(parent, x, -.12, z);
  root.scale.setScalar(size);
  cylinder(root, 0x9a6a43, .13, .9, 0, .45, 0);
  const greens = warm ? [0xffbe2b, 0xffd263, 0xf5a623] : [0x2fa873, 0x55c882, 0x8adf8b];
  for (const [i, puff] of [[0, 1.25, 0, .62], [-.36, 1.05, .12, .42], [.38, 1.1, .08, .44], [.05, 1.72, -.03, .44], [.1, 1.2, .4, .38]].entries()) {
    ball(root, greens[i % 3], puff[3], puff[3] * .9, puff[3], puff[0], puff[1], puff[2]);
  }
}

function buildIsland(scene) {
  const island = group(scene);
  const grove = group(scene);
  box(island, 0x63c96f, 20, .62, 14.7, .55, -.50, .72, .3);
  box(island, 0x8be07f, 19.5, .12, 14.2, .55, -.20, .72, .06);
  box(island, 0xc98a55, 19.3, 1.1, 14, .55, -1.12, .72, .4);
  box(island, 0xa96d43, 17.6, 1.4, 12.2, .4, -2.1, .5, .5);
  for (let i = 0; i < 54; i++) {
    // Rocky underside, visible along the two open edges.
    const front = i < 32;
    const along = front ? -8.6 + i * .6 : -5.6 + (i - 32) * .58;
    const size = .42 + random() * .5;
    ball(island, [0xb97a4b, 0xd99c66, 0x9c623d][i % 3], size, size * (1.1 + random() * .9), size * .8,
      front ? along : 9.5 - random() * .5, -2.0 - random() * .7, front ? 7.0 - random() * .5 : along);
  }
  for (let i = 0; i < 46; i++) ball(island, i % 2 ? 0x63c96f : 0x55b965, .24 + random() * .16, .22 + random() * .16, .16,
    i < 30 ? -8.9 + i * .65 : 10.42, -.62, i < 30 ? 7.98 : -6 + (i - 30) * .85);
  const blooms = [brand.coral, brand.saffron, brand.rose, brand.cream, brand.turquoise];
  for (let i = 0; i < 44; i++) {
    const front = i < 28;
    const x = front ? -8.4 + random() * 17.6 : 9.0 + random() * 1.0;
    const z = front ? 6.5 + random() * 1.05 : -5.6 + random() * 11;
    if (front && Math.abs(x - .1) < 1.25) continue;
    if (i % 3 === 0) {
      for (let blade = -1; blade < 2; blade++) ball(island, 0x4bb566, .035, .16, .03, x + blade * .06, -.04, z).rotation.z = -blade * .35;
    } else {
      box(island, 0x3d9c5a, .025, .2, .025, x, -.05, z);
      for (let petal = 0; petal < 5; petal++) ball(island, blooms[i % 5], .05, .03, .05, x + Math.cos(petal * 1.257) * .06, .07, z + Math.sin(petal * 1.257) * .06);
      ball(island, i % 5 === 1 ? brand.coral : brand.saffron, .035, .035, .035, x, .09, z);
    }
  }
  for (const [x, z, size] of [[.1, 6.42, .52], [-.18, 7.05, .46], [.22, 7.6, .4]]) cylinder(island, 0xf4ead2, size, .07, x, -.13, z);
  for (const [x, z, size, warm] of [[9.55, -4.6, 1.05, false], [9.7, -2.3, .72, true], [9.6, 6.6, .62, false], [-8.6, 6.9, .7, true]]) tree(grove, x, z, size, warm);
  for (const [x, z, size] of [[9.4, .4, .45], [9.75, .8, .34], [9.45, 3.7, .4], [-6.6, 7.1, .34], [5.4, 7.15, .36], [5.9, 7.2, .28]]) ball(grove, 0x3fae6d, size, size * .85, size, x, .02, z);
  fuse(island, [], roomMaterial);
  island.children[0].castShadow = false;
  fuse(grove, [], roomMaterial);
}

export function createSky(scene) {
  const clouds = [];
  const white = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const under = new T.MeshBasicMaterial({ color: 0xd3f1f3, toneMapped: false });
  const puffs = [[0, 0, 0, 1], [-.95, -.18, .1, .7], [.98, -.14, .1, .76], [.35, .42, -.1, .72], [-1.6, -.34, 0, .42], [1.68, -.3, 0, .46]];
  for (const [x, y, z, size, pace] of [[-15, -5, 2, 1.5, .10], [14.5, -6, 6, 1.7, .13], [-6, -8, 13, 1.35, .08], [6, -8.5, 12, 1.15, .12], [16, 0, -9, 1.3, .07], [-14.5, 1, -8, 1.2, .09], [0, 1.5, -17, 1.5, .06]]) {
    const cloud = group(scene, x, y, z);
    cloud.scale.setScalar(size);
    cloud.rotation.y = .24;
    for (const [px, py, pz, r] of puffs) {
      for (const [paint, drop] of [[white, 0], [under, .16]]) {
        const puff = ball(cloud, paint, r, r * .72, r * .7, px, py - drop, pz - drop);
        puff.castShadow = puff.receiveShadow = false;
      }
    }
    batchFurniture(cloud);
    clouds.push({ cloud, x, y, pace });
  }
  return t => {
    for (const { cloud, x, y, pace } of clouds) {
      cloud.position.x = x + Math.sin(t * pace) * 1.1;
      cloud.position.y = y + Math.sin(t * pace * 2.3 + x) * .16;
    }
  };
}

// A tiny painted sky, prefiltered once, gives every surface soft coloured reflections.
export function createEnvironment(renderer) {
  const sky = new T.Scene();
  const dome = painted(16, 128, (ctx, w, h) => {
    const fill = ctx.createLinearGradient(0, 0, 0, h);
    fill.addColorStop(0, '#d9f6fa'); fill.addColorStop(.5, '#fff6e2'); fill.addColorStop(1, '#d8b48c');
    ctx.fillStyle = fill; ctx.fillRect(0, 0, w, h);
  }, true);
  dome.side = T.BackSide;
  sky.add(new T.Mesh(new T.SphereGeometry(10, 24, 16), dome));
  const lamp = new T.Mesh(new T.PlaneGeometry(6, 4), new T.MeshBasicMaterial({ color: new T.Color(5, 4.7, 4.2), side: T.DoubleSide }));
  lamp.position.set(-4, 7, 3); lamp.lookAt(0, 0, 0); sky.add(lamp);
  const generator = new T.PMREMGenerator(renderer);
  const texture = generator.fromScene(sky, .04).texture;
  generator.dispose();
  return texture;
}

function batchFurniture(room) {
  // Merge in the group's own space, so a batched group can still be moved afterwards.
  room.updateMatrixWorld(true);
  const inverse = room.matrixWorld.clone().invert();
  const batches = new Map();
  room.traverse(object => {
    if (!object.isMesh || object.material.transparent) return;
    const key = `${object.material.id}/${object.castShadow}/${object.receiveShadow}`;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(object);
  });
  for (const objects of batches.values()) {
    if (objects.length < 2) continue;
    const geometries = objects.map(object => {
      const geometry = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
      geometry.applyMatrix4(object.matrixWorld.clone().premultiply(inverse));
      return geometry;
    });
    const combined = mergeGeometries(geometries);
    geometries.forEach(geometry => geometry.dispose());
    if (!combined) continue;
    const merged = new T.Mesh(combined, objects[0].material);
    merged.castShadow = objects[0].castShadow;
    merged.receiveShadow = objects[0].receiveShadow;
    room.add(merged);
    for (const object of objects) object.removeFromParent();
  }
}

export function createOffice(scene) {
  buildIsland(scene);
  const room = group(scene);
  const blocks = [];

  box(room, brand.navy, 16.9, .30, 11.8, 0, -.18, 0, .1);
  box(room, brand.turquoise, 16.74, .085, 11.64, 0, -.045, 0, .03);
  const floor = panel(room, floorMaterial(), 16.55, 11.45, 0, 0, 0);
  floor.rotation.x = -Math.PI / 2;

  // Cream walls over a turquoise panelled base, capped in navy.
  box(room, palette.wall, 16.6, 3.7, .235, 0, 1.85, -5.6, .045);
  box(room, palette.wall, .235, 3.7, 11.2, -8.19, 1.85, .035, .04);
  box(room, 0x7fd4d8, 16.3, .82, .06, 0, .46, -5.47, .02);
  box(room, 0x7fd4d8, .06, .82, 11, -8.06, .46, .035, .02);
  for (let x = -7.4; x < 8; x += 1.05) box(room, 0xa5e3e4, .82, .54, .03, x, .47, -5.435, .012);
  for (let z = -4.9; z < 5.4; z += 1.05) box(room, 0xa5e3e4, .03, .54, .82, -8.025, .47, z, .012);
  box(room, palette.paint, 16.4, .09, .13, 0, .90, -5.45, .03);
  box(room, palette.paint, .13, .09, 11.1, -8.045, .90, .035, .03);
  box(room, palette.paint, 16.4, .15, .15, 0, .075, -5.44, .03);
  box(room, palette.paint, .15, .15, 11.1, -8.035, .075, .018, .03);
  box(room, brand.navy, 16.95, .3, .42, 0, 3.72, -5.6, .1);
  box(room, brand.navy, .42, .3, 11.55, -8.19, 3.72, .04, .1);
  box(room, brand.turquoise, 16.7, .07, .30, 0, 3.55, -5.52, .02);
  box(room, brand.turquoise, .30, .07, 11.3, -8.11, 3.55, .06, .02);
  for (const [x, z] of [[-2.83, -5.44], [8.13, -5.44], [-8.03, 5.52]]) {
    box(room, palette.paint, .36, 3.6, .36, x, 1.8, z, .08);
    box(room, brand.turquoise, .42, .2, .42, x, .1, z, .05);
    box(room, brand.turquoise, .42, .14, .42, x, 3.42, z, .05);
  }
  windowUnit(room, true, 6.2, 2.0, -8.055, 2.18, -.48, Math.PI / 2);
  windowUnit(room, false, 3.95, 1.96, -.4, 2.24, -5.425, 0);
  brandSign(room, -5.4, 2.12, -5.44);
  pinboard(room, 4.0, 2.27, -5.441);
  wallClock(room, 6.85, 2.5, -5.44);
  sunPatch(room, -5.9, -2.9, 2.2, 1.3);
  sunPatch(room, -5.9, 1.2, 2.2, 1.6);

  // Welcome mat at the start position.
  const mat = painted(768, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0a8b97'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0fb2c0'; roundRect(ctx, 22, 22, w - 44, h - 44, 34);
    ctx.strokeStyle = '#fffdf7'; ctx.lineWidth = 7; ctx.setLineDash([26, 18]); ctx.beginPath(); ctx.roundRect(48, 48, w - 96, h - 96, 24); ctx.stroke();
    ctx.fillStyle = '#142339'; ctx.font = '800 92px Vazirmatn, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('CTO entrance', w / 2, h - 112);
  });
  const welcome = panel(room, mat, 2.5, 1.5, .05, .014, 4.62);
  welcome.rotation.x = -Math.PI / 2;

  // Each bench is its own group with a pivot, so broken CSS can throw it around the room.
  const benches = {};
  for (const [name, x, w, d] of [['west', -3.90, 4.65, 1.27], ['east', 3.71, 4.77, 1.27], ['cpo', -.42, 2.25, .89], ['rear', 2.07, 2.20, .94], ['front', 5.625, 4.36, 1.10], ['junior', -5.72, 3.32, 1.24], ['product', -3.75, 2.10, .89]]) {
    const z = benchDepth[name];
    const pivot = group(scene, x, benchPivot, z);
    const content = group(pivot, -x, -benchPivot, -z);
    benches[name] = { name, pivot, content, home: pivot.position.clone() };
    const block = desk(content, x, z, w, d);
    blocks.push(block);
    groundShadow(content, block.halfWidth * 2.5, block.halfDepth * 3.1, x, z, .42);
  }
  crewSpecs.forEach((spec, i) => {
    const deskZ = benchDepth[spec.bench];
    const side = i % 2 ? 1 : -1;
    const color = spec.guest ? 0xa88bf0 : roleColors[spec.role];
    const place = benches[spec.bench].content;
    const seat = chair(place, spec.x, spec.z - .11, 0, color);
    if (spec.guest) box(seat, 0xc9b6ff, .52, .09, .48, 0, .58, .03, .04);
    groundShadow(place, 1.5, 1.4, spec.x, spec.z, .4);
    laptop(place, spec.x + side * .40, deskZ + .10, color, side * .12);
    keyboard(place, spec.x - side * .16, deskZ - .30, i);
    deskKeepsake(place, spec, spec.x - side * .52, deskZ + .16);
    mug(place, spec.x + side * .90, 1.01, deskZ - .12, [brand.turquoise, brand.coral, brand.cream, brand.saffron, brand.rose][i % 5]);
  });
  for (const [x, z, bench] of [[3.71, benchDepth.east, 'east'], [5.625, benchDepth.front, 'front']]) {
    const place = benches[bench].content;
    box(place, palette.steel, .075, .064, 1.0, x, 1.043, z, .015);
    const glass = box(place, glassPaint(), .042, .3, .96, x, 1.2, z, .018);
    glass.castShadow = false;
    box(place, brand.turquoise, .06, .035, 1.0, x, 1.35, z, .013);
  }
  plant(benches.junior.content, -7.05, 1.01, 3.04, .56, brand.turquoise);
  plant(room, 7.32, 0, -4.59, 1.48, brand.coral);
  plant(room, -7.45, 0, -4.75, 1.4, brand.turquoise);
  plant(room, -7.35, 0, 4.98, 1.15, brand.saffron);
  for (const x of [-1.7, -1.2, .5, .95]) plant(room, x, 1.17, -5.26, .42, x < 0 ? brand.saffron : brand.rose);
  fuse(room, [], roomMaterial);
  for (const { content } of Object.values(benches)) fuse(content, [], roomMaterial);
  return { blocks, benches: Object.values(benches) };
}

let bruisePaint;

function faceBruise(head) {
  bruisePaint ??= painted(512, 256, ctx => {
    ctx.save();
    ctx.translate(161, 121);
    ctx.rotate(-.36);
    ctx.scale(1, .79);
    const shade = ctx.createRadialGradient(0, 0, 4, 0, 0, 31);
    shade.addColorStop(0, '#38223e');
    shade.addColorStop(.56, '#60264ded');
    shade.addColorStop(1, '#853d6700');
    ctx.fillStyle = shade;
    ctx.fillRect(-31, -31, 62, 62);
    ctx.restore();

    ctx.lineCap = 'round';
    ctx.strokeStyle = '#771728';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(149, 146);
    ctx.quadraticCurveTo(170, 145, 184, 129);
    ctx.stroke();
    ctx.strokeStyle = '#e96a66';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(155, 143);
    ctx.quadraticCurveTo(168, 141, 177, 135);
    ctx.stroke();
  }, true);
  const paint = bruisePaint.clone();
  paint.transparent = true;
  paint.depthWrite = false;
  paint.toneMapped = false;
  const bruise = ball(head, paint, .2875, .3205, .2585, 0, 0, 0);
  bruise.visible = bruise.castShadow = bruise.receiveShadow = false;
  return bruise;
}

export function makeCharacter(parent, spec, seated = false) {
  const root = group(parent, spec.x, 0, spec.z);
  if (spec.guest) {
    root.scale.setScalar(.76);
    root.position.y = .235;
  }
  const trousers = seated ? 0x3a4d68 : brand.navyMid;
  const chestY = seated ? .81 : 1.02;
  const headY = seated ? 1.50 : 1.74;
  const torso = group(root, 0, chestY, 0);
  const hero = !seated && !spec.cameo;
  const dark = shade(spec.shirt, -.28), light = shade(spec.shirt, .45);
  box(torso, spec.shirt, .60, .56, .41, 0, .05, 0, .17);
  box(torso, dark, .585, .09, .40, 0, -.19, 0, .04);
  box(torso, spec.skin, .17, .17, .16, 0, .355, .008, .06);
  for (const side of [-1, 1]) box(torso, light, .15, .06, .06, side * .075, .30, .165, .025).rotation.z = -side * .5;
  if (hero) {
    // Farshad reads first: turquoise hoodie, white stripe and strings, coral badge.
    ball(torso, shade(spec.shirt, -.12), .25, .13, .17, 0, .29, -.16);
    box(torso, brand.cream, .612, .08, .422, 0, .015, 0, .035);
    for (const side of [-1, 1]) box(torso, brand.cream, .022, .17, .02, side * .07, .19, .215, .008);
    box(torso, dark, .30, .13, .03, 0, -.10, .205, .014);
    box(torso, brand.cream, .13, .16, .022, .19, .08, .222, .01);
    box(torso, brand.coral, .13, .045, .026, .19, .14, .223, .01);
  } else if (spec.signature === 'trader') {
    box(torso, brand.navy, .1, .32, .03, 0, .10, .215, .013);
    box(torso, brand.saffron, .12, .03, .034, 0, .09, .222, .01);
    ball(torso, brand.saffron, .045, .045, .02, .18, .14, .205);
  } else if (spec.signature === 'massage') {
    for (const side of [-1, 1]) ball(torso, 0x9decd3, .041, .038, .02, -.149 + side * .026, .142, .21);
    box(torso, 0x9decd3, .069, .065, .024, -.149, .109, .21, .011).rotation.z = Math.PI / 4;
  } else if (spec.guest) {
    ball(torso, brand.saffron, .07, .055, .02, 0, .08, .21); ball(torso, brand.saffron, .042, .042, .02, .05, .14, .21);
  } else if (spec.signature === 'plane') {
    // A café apron, kept from the old job.
    box(torso, brand.cream, .40, .36, .03, 0, -.03, .205, .02);
    for (const side of [-1, 1]) box(torso, brand.cream, .05, .20, .03, side * .14, .22, .200, .01);
    ball(torso, brand.coral, .035, .035, .016, -.03, .02, .224); ball(torso, brand.coral, .035, .035, .016, .03, .02, .224);
    ball(torso, brand.coral, .042, .042, .014, 0, -.018, .222);
  } else if (spec.role === 'Design') {
    for (const [i, paint] of [brand.turquoise, brand.cream, brand.cobalt].entries()) ball(torso, paint, .04, .035, .016, -.14 + i * .13, .05 + i % 2 * .09, .21);
  } else {
    for (let i = 0; i < 3; i++) ball(torso, light, .018, .018, .012, 0, .18 - i * .11, .213);
  }

  const head = group(root, 0, headY, .017);
  head.scale.setScalar(1.15);
  ball(head, spec.skin, .285, .318, .256, 0, 0, 0);
  for (const side of [-1, 1]) {
    ball(head, spec.skin, .062, .083, .055, side * .272, -.012, -.006);
    ball(head, shade(spec.skin, -.18), .03, .045, .03, side * .298, -.012, .022);
    ball(head, new T.Color(spec.skin).lerp(new T.Color(brand.coral), .42).getHex(), .046, .028, .02, side * .168, -.075, .197);
  }
  const shine = new T.Color(spec.hair).lerp(new T.Color(0xa86a4c), .22).getHex();
  if (spec.style === 'bald') {
    ball(head, shade(spec.skin, .14), .20, .10, .17, 0, .235, .02);
  } else {
    ball(head, spec.hair, .294, .185, .268, 0, .158, -.03);
    ball(head, spec.hair, .262, .25, .12, 0, .02, -.17);
    for (let i = 0; i < 5; i++) {
      const lock = ball(head, i % 2 ? shine : spec.hair, .092, .062, .082, -.19 + i * .095, .205 + (i % 2) * .018, .152 - Math.abs(i - 2) * .025);
      lock.rotation.z = -.5 + i * .22;
    }
    if (spec.style === 'bun') {
      ball(head, spec.hair, .145, .15, .14, .05, .335, -.12);
      ball(head, shine, .10, .05, .10, .04, .425, -.10);
      const band = mesh(head, new T.TorusGeometry(.09, .025, 8, 18), brand.coral, .045, .25, -.10); band.rotation.x = 1.2;
    } else if (spec.style === 'waves') {
      for (let i = 0; i < 7; i++) ball(head, i % 3 ? spec.hair : shine, .095, .08, .095, Math.cos(i * 2.4) * .16, .285 + (i % 2) * .025, Math.sin(i * 2.4) * .13 - .02);
    } else if (spec.style === 'long') {
      ball(head, spec.hair, .275, .42, .12, 0, -.17, -.17);
      for (const side of [-1, 1]) {
        ball(head, spec.hair, .085, .36, .115, side * .262, -.16, -.05).rotation.z = side * .06;
        ball(head, shine, .028, .20, .05, side * .325, -.14, .015).rotation.z = side * .06;
      }
      const band = mesh(head, new T.TorusGeometry(.292, .024, 8, 26, Math.PI), brand.saffron, 0, .06, -.02); band.rotation.x = -.12;
    } else if (spec.style === 'short') {
      for (let i = 0; i < 4; i++) ball(head, i % 2 ? shine : spec.hair, .09, .065, .13, -.12 + i * .085, .315 - i * .012, .03).rotation.x = -.35;
      for (const side of [-1, 1]) ball(head, spec.hair, .035, .10, .07, side * .262, .055, .035);
    } else {
      for (const side of [-1, 1]) {
        const x = side * (spec.style === 'bob' ? .235 : .305);
        ball(head, spec.hair, .11, spec.style === 'bob' ? .27 : .22, .125, x, -.075, -.07).rotation.z = -side * .16;
        ball(head, shine, .03, .13, .05, x + side * .07, -.04, 0).rotation.z = -side * .16;
        if (spec.style === 'pigtails') ball(head, brand.saffron, .068, .06, .07, x * .95, .10, -.078);
      }
    }
  }
  const eyes = [], brows = [];
  for (const side of [-1, 1]) {
    const eye = group(head, side * .102, .022, .222);
    ball(eye, 0xffffff, .058, .073, .034, 0, 0, 0);
    ball(eye, 0x1b2436, .034, .049, .02, -side * .006, -.004, .022);
    ball(eye, 0xffffff, .012, .015, .008, .010, .018, .038);
    fuse(eye);
    eyes.push(eye);
    const brow = box(head, spec.style === 'bald' ? shade(spec.hair, -.1) : spec.hair, .10, .028, .03, side * .108, .118, .236, .012);
    brow.rotation.z = side * .11;
    brows.push(brow);
    if (spec.glasses) {
      const frame = mesh(head, new T.TorusGeometry(.082, .013, 8, 22), brand.navy, side * .106, .02, .262);
      frame.scale.x = 1.08;
      box(head, brand.navy, .015, .018, .2, side * .235, .035, .16, .006).rotation.y = -side * .34;
    }
  }
  if (spec.glasses) box(head, brand.navy, .05, .016, .022, 0, .035, .272, .007);
  ball(head, shade(spec.skin, -.06), .046, .04, .05, 0, -.045, .25);
  const mouth = ball(head, 0x7a2738, .062, .018, .023, 0, -.125, .235);
  fuse(head, [...eyes, ...brows, mouth]);

  const arms = [], legs = [], hands = [];
  for (const side of [-1, 1]) {
    const arm = group(root, side * .36, chestY + .225, -.012);
    const sleeve = box(arm, spec.shirt, .20, .29, .21, 0, -.081, 0, .085);
    sleeve.rotation.x = seated ? -.31 : 0;
    if (seated) {
      box(arm, dark, .15, .14, .06, 0, -.185, .07, .028);
      box(arm, spec.skin, .122, .122, .34, 0, -.19, .206, .055);
      hands.push(ball(arm, spec.skin, .09, .07, .10, 0, -.186, .414));
      ball(arm, spec.skin, .032, .032, .055, -side * .075, -.165, .40);
      if (spec.pointing && side < 0) {
        box(arm, spec.skin, .06, .055, .26, -.04, -.161, .575, .026);
        ball(arm, 0xffe3cf, .022, .012, .026, -.04, -.136, .69);
      }
    } else {
      box(arm, hero ? brand.cream : dark, .17, .055, .18, 0, -.215, 0, .025);
      box(arm, spec.skin, .115, .19, .12, 0, -.28, 0, .045);
      hands.push(ball(arm, spec.skin, .092, .092, .092, 0, -.395, .006));
      ball(arm, spec.skin, .034, .05, .034, -side * .07, -.375, .045);
    }
    if (hero && side > 0) {
      const handle = box(arm, brand.navy, .085, .26, .085, 0, -.39, .06, .035);
      handle.rotation.x = Math.PI / 2;
      ball(arm, brand.saffron, .062, .062, .04, 0, -.39, -.07);
      for (let i = 0; i < 3; i++) mesh(arm, new T.TorusGeometry(.115 - i * .012, .030, 8, 20), 0x16161b, 0, -.48, .17 + i * .045);
    }
    fuse(arm);
    arms.push(arm);
    const leg = group(root, side * .139, seated ? .49 : .779, 0);
    box(leg, trousers, .225, seated ? .17 : .60, .25, 0, seated ? -.047 : -.30, seated ? .188 : 0, .07);
    if (seated) box(leg, trousers, .17, .35, .17, 0, -.232, .317, .055);
    const footY = seated ? -.417 : -.695, footZ = seated ? .34 : .076;
    const shoe = group(leg, 0, footY, footZ);
    box(shoe, hero ? brand.cream : brand.navy, .22, .14, .35, 0, .01, 0, .06);
    box(shoe, hero ? brand.coral : brand.cream, .235, .05, .37, 0, -.057, 0, .022);
    shoe.rotation.y = side * .088;
    fuse(leg);
    legs.push(leg);
  }
  fuse(torso);
  const bruise = seated && !spec.immune ? faceBruise(head) : null;
  let frown = null;
  let tearMarks = null;
  if (!seated && !spec.cameo) {
    const lip = new T.CatmullRomCurve3([
      new T.Vector3(-.071, -.152, .230), new T.Vector3(0, -.112, .247), new T.Vector3(.071, -.152, .230),
    ]);
    frown = mesh(head, new T.TubeGeometry(lip, 10, .014, 6, false), 0x7a2738, 0, 0, 0);
    frown.visible = frown.castShadow = false;
    tearMarks = group(head);
    const water = new T.MeshBasicMaterial({ color: 0x74caff, toneMapped: false });
    for (const side of [-1, 1]) {
      const streak = ball(tearMarks, water, .027, .068, .021, side * .132, -.047, .222);
      streak.rotation.z = side * .29;
      streak.castShadow = streak.receiveShadow = false;
    }
    tearMarks.visible = false;
  }
  return { root, torso, head, eyes, brows, mouth, hands, arms, legs, bruise, frown, tearMarks };
}

export function makeSnack(arm, iced) {
  const snack = group(arm, -.025, -.154, .49);
  snack.rotation.x = Math.PI / 2;
  if (iced) {
    const ring = new T.TorusGeometry(.084, .033, 8, 18);
    mesh(snack, ring, 0xc88950, 0, 0, 0);
    mesh(snack, ring, 0xf687ae, 0, 0, .014);
    for (let i = 0; i < 5; i++) {
      const angle = i * 2.4;
      box(snack, [0xf9e076, 0xa9e1c1, 0xf9f0df][i % 3], .028, .01, .01,
        Math.cos(angle) * .086, Math.sin(angle) * .086, .047, .004).rotation.z = angle;
    }
  } else {
    cylinder(snack, 0xd69f61, .114, .043, 0, 0, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const angle = i * 2.4;
      const distance = i % 2 ? .061 : .081;
      ball(snack, 0x6c473b, .016, .016, .011, Math.cos(angle) * distance, Math.sin(angle) * distance, .021);
    }
  }
  snack.visible = false;
  return snack;
}

export function makeArmor(torso) {
  const armor = group(torso);
  box(armor, 0x445479, .49, .39, .09, 0, .072, .221, .045);
  box(armor, 0x87bed9, .34, .062, .032, 0, .166, .271, .014);
  for (const side of [-1, 1]) {
    box(armor, 0x90a8c9, .185, .145, .39, side * .292, .275, 0, .059).rotation.z = -.16 * side;
    box(armor, 0xd3f5ff, .052, .052, .025, side * .16, -.03, .279, .012);
  }
  fuse(armor);
  const bubble = ball(armor, new T.MeshBasicMaterial({ color: 0x8fe9f2, transparent: true, opacity: .30, depthWrite: false, toneMapped: false }), .72, .95, .66, 0, .18, .05);
  bubble.castShadow = bubble.receiveShadow = false;
  const halo = mesh(armor, new T.TorusGeometry(.74, .028, 8, 40), new T.MeshBasicMaterial({ color: 0x0fb2c0, toneMapped: false }), 0, -.10, .05);
  halo.rotation.x = Math.PI / 2;
  halo.castShadow = false;
  armor.visible = false;
  return armor;
}

export function makeDuck(parent) {
  const root = group(parent);
  const yellow = 0xffd548;
  ball(root, yellow, .64, .47, .78, 0, .47, -.11);
  ball(root, 0xffe66b, .43, .31, .43, 0, .43, .44);
  const tail = ball(root, yellow, .30, .28, .44, 0, .66, -.67);
  tail.rotation.x = .49;
  const head = group(root, 0, .96, .38);
  ball(head, yellow, .46, .47, .42, 0, .10, 0);
  const bill = group(head, 0, -.055, .38);
  ball(bill, 0xf38b38, .28, .080, .265, 0, .055, .09);
  ball(bill, 0xe86a31, .24, .064, .230, 0, -.045, .09);
  const wings = [];
  for (const side of [-1, 1]) {
    const wing = ball(root, 0xf2b235, .15, .21, .38, side * .54, .48, -.21);
    wing.rotation.z = side * .24;
    wings.push(wing);
    ball(head, 0xfff5db, .12, .136, .053, side * .27, .21, .277);
    ball(head, 0x282439, .059, .071, .041, side * .248, .188, .326);
  }
  const scarf = mesh(root, new T.TorusGeometry(.36, .085, 10, 26), brand.turquoise, 0, .74, .34);
  scarf.rotation.x = 1.36;
  box(root, brand.turquoise, .17, .34, .07, .22, .53, .77, .03).rotation.z = .2;
  fuse(bill);
  fuse(head, [bill]);
  fuse(root, [head, ...wings]);
  return { root, head, bill, wings };
}

export function makeGiantBanana(parent) {
  const root = group(parent);
  const peel = new T.Shape();
  peel.moveTo(-.10, -.08);
  peel.bezierCurveTo(.59, -.35, 1.67, -.24, 2.34, .38);
  peel.bezierCurveTo(2.75, .75, 2.91, 1.26, 2.82, 1.57);
  peel.quadraticCurveTo(2.77, 1.74, 2.61, 1.56);
  peel.bezierCurveTo(2.26, .95, 1.68, .64, .86, .45);
  peel.quadraticCurveTo(.26, .32, -.10, .19);
  peel.quadraticCurveTo(-.22, .06, -.10, -.08);
  const fruit = new T.ExtrudeGeometry(peel, { depth: .35, bevelEnabled: true, bevelSize: .11, bevelThickness: .095, bevelSegments: 3, curveSegments: 22 });
  fruit.translate(0, 0, -.175);
  mesh(root, fruit, 0xffd33e, 0, 0, 0);
  for (const side of [-1, 1]) {
    const stripe = new T.CatmullRomCurve3([
      new T.Vector3(.23, .126, side * .272), new T.Vector3(.98, .196, side * .272),
      new T.Vector3(1.67, .416, side * .272), new T.Vector3(2.29, .836, side * .272),
    ]);
    mesh(root, new T.TubeGeometry(stripe, 20, .039, 7, false), 0xffe780, 0, 0, 0);
  }
  const stem = box(root, 0xa48948, .38, .19, .24, -.23, .10, 0, .061);
  stem.rotation.z = -.16;
  ball(root, 0x95633e, .081, .088, .112, 2.765, 1.611, 0);
  root.visible = false;
  return root;
}

// The breastplate and pauldrons slide into place independently.
export function makeIronArmor(torso) {
  const root = group(torso);
  const plate = group(root);
  const iron = 0x8c9fb4, edge = 0xd9e6ef, lining = 0x344961;
  box(plate, lining, .65, .56, .47, 0, .045, 0, .14);
  box(plate, iron, .66, .39, .50, 0, .12, 0, .14);
  box(plate, edge, .58, .065, .51, 0, .265, 0, .032);
  box(plate, iron, .61, .095, .49, 0, -.145, 0, .045);
  box(plate, brand.turquoise, .54, .045, .515, 0, -.06, 0, .022);
  box(plate, lining, .19, .19, .046, 0, .115, .25, .023).rotation.z = Math.PI / 4;
  box(plate, brand.turquoise, .108, .108, .04, 0, .115, .278, .019).rotation.z = Math.PI / 4;
  const shoulders = [-1, 1].map(side => {
    const cap = group(root, side * .38, .235, 0);
    box(cap, lining, .27, .19, .43, 0, -.035, 0, .085);
    box(cap, iron, .32, .20, .46, 0, .03, 0, .095);
    box(cap, edge, .30, .075, .44, 0, .104, 0, .037);
    for (const z of [-.21, .21]) ball(cap, edge, .034, .034, .024, 0, .015, z);
    cap.rotation.z = -side * .14;
    return cap;
  });
  const metal = new T.MeshStandardMaterial({ vertexColors: true, metalness: .67, roughness: .28 });
  for (const piece of [plate, ...shoulders]) fuse(piece, [], metal);
  root.visible = false;
  return { root, plate, shoulders };
}

let dollarPaint;

let fakePaint;
// Ali's own print run is pink, and the president is smiling.
function fakeBill(root) {
  fakePaint ??= painted(400, 208, (ctx, w, h) => {
    ctx.fillStyle = '#ff8aa0'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffd9e0'; ctx.fillRect(18, 16, w - 36, h - 32);
    ctx.fillStyle = '#ff5a54'; ctx.beginPath(); ctx.ellipse(200, 82, 62, 56, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#142339';
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(200 + side * 22, 70, 9, 0, 7); ctx.fill(); }
    ctx.lineWidth = 8; ctx.strokeStyle = '#142339'; ctx.beginPath(); ctx.arc(200, 84, 28, .25, Math.PI - .25); ctx.stroke();
    ctx.font = '800 52px Vazirmatn, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Fake', 200, 184);
  }, true);
  box(root, 0xd9607a, .54, .016, .30, 0, 0, 0, .006);
  panel(root, fakePaint, .536, .296, 0, .009, 0).rotation.x = -Math.PI / 2;
  panel(root, fakePaint, .536, .296, 0, -.009, 0).rotation.x = Math.PI / 2;
}

function dollarBill(root) {
  dollarPaint ??= painted(200, 104, (ctx, w, h) => {
    ctx.fillStyle = '#7edaa7'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b9edc7'; ctx.fillRect(9, 8, w - 18, h - 16);
    ctx.strokeStyle = '#37765b'; ctx.lineWidth = 4; ctx.strokeRect(9, 8, w - 18, h - 16);
    ctx.fillStyle = '#659f7a'; ctx.beginPath(); ctx.ellipse(100, 52, 42, 35, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#163e31'; ctx.font = 'bold 56px Arial'; ctx.textAlign = 'center'; ctx.fillText('$', 100, 73);
    ctx.fillRect(23, 44, 31, 5); ctx.fillRect(145, 55, 31, 5);
  }, true);
  box(root, 0x6dac86, .49, .016, .269, 0, 0, 0, .006);
  panel(root, dollarPaint, .486, .266, 0, .009, 0).rotation.x = -Math.PI / 2;
  panel(root, dollarPaint, .486, .266, 0, -.009, 0).rotation.x = Math.PI / 2;
}

const propTemplates = new Map();

export function makeProp(parent, kind) {
  if (!propTemplates.has(kind)) propTemplates.set(kind, fuse(buildProp(new T.Group(), kind)));
  const prop = propTemplates.get(kind).clone();
  parent.add(prop);
  return prop;
}

function buildProp(parent, kind) {
  const root = group(parent);
  if (kind === 'cash-gun') {
    // The party gun's grip sits at the origin. Bills feed out of the slot along +z.
    box(root, brand.navy, .19, .40, .20, 0, -.05, -.04, .055).rotation.x = .18;
    box(root, brand.saffron, .21, .055, .23, 0, -.23, -.075, .021);
    box(root, brand.coral, .46, .38, .85, 0, .235, .23, .065);
    box(root, brand.navy, .50, .40, .11, 0, .235, .64, .035);
    box(root, brand.saffron, .48, .075, .79, 0, .40, .19, .032);
    box(root, brand.navy, .414, .064, .018, 0, .305, .70, .008);
    box(root, brand.cream, .39, .037, .59, 0, .454, .19, .014);
    for (let i = 0; i < 5; i++) {
      box(root, i % 2 ? 0x7edaa7 : 0x428665, .365, .018, .55, 0, .48 + i * .018, .18, .008);
    }
    const bill = makeProp(root, 'cash');
    bill.position.set(0, .566, .18);
    bill.scale.setScalar(1.09);
    bill.rotation.y = Math.PI / 2;
    const badge = painted(128, 128, ctx => {
      ctx.fillStyle = '#142339';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#ffbe2b';
      ctx.font = 'bold 108px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('$', 64, 101);
    }, true);
    for (const side of [-1, 1]) {
      panel(root, badge, .27, .27, side * .232, .218, .24).rotation.y = side * Math.PI / 2;
      for (const z of [-.09, .53]) box(root, brand.cream, .015, .18, .035, side * .23, .225, z, .006);
    }
  } else if (kind === 'bug') {
    ball(root, 0x513656, .22, .15, .30, 0, .19, -.033);
    ball(root, 0x8bb24e, .215, .137, .251, 0, .23, -.066);
    ball(root, 0x4c354d, .154, .13, .13, 0, .175, .201);
    for (const side of [-1, 1]) {
      ball(root, 0xffefb8, .059, .063, .041, side * .077, .212, .306);
      ball(root, 0x372438, .027, .034, .02, side * .077, .21, .338);
      for (let i = 0; i < 3; i++) {
        box(root, 0x58405b, .21, .036, .042, side * .235, .087, (i - 1) * .137, .016).rotation.y = side * (i - 1) * .51;
      }
    }
  } else if (kind === 'duck') {
    const duck = makeDuck(root);
    duck.root.scale.setScalar(.31);
  } else if (kind === 'cash') {
    dollarBill(root);
  } else if (kind === 'fake') {
    fakeBill(root);
  } else if (kind === 'gold') {
    box(root, 0xd49a40, .53, .15, .29, 0, 0, 0, .045);
    box(root, 0xffcf62, .44, .067, .243, 0, .067, 0, .025);
    box(root, 0xb4833b, .13, .012, .065, 0, .104, 0, .008);
  } else if (kind === 'tea') {
    mug(root, 0, -.105, 0, 0x79bcb4);
    root.scale.setScalar(1.55);
  } else if (kind === 'banana') {
    ball(root, 0xf8cd3f, .12, .085, .105, 0, .105, 0);
    for (let i = 0; i < 3; i++) {
      const flap = group(root);
      flap.rotation.y = i * Math.PI * 2 / 3;
      const curl = new T.CatmullRomCurve3([
        new T.Vector3(0, .115, .025), new T.Vector3(0, .035, .155),
        new T.Vector3(0, .06, .29), new T.Vector3(0, .135, .36),
      ]);
      const leaf = mesh(flap, new T.TubeGeometry(curl, 9, .066, 7, false), i % 2 ? 0xffd953 : 0xffc624, 0, 0, 0);
      leaf.scale.x = .82;
      ball(flap, 0x895c34, .027, .032, .026, 0, .138, .36);
    }
  } else if (kind === 'pizza') {
    // One slice, lying flat, tip towards -z.
    const wedge = (reach, width) => new T.Shape([[0, -.30], [width, reach], [-width, reach]].map(p => new T.Vector2(...p)));
    for (const [reach, width, height, color, y] of [[.16, .20, .045, 0xd99a55, -.03], [.14, .165, .03, 0xffc94a, .012]]) {
      const slab = mesh(root, new T.ExtrudeGeometry(wedge(reach, width), { depth: height, bevelEnabled: false }), color, 0, y + height, 0);
      slab.rotation.x = Math.PI / 2;
    }
    ball(root, 0xc98342, .215, .055, .058, 0, 0, .175);
    for (const [x, z] of [[-.06, .08], [.07, .04], [0, -.09]]) ball(root, 0xd8413b, .043, .014, .043, x, .045, z);
    for (const [x, z] of [[.01, .11], [-.01, -.01]]) ball(root, 0x4f9a4a, .035, .010, .017, x, .048, z);
    root.scale.setScalar(1.35);
  } else if (kind === 'tomato') {
    ball(root, 0xf24e4f, .191, .165, .187, 0, 0, 0);
    for (let i = 0; i < 4; i++) {
      const leaf = ball(root, 0x6aa24a, .034, .021, .084, 0, .158, 0);
      leaf.rotation.y = i * Math.PI / 4;
    }
  } else if (kind === 'sock') {
    // Worn, striped, and with a hole at the toe.
    box(root, 0xfffdf7, .17, .34, .15, 0, .10, -.10, .06);
    box(root, 0xfffdf7, .17, .16, .36, 0, -.10, .02, .07);
    for (const y of [.13, .21]) box(root, brand.coral, .178, .04, .158, 0, y, -.10, .015);
    ball(root, brand.turquoise, .088, .075, .085, 0, -.10, .16);
    ball(root, 0xe5a780, .035, .03, .03, .02, -.075, .235);
    for (const [x, y, z] of [[.09, .02, -.06], [-.09, -.10, .05]]) ball(root, 0x9cb85a, .02, .05, .045, x, y, z);
    root.scale.setScalar(1.25);
  } else if (kind === 'donut') {
    mesh(root, new T.TorusGeometry(.16, .085, 12, 24), 0xd99a55, 0, 0, 0);
    mesh(root, new T.TorusGeometry(.16, .078, 12, 24), brand.rose, 0, 0, .026);
    for (let i = 0; i < 10; i++) box(root, [brand.cream, brand.turquoise, brand.saffron][i % 3], .035, .014, .014, Math.cos(i * .63) * .16, Math.sin(i * .63) * .16, .103, .004).rotation.z = i * 1.9;
  } else if (kind === 'keyboard') {
    box(root, brand.navy, .74, .06, .28, 0, 0, 0, .025);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) box(root, row === 1 && i === 8 ? brand.coral : brand.cream, .058, .03, .058, -.30 + i * .075, .04, -.08 + row * .08, .01);
  } else if (kind === 'printer') {
    box(root, brand.cream, .98, .50, .72, 0, 0, 0, .09);
    box(root, palette.charcoal, .84, .12, .56, 0, .29, -.03, .04);
    box(root, palette.black, .70, .10, .06, 0, -.05, .345, .02);
    box(root, 0xffffff, .52, .02, .42, 0, -.07, .52, 0).rotation.x = .25;
    box(root, brand.turquoise, .20, .10, .03, -.28, .13, .36, .01);
    ball(root, brand.coral, .045, .045, .03, .34, .13, .36);
  } else if (kind === 'monitor') {
    box(root, palette.charcoal, 1.10, .70, .09, 0, .12, 0, .05);
    box(root, brand.turquoise, .98, .57, .02, 0, .13, .05, .01);
    for (let i = 0; i < 3; i++) box(root, brand.cream, .50 - i * .12, .045, .012, -.20 + i * -.03, .27 - i * .13, .064, .005);
    box(root, palette.steel, .11, .26, .07, 0, -.32, -.02, .02);
    box(root, palette.steel, .46, .05, .30, 0, -.45, 0, .02);
  } else if (kind === 'laptop') {
    box(root, palette.steel, .86, .06, .58, 0, -.12, .10, .025);
    box(root, palette.charcoal, .74, .02, .30, 0, -.085, .04, .008);
    const lid = group(root, 0, -.10, -.18);
    lid.rotation.x = -.32;
    box(lid, palette.steel, .86, .60, .05, 0, .30, 0, .025);
    box(lid, brand.cobalt, .76, .49, .02, 0, .31, .025, .01);
  } else if (kind === 'chair') {
    chair(root, 0, 0, 0, brand.coral).position.y = -.6;
  } else if (kind === 'shoe') {
    box(root, 0xf4dfb8, .228, .062, .476, 0, -.067, -.034, .033);
    box(root, 0x64518c, .216, .125, .442, 0, .011, -.025, .051);
    box(root, 0x8876ac, .18, .114, .225, 0, .082, -.105, .042);
    for (let i = 0; i < 3; i++) box(root, 0xf2d7b3, .129, .014, .026, 0, .103 - i * .017, i * .044 - .03, .006);
  } else {
    ball(root, 0xf2e4cf, .151, .109, .146, 0, 0, 0);
    for (let i = 0; i < 5; i++) {
      const fold = box(root, i % 2 ? 0xd9cbb8 : 0xfff1dc, .118, .143, .107,
        Math.cos(i * 2.4) * .082, Math.sin(i * 2.4) * .058, Math.sin(i * 1.7) * .069, .018);
      fold.rotation.set(i, i * .6, i * 1.8);
    }
  }
  return root;
}
