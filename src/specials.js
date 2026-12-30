import * as T from './deps/three/build/three.module.js';
import { ball, box, brand, cylinder, fuse, group, makeCharacter, material } from './office.js';

function part(parent, geometry, paint, x = 0, y = 0, z = 0) {
  const object = new T.Mesh(geometry, paint);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

// A horn or tail: overlapping balls that shrink along a curve.
function taper(parent, color, points, from, to, count = 18) {
  const curve = new T.CatmullRomCurve3(points.map(point => new T.Vector3(...point)));
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1), r = from + (to - from) * t, p = curve.getPoint(t);
    ball(parent, color, r, r, r, p.x, p.y, p.z);
  }
}

// Soheil's fire demon: over four metres of charred rock, horns, and flame. It faces +z.
export function makeDemon(scene) {
  const root = group(scene), body = group(root);
  const black = 0x1f1614, char = 0x3a241d, bone = 0xa08a6a;
  const ember = new T.MeshBasicMaterial({ color: 0xff5a14, toneMapped: false });
  const hot = new T.MeshBasicMaterial({ color: 0xffd23f, toneMapped: false });
  const glow = (parent, paint, w, h, d, x, y, z) => {
    const object = ball(parent, paint, w, h, d, x, y, z);
    object.castShadow = object.receiveShadow = false;
    return object;
  };
  ball(body, black, 1.0, .9, .72, 0, 2.1, 0);
  ball(body, char, 1.28, .88, .82, 0, 2.95, .02);
  glow(body, ember, .40, .46, .20, 0, 2.02, .60);
  glow(body, hot, .23, .29, .12, 0, 2.02, .72);
  // Molten cracks that follow the curve of the chest.
  const onChest = (x, y) => new T.Vector3(x, y, .05 + .82 * Math.sqrt(Math.max(0, 1 - (x / 1.28) ** 2 - ((y - 2.95) / .88) ** 2)));
  for (const line of [[[0, 2.45], [.08, 2.75], [-.06, 3.0], [.07, 3.35]], [[.08, 2.75], [.4, 2.88], [.55, 2.75], [.86, 2.92]],
    [[.05, 2.75], [-.36, 2.86], [-.52, 2.72], [-.86, 2.95]], [[-.05, 3.0], [-.4, 3.22], [-.7, 3.2]], [[-.03, 3.0], [.38, 3.25], [.72, 3.2]]]) {
    part(body, new T.TubeGeometry(new T.CatmullRomCurve3(line.map(([x, y]) => onChest(x, y)), false, 'catmullrom', .1), 18, .032, 6), ember);
  }
  const head = group(body, 0, 3.98, .52);
  ball(head, black, .56, .50, .56, 0, 0, 0);
  ball(head, char, .37, .25, .40, 0, -.08, .40);
  ball(head, black, .36, .13, .42, 0, -.50, .34);
  glow(head, ember, .30, .20, .30, 0, -.33, .40);
  glow(head, hot, .19, .12, .22, 0, -.34, .52);
  const spikeShape = new T.ConeGeometry(1, 1, 9);
  const spike = (parent, color, r, h, x, y, z, rx = 0, rz = 0) => {
    const object = part(parent, spikeShape, material(color), x, y, z);
    object.scale.set(r, h, r);
    object.rotation.set(rx, 0, rz);
    object.castShadow = true;
  };
  const arms = [], wings = [], flames = [];
  const flameShape = new T.ConeGeometry(1, 1, 7).translate(0, .5, 0);
  const flame = (parent, x, y, z, r, h, rx = 0, rz = 0) => {
    const object = part(parent, flameShape, flames.length % 3 ? ember : hot, x, y, z);
    object.rotation.set(rx, 0, rz);
    flames.push({ object, r, h, phase: flames.length * 1.9 });
  };
  const membrane = new T.MeshStandardMaterial({ color: 0x43170f, emissive: 0x4a1004, roughness: .8, side: T.DoubleSide });
  const wingShape = new T.Shape();
  wingShape.moveTo(0, 0); wingShape.quadraticCurveTo(.8, 1.9, 2.9, 2.2); wingShape.quadraticCurveTo(2.6, 1.3, 3.1, .5);
  wingShape.quadraticCurveTo(2.2, .7, 2.0, -.4); wingShape.quadraticCurveTo(1.3, .2, 1.0, -1.1); wingShape.quadraticCurveTo(.6, -.5, 0, -.7);
  const wingGeometry = new T.ShapeGeometry(wingShape, 10);
  for (const side of [-1, 1]) {
    ball(body, black, .44, .78, .47, side * .56, 1.10, 0);
    ball(body, char, .32, .62, .34, side * .62, .50, .10);
    ball(body, black, .38, .20, .50, side * .62, .17, .24);
    ball(body, char, .56, .50, .52, side * 1.26, 3.30, 0);
    for (let i = -1; i < 2; i++) spike(body, bone, .10, .48, side * (1.40 + i * .02), 3.80 - Math.abs(i) * .08, i * .26, i * .4, -side * .5);
    taper(head, bone, [[side * .36, .28, 0], [side * .98, .62, -.12], [side * 1.36, .34, .22], [side * 1.18, .06, .78]], .21, .03, 22);
    ball(head, black, .24, .09, .14, side * .24, .23, .46).rotation.z = side * .5;
    glow(head, hot, .16, .062, .06, side * .235, .10, .535).rotation.z = side * .48;
    for (const [x, h] of [[.10, .13], [.22, .20]]) {
      spike(head, 0xfff1d0, .04, h, side * x, -.24, .70 - x * .4, Math.PI);
      spike(head, 0xfff1d0, .035, h * .8, side * x, -.42, .70 - x * .4);
    }
    const arm = group(body, side * 1.36, 3.22, .05);
    ball(arm, black, .37, .64, .39, 0, -.50, 0);
    ball(arm, char, .35, .64, .37, 0, -1.34, .08);
    ball(arm, black, .34, .32, .34, 0, -1.98, .13);
    arms.push(arm);
    const wing = group(body, side * .5, 3.2, -.62);
    wing.scale.x = side;
    part(wing, wingGeometry, membrane).castShadow = true;
    for (const tip of [[2.9, 2.2], [3.1, .5], [2.0, -.4], [1.0, -1.1]]) {
      part(wing, new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(0, 0, .02), new T.Vector3(tip[0] * .45, tip[1] * .5 + .5, .1), new T.Vector3(...tip, .02)), 12, .045, 6), ember);
    }
    wings.push(wing);
    for (let i = 0; i < 3; i++) flame(body, side * (.62 + i * .30), 3.62 - i * .10, -.28, .19, .85, -.3, -side * (.18 + i * .16));
  }
  for (let i = -2; i < 3; i++) flame(head, i * .16, .36 - Math.abs(i) * .04, -.12, .17, .92 - Math.abs(i) * .14, -.35, -i * .2);
  for (let i = 0; i < 4; i++) flame(body, 0, 3.75 - i * .42, -.62 - i * .04, .24, .75, -.85);
  // Burning sword in one hand, burning whip in the other.
  const sword = group(arms[0], 0, -1.98, .13);
  sword.rotation.x = 1;
  const blade = new T.ConeGeometry(.30, 2.9, 4).rotateX(Math.PI / 2);
  part(sword, blade, ember, 0, 0, 1.7).scale.y = .5;
  part(sword, blade, hot, 0, 0, 1.6).scale.set(.55, .62, .92);
  ball(sword, bone, .42, .09, .10, 0, 0, .30);
  const lash = new T.CatmullRomCurve3([[0, -1.98, .2], [.35, -2.5, .9], [1.1, -2.2, 1.5], [1.9, -2.7, .8], [2.7, -2.3, 1.5]].map(p => new T.Vector3(...p)));
  part(arms[1], new T.TubeGeometry(lash, 40, .075, 7), ember);
  part(arms[1], new T.TubeGeometry(lash, 40, .036, 6), hot).position.y = .06;
  for (const arm of arms) fuse(arm);
  fuse(head);
  fuse(body, [head, ...arms, ...wings]);
  const smokePaint = new T.MeshBasicMaterial({ color: 0x140d0d, transparent: true, opacity: .34, depthWrite: false, toneMapped: false });
  const smoke = Array.from({ length: 9 }, () => glow(root, smokePaint, .6, .6, .6, 0, 0, 0));
  // The burning pit it climbs out of.
  const pit = group(scene);
  const disc = new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
  for (const [radius, paint, y] of [[2.15, new T.MeshBasicMaterial({ color: 0x1a0f0d }), .030], [1.9, ember, .034], [1.25, hot, .038]]) part(pit, disc, paint, 0, y, 0).scale.setScalar(radius);
  root.visible = pit.visible = false;
  const update = age => {
    for (const { object, r, h, phase } of flames) {
      const lick = .82 + .30 * Math.sin(age * 17 + phase) + .12 * Math.sin(age * 31 + phase * 2);
      object.scale.set(r * (1.1 - lick * .12), h * lick, r * (1.1 - lick * .12));
    }
    wings.forEach((wing, i) => { wing.rotation.y = (i ? 1 : -1) * (.22 + .20 * Math.sin(age * 5.2)); });
    smoke.forEach((puff, i) => {
      const t = (age * .55 + i / smoke.length) % 1, angle = i * 2.4 + age * .6;
      puff.position.set(Math.cos(angle) * (1.1 + t), .4 + t * 4.6, -.5 + Math.sin(angle) * .7);
      puff.scale.setScalar(.35 + t * .75);
      puff.visible = t < .93;
    });
  };
  return { root, pit, body, head, arms, update };
}

export function cursorShape() {
  const shape = new T.Shape();
  [[0, 0], [0, -1], [.24, -.78], [.41, -1.16], [.59, -1.08], [.43, -.71], [.74, -.70]].forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y));
  return shape;
}

function sticker(width, height, scale, order, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(new T.PlaneGeometry(width * scale, height * scale),
    new T.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  mesh.renderOrder = order;
  return mesh;
}

function pill(ctx, text, fill, x, y, size) {
  ctx.font = `800 ${size}px Vazirmatn, sans-serif`;
  const width = ctx.measureText(text).width + size;
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, width, size * 1.55, size * .45); ctx.fill();
  ctx.fillStyle = '#142339';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + size / 2, y + size * .82);
}

// The designers' giant cursor and selection box. Both always face the camera.
export function makeDragTools(scene, names) {
  const cursor = group(scene), frame = group(scene);
  const pointers = Object.fromEntries(names.map(name => {
    const pointer = sticker(640, 420, .0052, 32, ctx => {
      ctx.save();
      ctx.translate(24, 24);
      ctx.beginPath();
      cursorShape().getPoints().forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p.x * 200, -p.y * 200));
      ctx.closePath();
      ctx.lineJoin = 'round';
      ctx.lineWidth = 34; ctx.strokeStyle = '#142339'; ctx.stroke();
      ctx.lineWidth = 16; ctx.strokeStyle = '#fffdf7'; ctx.stroke();
      ctx.fillStyle = '#ff8aa0'; ctx.fill();
      ctx.restore();
      pill(ctx, name, '#ff8aa0', 170, 262, 76);
    });
    pointer.position.set((320 - 24) * .0052, -(210 - 24) * .0052, 0);
    cursor.add(pointer);
    return [name, pointer];
  }));
  const paint = color => new T.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const line = paint(brand.turquoise), white = paint(0xffffff), plane = new T.PlaneGeometry(1, 1);
  const w = 1.5, h = 2.35;
  const bar = (colour, order, sx, sy, x, y) => {
    const object = part(frame, plane, colour, x, y, 0);
    object.scale.set(sx, sy, 1);
    object.renderOrder = order;
  };
  for (const side of [-1, 1]) {
    bar(line, 28, w, .05, 0, side * h / 2);
    bar(line, 28, .05, h, side * w / 2, 0);
  }
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) {
    if (!x && !y) continue;
    bar(line, 29, .21, .21, x * w / 2, y * h / 2);
    bar(white, 30, .13, .13, x * w / 2, y * h / 2);
  }
  const sizes = ['100%', '50%'].map(text => {
    const label = sticker(220, 90, .0052, 31, ctx => {
      ctx.font = '800 54px Vazirmatn, sans-serif';
      pill(ctx, text, '#0fb2c0', (220 - ctx.measureText(text).width - 54) / 2, 3, 54);
    });
    scene.add(label);
    label.visible = false;
    return label;
  });
  cursor.visible = frame.visible = false;
  return { cursor, frame, pointers, sizes, hide() { for (const item of [cursor, frame, ...sizes]) item.visible = false; } };
}

// Coins and fresh bills thrown out of one point, each on its own ballistic arc.
export function makeMoneyBurst(scene) {
  const count = 150, shards = 60;
  const coins = new T.InstancedMesh(new T.CylinderGeometry(.19, .19, .055, 16), new T.MeshStandardMaterial({ color: 0xffc933, roughness: .3, metalness: .25, emissive: 0x6b4300 }), count);
  const pieces = new T.InstancedMesh(new T.PlaneGeometry(.52, .28).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0xff8aa0, roughness: .6, side: T.DoubleSide }), shards);
  const seeds = Array.from({ length: count + shards }, (_, i) => ({ angle: i * 2.399, out: 1.2 + Math.random() * 6.6, up: 5 + Math.random() * 7.5, spin: 4 + Math.random() * 9 }));
  const matrix = new T.Matrix4(), turn = new T.Quaternion(), euler = new T.Euler(), size = new T.Vector3(), spot = new T.Vector3();
  for (const mesh of [coins, pieces]) {
    mesh.frustumCulled = mesh.visible = false;
    scene.add(mesh);
  }
  // Age counts from the burst. A negative age hides everything.
  return (x, z, age, fade = 1) => {
    coins.visible = pieces.visible = age >= 0;
    if (age < 0) return;
    seeds.forEach(({ angle, out, up, spin }, i) => {
      const flight = Math.min(age, (up + Math.sqrt(up * up + 2 * 15 * 1.4)) / 15);
      spot.set(x + Math.cos(angle) * out * flight, Math.max(.05, 1.4 + up * flight - 7.5 * flight * flight), z + Math.sin(angle) * out * flight);
      euler.set(flight * spin, angle, flight < age ? 0 : flight * spin * .6);
      if (flight < age) euler.x = 0;
      matrix.compose(spot, turn.setFromEuler(euler), size.setScalar(Math.max(.001, fade)));
      if (i < count) coins.setMatrixAt(i, matrix);
      else pieces.setMatrixAt(i - count, matrix);
    });
    coins.instanceMatrix.needsUpdate = pieces.instanceMatrix.needsUpdate = true;
  };
}

// Mahsa's phone: the shop before and after one tap.
export function makePhone(scene) {
  const root = group(scene);
  const screens = [['Buy now', '#ffbe2b', 'Cart: 47 items'], ['On its way!', '#0fb2c0', 'Arriving in 1 second']].map(([label, color, note]) => {
    const screen = sticker(380, 520, .0046, 34, ctx => {
      ctx.fillStyle = '#fffdf7';
      ctx.beginPath(); ctx.roundRect(0, 0, 380, 520, 64); ctx.fill();
      ctx.fillStyle = '#142339';
      ctx.beginPath(); ctx.roundRect(12, 12, 356, 496, 54); ctx.fill();
      ctx.fillStyle = '#c98d4e';
      ctx.beginPath(); ctx.roundRect(110, 74, 160, 140, 16); ctx.fill();
      ctx.fillStyle = '#0fb2c0';
      ctx.fillRect(174, 74, 32, 140);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 32px Vazirmatn, sans-serif';
      ctx.fillStyle = '#fffdf7';
      ctx.fillText(note, 190, 276);
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.roundRect(42, 336, 296, 104, 32); ctx.fill();
      ctx.font = '800 48px Vazirmatn, sans-serif';
      ctx.fillStyle = '#142339';
      ctx.fillText(label, 190, 391);
    });
    root.add(screen);
    return screen;
  });
  root.visible = false;
  return { root, screens };
}

export function makeParcel(parent) {
  const root = group(parent);
  const w = .52 + Math.random() * .2, h = .40 + Math.random() * .16, d = .46 + Math.random() * .12;
  part(root, new T.BoxGeometry(w, h, d), material(0xc98d4e), 0, h / 2, 0);
  part(root, new T.BoxGeometry(w * .22, h + .012, d + .012), material(brand.turquoise), 0, h / 2, 0);
  part(root, new T.BoxGeometry(w * .3, .02, d * .34), material(0xfffdf7), w * .28, h + .004, d * .2);
  return fuse(root);
}

// The delivery truck. It drives towards -x.
export function makeTruck(scene) {
  const root = group(scene), body = group(root);
  const block = (color, w, h, d, x, y, z = 0) => {
    const object = part(body, new T.BoxGeometry(w, h, d), material(color), x, y, z);
    object.castShadow = true;
    return object;
  };
  block(brand.turquoise, 3.5, 2.25, 1.95, 1.05, 1.80);
  block(0xfffdf7, 3.54, .34, 1.99, 1.05, 1.02);
  block(brand.navy, 5.1, .22, 1.7, .25, .58);
  block(0xffbe2b, 1.35, 1.05, 1.85, -1.55, 1.18);
  block(0xffbe2b, 1.0, .80, 1.78, -1.36, 2.05);
  block(0x9fe6ee, .06, .60, 1.50, -1.88, 2.05);
  block(brand.navy, .16, .26, 1.95, -2.28, .66);
  for (const side of [-1, 1]) {
    block(0x9fe6ee, .62, .50, .04, -1.40, 2.08, side * .90);
    ball(body, 0xfff3b0, .08, .17, .17, -2.24, 1.12, side * .62);
    // Cheerful headlight eyes sell the panic braking.
    ball(body, brand.navy, .05, .08, .08, -2.31, 1.12, side * .60);
  }
  fuse(body);
  const sign = side => {
    const canvas = document.createElement('canvas');
    canvas.width = 768; canvas.height = 300;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0fb2c0';
    ctx.fillRect(0, 0, 768, 300);
    ctx.fillStyle = '#142339';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 118px Vazirmatn, sans-serif';
    ctx.fillText('Too fast', 384, 104);
    ctx.font = '700 84px Vazirmatn, sans-serif';
    ctx.fillStyle = '#fffdf7';
    ctx.fillText('delivery', 384, 214);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const panel = part(body, new T.PlaneGeometry(3.1, 1.21), new T.MeshBasicMaterial({ map }), 1.05, 2.10, side * .985);
    if (side < 0) panel.rotation.y = Math.PI;
  };
  sign(1);
  sign(-1);
  const wheels = [];
  for (const x of [-1.5, .55, 1.95]) for (const side of [-1, 1]) {
    const wheel = group(root, x, .44, side * .88);
    const tyre = part(wheel, new T.CylinderGeometry(.44, .44, .30, 22), material(0x1d232e));
    const hub = part(wheel, new T.BoxGeometry(.34, .32, .12), material(0xfffdf7));
    tyre.rotation.x = hub.rotation.x = Math.PI / 2;
    fuse(wheel);
    wheels.push(wheel);
  }
  root.visible = false;
  return { root, body, wheels };
}

// Naser's battle cry, stretched one step at a time, plus steam for both ears.
export function makeRage(scene) {
  const root = group(scene);
  const words = ['Hiii', 'Hiiiiiii', 'Hiiiiiiiiish', 'Hiiiiiiiiishhhhhh!'].map(text => {
    const word = sticker(1100, 200, .0056, 36, ctx => {
      ctx.font = '800 116px Vazirmatn, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 30; ctx.strokeStyle = '#142339'; ctx.strokeText(text, 550, 104);
      ctx.fillStyle = '#ff5a54'; ctx.fillText(text, 550, 104);
    });
    root.add(word);
    return word;
  });
  const paint = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85, depthWrite: false, toneMapped: false });
  const steam = Array.from({ length: 12 }, () => {
    const puff = ball(scene, paint, .1, .1, .1, 0, 0, 0);
    puff.castShadow = puff.receiveShadow = puff.visible = false;
    return puff;
  });
  root.visible = false;
  return { root, words, steam };
}

// Mahsa's test report. Each check gets its verdict one at a time.
export function makeChecklist(scene) {
  const root = group(scene);
  const checks = [['Can walk', true], ['Can talk', true], ['Fixes own bugs', false]];
  const screens = [0, 1, 2, 3].map(done => {
    const screen = sticker(600, 400, .0056, 34, ctx => {
      ctx.fillStyle = '#ffbe2b';
      ctx.beginPath(); ctx.roundRect(0, 0, 600, 400, 48); ctx.fill();
      ctx.fillStyle = '#fffdf7';
      ctx.beginPath(); ctx.roundRect(10, 10, 580, 380, 40); ctx.fill();
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#142339';
      ctx.font = '800 48px Vazirmatn, sans-serif';
      ctx.fillText('Testing: CTO', 44, 66);
      ctx.font = '600 44px Vazirmatn, sans-serif';
      ctx.lineWidth = 12;
      ctx.lineCap = ctx.lineJoin = 'round';
      checks.forEach(([text, pass], i) => {
        const y = 158 + i * 84;
        ctx.fillStyle = '#142339';
        ctx.fillText(text, 128, y);
        ctx.strokeStyle = i >= done ? '#e7e3d6' : pass ? '#1e6f5c' : '#ff5a54';
        ctx.beginPath();
        if (i >= done) ctx.arc(74, y - 2, 17, 0, 7);
        else if (pass) { ctx.moveTo(54, y); ctx.lineTo(70, y + 16); ctx.lineTo(98, y - 20); }
        else { ctx.moveTo(56, y - 20); ctx.lineTo(94, y + 18); ctx.moveTo(94, y - 20); ctx.lineTo(56, y + 18); }
        ctx.stroke();
      });
    });
    root.add(screen);
    return screen;
  });
  root.visible = false;
  return { root, screens };
}

// A rubber stamp the size of a desk, and the mark it leaves on the floor.
export function makeStamp(scene) {
  const root = group(scene);
  const add = (geometry, color, y) => { part(root, geometry, material(color), 0, y, 0).castShadow = true; };
  add(new T.BoxGeometry(3.1, .22, 2.7), 0xd8413b, .11);
  add(new T.BoxGeometry(3.3, .55, 2.9), 0xc98d4e, .49);
  add(new T.BoxGeometry(2.7, .20, 2.3), 0xa76f38, .86);
  add(new T.CylinderGeometry(.34, .58, 1.5, 22), 0xc98d4e, 1.70);
  add(new T.SphereGeometry(.72, 24, 18), 0xd8413b, 2.75);
  fuse(root);
  const canvas = document.createElement('canvas');
  canvas.width = 640; canvas.height = 560;
  const ctx = canvas.getContext('2d');
  ctx.strokeStyle = ctx.fillStyle = '#d8413b';
  ctx.lineWidth = 24;
  ctx.beginPath(); ctx.roundRect(24, 24, 592, 512, 54); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 176px Vazirmatn, sans-serif';
  ctx.fillText('Failed', 320, 420);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mark = part(scene, new T.PlaneGeometry(3.1, 2.7), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  mark.rotation.order = 'YXZ';
  root.visible = mark.visible = false;
  return { root, mark };
}

// Neli's tabby faces +z. Its shoulders, hips, head, and tail remain articulated.
export function makeTabby(scene) {
  const root = group(scene), body = group(root);
  const gold = 0xe9a33b, stripe = 0x965020, cream = 0xffe6ae, dark = 0x482623;
  ball(body, gold, .57, .54, 1.02, 0, 1.02, -.22);
  ball(body, cream, .43, .43, .55, 0, .98, .36);
  for (const z of [-.73, -.39, -.05]) {
    const band = ball(body, stripe, .55 * Math.sqrt(1 - ((z + .22) / 1.02) ** 2), .51, .10, 0, 1.07, z);
    band.rotation.x = -.35;
  }
  const head = group(body, 0, 1.43, .59);
  ball(head, gold, .62, .52, .55, 0, .16, 0);
  ball(head, cream, .29, .15, .16, 0, -.05, .43);
  ball(head, dark, .095, .061, .07, 0, .12, .59);
  const ear = new T.ConeGeometry(.255, .59, 4);
  const forelegs = [], hindlegs = [];
  for (const side of [-1, 1]) {
    const outer = part(head, ear, material(gold), side * .41, .61, -.07);
    outer.rotation.z = -side * .23;
    const inner = part(head, ear, material(0xc87861), side * .42, .62, .032);
    inner.rotation.z = outer.rotation.z;
    inner.scale.set(.61, .68, .68);
    ball(head, stripe, .08, .133, .075, side * .13, .50, .26).rotation.z = side * -.25;
    ball(head, cream, .17, .125, .13, side * .13, .058, .47);
    ball(head, dark, .102, .129, .049, side * .255, .258, .464).rotation.y = side * .24;
    ball(head, 0x8ab433, .069, .101, .025, side * .255, .255, .500);
    ball(head, dark, .023, .087, .016, side * .255, .255, .523);
    ball(head, 0xffffff, .020, .025, .014, side * .255 - .016, .296, .528);
    for (const line of [-1, 0, 1]) {
      ball(head, dark, .215, .012, .012, side * .43, .064 + line * .053, .428).rotation.z = side * line * .18;
    }
    const front = group(body, side * .38, 1.04, .50);
    ball(front, gold, .19, .45, .19, 0, -.40, .045);
    ball(front, stripe, .18, .12, .18, 0, -.42, .052);
    ball(front, cream, .22, .14, .26, 0, -.89, .125);
    const claws = group(front, 0, -.9, .34);
    const claw = new T.ConeGeometry(.041, .17, 8);
    for (const toe of [-1, 0, 1]) part(claws, claw, material(0xfff7dc), toe * .105, 0, 0).rotation.x = Math.PI / 2;
    forelegs.push({ front, claws });
    const hind = group(body, side * .40, 1.01, -.83);
    ball(hind, gold, .26, .48, .34, 0, -.27, 0);
    ball(hind, cream, .22, .15, .25, 0, -.86, .14);
    hindlegs.push(hind);
    fuse(front, [claws]);
    fuse(claws);
    fuse(hind);
  }
  const tail = group(body, 0, 1.10, -1.02);
  taper(tail, gold, [[0, 0, 0], [0, .28, -.41], [.09, .72, -.71], [.30, 1.07, -.78], [.51, 1.23, -.75]], .163, .075, 24);
  ball(tail, stripe, .095, .093, .09, .53, 1.25, -.75);
  fuse(head);
  fuse(tail);
  fuse(body, [head, tail, ...forelegs.map(({ front }) => front), ...hindlegs]);
  root.visible = false;
  return { root, body, head, forelegs, hindlegs, tail };
}

export function makeClawStreaks(scene) {
  const root = group(scene);
  const paint = new T.MeshBasicMaterial({ color: 0xffdd85, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  for (const offset of [-.18, 0, .18]) {
    const curve = new T.QuadraticBezierCurve3(
      new T.Vector3(-.60, .46 + offset, 0), new T.Vector3(.08, .36 + offset, 0), new T.Vector3(.58, -.35 + offset, 0));
    part(root, new T.TubeGeometry(curve, 14, .041, 6), paint).renderOrder = 20;
  }
  root.visible = false;
  return { root, paint };
}

// Mahshid's earthquake: cracks that tear outwards from one point, and rubble that drops from above.
export function makeQuake(scene) {
  const dark = new T.MeshBasicMaterial({ color: 0x2a1a14, transparent: true, side: T.DoubleSide, depthWrite: false });
  const glow = new T.MeshBasicMaterial({ color: brand.coral, transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false });
  const inRoom = (x, z) => x > -7.95 && x < 8.1 && z > -5.35 && z < 5.6;
  let cracks = [];
  const ribbon = (points, width, paint, y) => {
    const spots = [];
    points.forEach((p, i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
      const dx = b.x - a.x, dz = b.z - a.z, size = Math.hypot(dx, dz) || 1;
      const half = width * (1 - i / (points.length - 1)) ** .7 * (.75 + .25 * ((i * 7) % 3)) / 2;
      spots.push(p.x - dz / size * half, y, p.z + dx / size * half, p.x + dz / size * half, y, p.z - dx / size * half);
    });
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(spots, 3));
    geometry.setIndex(points.slice(1).flatMap((_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]));
    const crack = new T.Mesh(geometry, paint);
    crack.frustumCulled = false;
    scene.add(crack);
    return crack;
  };
  const tear = (x, z, heading, length, width, delay, depth = 0) => {
    const points = [new T.Vector3(x, 0, z)];
    let angle = heading;
    for (let walked = 0; walked < length; walked += .38) {
      angle = heading + (points.length % 2 ? 1 : -1) * (.35 + Math.random() * .45);
      x += Math.cos(angle) * .38; z += Math.sin(angle) * .38;
      if (!inRoom(x, z)) break;
      points.push(new T.Vector3(x, 0, z));
    }
    if (points.length < 3) return;
    for (const [size, paint, y] of [[width, dark, .016], [width * .38, glow, .019]]) cracks.push({ mesh: ribbon(points, size, paint, y), delay, steps: points.length - 1 });
    if (depth < 2) for (let i = 3; i < points.length - 2; i += 4) {
      tear(points[i].x, points[i].z, heading + (Math.random() < .5 ? -1 : 1) * (.7 + Math.random() * .5), length * .32, width * .55, delay + i * .03, depth + 1);
    }
  };
  const count = 90;
  const rubble = new T.InstancedMesh(new T.DodecahedronGeometry(.12), new T.MeshStandardMaterial({ roughness: .9 }), count);
  const colors = [0xfbf1dd, 0xe7d9bd, 0xc9b48f, brand.turquoise].map(color => new T.Color(color));
  const seeds = Array.from({ length: count }, (_, i) => {
    rubble.setColorAt(i, colors[i % 9 === 0 ? 3 : i % 3]);
    return { x: -7.6 + Math.random() * 15.3, z: -5 + Math.random() * 10.2, delay: Math.random() * 1.9, size: .5 + Math.random() * 1.3, spin: 3 + Math.random() * 9 };
  });
  rubble.castShadow = true;
  rubble.frustumCulled = rubble.visible = false;
  scene.add(rubble);
  const pose = new T.Object3D();
  return {
    clear() {
      for (const { mesh } of cracks) { scene.remove(mesh); mesh.geometry.dispose(); }
      cracks = [];
      rubble.visible = false;
    },
    start(x, z) {
      this.clear();
      const first = Math.random() * 6;
      for (let i = 0; i < 7; i++) tear(x, z, first + i * Math.PI * 2 / 7, 13, .34, 0);
    },
    // Age counts from the impact.
    draw(age, fade = 1) {
      dark.opacity = .88 * fade;
      glow.opacity = fade * (.55 + .35 * Math.sin(age * 9));
      for (const { mesh, delay, steps } of cracks) {
        const grown = Math.floor((age - delay) / .028);
        mesh.visible = grown > 0;
        mesh.geometry.setDrawRange(0, Math.min(steps, Math.max(0, grown)) * 6);
      }
      rubble.visible = age >= 0 && fade > 0;
      if (!rubble.visible) return;
      seeds.forEach(({ x, z, delay, size, spin }, i) => {
        const local = age - .08 - delay, drop = .72;
        const after = local - drop;
        const y = after < 0 ? 7 * (1 - (Math.max(0, local) / drop) ** 2) : Math.max(0, Math.abs(Math.sin(after * 9)) * .5 * Math.exp(-after * 5));
        pose.position.set(x + Math.max(0, Math.min(after, .5)) * Math.cos(i * 2.4) * .7, .07 + y, z + Math.max(0, Math.min(after, .5)) * Math.sin(i * 2.4) * .7);
        const turn = spin * Math.min(Math.max(0, local), drop + .5);
        pose.rotation.set(turn, i, turn * .7);
        pose.scale.setScalar(local > 0 ? size * fade : .001);
        pose.updateMatrix();
        rubble.setMatrixAt(i, pose.matrix);
      });
      rubble.instanceMatrix.needsUpdate = true;
    },
  };
}

// Naghme's cookie banner, before and after the click.
export function makeCookieBanner(scene) {
  const root = group(scene);
  const screens = [false, true].map(accepted => {
    const screen = sticker(820, 420, .0050, 34, ctx => {
      ctx.fillStyle = '#ffbe2b';
      ctx.beginPath(); ctx.roundRect(0, 0, 820, 420, 48); ctx.fill();
      ctx.fillStyle = '#fffdf7';
      ctx.beginPath(); ctx.roundRect(10, 10, 800, 400, 40); ctx.fill();
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#142339';
      ctx.font = '800 62px Vazirmatn, sans-serif';
      ctx.fillText(accepted ? 'Cookies accepted!' : 'We value your cookies', 48, 84);
      ctx.font = '500 38px Vazirmatn, sans-serif';
      ctx.fillStyle = '#1f3247';
      ctx.fillText(accepted ? 'All of them. Right now.' : 'This office uses 1,482 cookies.', 48, 162);
      ctx.fillStyle = accepted ? '#7fdbe0' : '#0fb2c0';
      ctx.beginPath(); ctx.roundRect(48, 226, 440, 132, 34); ctx.fill();
      ctx.fillStyle = '#142339';
      ctx.font = '800 58px Vazirmatn, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Accept all', 268, 294);
      ctx.font = '500 26px Vazirmatn, sans-serif';
      ctx.fillStyle = '#8a9bb0';
      ctx.fillText('Reject (page 9)', 640, 330);
    });
    root.add(screen);
    return screen;
  });
  root.visible = false;
  return { root, screens };
}

// A chocolate chip cookie that rolls along +z on its edge. The eyes stay level while it turns.
export function makeCookie(scene) {
  const root = group(scene), wheel = group(root, 0, 1, 0), eyes = group(root, 0, 1, 0);
  const dough = part(wheel, new T.CylinderGeometry(1, 1, .34, 30), material(0xd99a55));
  const rim = part(wheel, new T.TorusGeometry(.93, .17, 10, 30), material(0xc98342));
  dough.rotation.z = Math.PI / 2;
  rim.rotation.y = Math.PI / 2;
  for (let i = 0; i < 15; i++) {
    const angle = i * 2.399, out = .22 + .62 * Math.sqrt((i + .5) / 15);
    for (const side of [-1, 1]) ball(wheel, i % 4 ? 0x4a2a1c : 0x6b3a24, .07, .12, .12, side * .19, Math.sin(angle) * out, Math.cos(angle) * out);
  }
  fuse(wheel);
  for (const side of [-1, 1]) {
    for (const z of [-.27, .27]) {
      ball(eyes, 0xffffff, .10, .25, .22, side * .24, .22, z);
      ball(eyes, 0x142339, .06, .12, .11, side * .32, .20, z + .07);
    }
    ball(eyes, 0x7a2738, .05, .09, .26, side * .22, -.28, .02);
  }
  fuse(eyes);
  root.rotation.order = 'YXZ';
  root.visible = false;
  return { root, wheel, eyes };
}

export function makeCrumb(parent) {
  const root = group(parent);
  ball(root, 0xd99a55, .24, .11, .20, 0, .13, 0);
  ball(root, 0xc98342, .13, .09, .13, .15, .12, .10);
  for (const [x, z] of [[-.09, .05], [.07, -.08], [.12, .08]]) ball(root, 0x4a2a1c, .05, .045, .05, x, .22, z);
  return fuse(root);
}

// The karaoke set: disco ball, moving light pools, a microphone, and the lyrics.
export function makeDisco(scene) {
  const ball3d = group(scene);
  const mirror = part(ball3d, new T.SphereGeometry(.95, 18, 12), new T.MeshStandardMaterial({ color: 0xe7f7f6, roughness: .12, metalness: .75, flatShading: true, emissive: 0x35526b }));
  part(ball3d, new T.CylinderGeometry(.035, .035, 9, 8), material(brand.navy), 0, 5.3, 0);
  part(ball3d, new T.CylinderGeometry(.20, .26, .20, 16), material(brand.saffron), 0, .98, 0);
  const colors = [brand.turquoise, brand.rose, brand.saffron, 0xa88bf0, brand.coral, 0x7dcdb2];
  const pools = Array.from({ length: 14 }, (_, i) => {
    const pool = part(scene, new T.CircleGeometry(1, 28), new T.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    pool.rotation.x = -Math.PI / 2;
    pool.visible = false;
    return pool;
  });
  const mic = group(scene);
  part(mic, new T.CylinderGeometry(.06, .045, .42, 14), material(brand.navy), 0, -.2, 0);
  ball(mic, 0xc9d3de, .13, .14, .13, 0, .08, 0);
  part(mic, new T.TorusGeometry(.115, .022, 8, 20), material(brand.saffron), 0, .02, 0).rotation.x = Math.PI / 2;
  fuse(mic);
  const lyrics = ['It’s Friday night', 'and nobody deploys!'].map(text => {
    const line = sticker(1040, 170, .0062, 34, ctx => {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 104px Vazirmatn, sans-serif';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 26; ctx.strokeStyle = '#142339'; ctx.strokeText(text, 520, 88);
      ctx.fillStyle = '#ffbe2b'; ctx.fillText(text, 520, 88);
    });
    line.visible = false;
    scene.add(line);
    return line;
  });
  ball3d.visible = mic.visible = false;
  return {
    ball: ball3d, mic, lyrics,
    // `amount` fades the lights, `clock` moves them, and `beat` is 1 right on the beat.
    // The first light stays on `star`, so the beat is easy to see while playing.
    draw(amount, clock, beat, x, z, star) {
      ball3d.visible = amount > .01;
      ball3d.position.set(x, 5.9 + 7 * (1 - amount), z);
      mirror.rotation.y = clock * 1.3;
      pools.forEach((pool, i) => {
        pool.visible = amount > .01;
        pool.material.opacity = amount * (.40 + .32 * beat);
        pool.position.set(T.MathUtils.clamp(Math.sin(clock * .7 + i * 1.7) * 7.2, -7, 7), .03 + i * .002, Math.cos(clock * .55 + i * 2.6) * 4.5);
        pool.scale.setScalar(.75 + (i % 4) * .22 + .18 * beat);
        if (i || !star) return;
        pool.material.color.setHex(brand.saffron);
        pool.material.opacity = amount * (.45 + .5 * beat);
        pool.position.set(star.x, .062, star.z);
        pool.scale.setScalar(.85 + .65 * beat);
      });
    },
  };
}

// A swarm of bats. Every bat is one instance of a body, two wings, and a pair of eyes.
export function makeBats(scene, count = 80) {
  const wing = new T.Shape();
  wing.moveTo(0, .16);
  wing.quadraticCurveTo(.45, .62, 1.25, .42);
  wing.quadraticCurveTo(1.02, .16, 1.04, -.14);
  wing.quadraticCurveTo(.80, .06, .64, -.24);
  wing.quadraticCurveTo(.46, .02, .24, -.26);
  wing.quadraticCurveTo(.10, -.16, 0, -.18);
  const skin = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .75, side: T.DoubleSide, emissive: 0x0c0718 });
  const flat = new T.ShapeGeometry(wing, 8).rotateX(-Math.PI / 2);
  const mirrored = flat.clone().scale(-1, 1, 1);
  const make = (geometry, paint, total = count) => {
    const mesh = new T.InstancedMesh(geometry, paint, total);
    mesh.frustumCulled = mesh.visible = false;
    scene.add(mesh);
    return mesh;
  };
  const wings = [make(flat, skin), make(mirrored, skin)];
  const bodies = make(new T.SphereGeometry(.20, 12, 9).scale(1, .95, 1.5), skin);
  const ears = make(new T.ConeGeometry(.08, .24, 6), skin, count * 2);
  const eyes = make(new T.SphereGeometry(.05, 14, 10), new T.MeshBasicMaterial({ color: brand.coral, toneMapped: false }), count * 2);
  const all = [...wings, bodies, ears, eyes];
  // Neighbours get different shades, so a crowd of bats never melts into one shape.
  const shades = [0x1b1430, 0x3a2a68, 0x261b47, 0x4b3a86, 0x120d22].map(shade => new T.Color(shade));
  for (let i = 0; i < count; i++) {
    const shade = shades[i % shades.length];
    for (const mesh of [...wings, bodies]) mesh.setColorAt(i, shade);
    for (const side of [0, 1]) ears.setColorAt(i * 2 + side, shade);
  }
  const bat = new T.Object3D(), local = new T.Matrix4(), turn = new T.Matrix4();
  return {
    count,
    hide() { for (const mesh of all) mesh.visible = false; },
    // `place(object, i)` positions one bat and returns its flap phase.
    draw(place) {
      for (const mesh of all) mesh.visible = true;
      for (let i = 0; i < count; i++) {
        const flap = Math.sin(place(bat, i)) * .85;
        bat.updateMatrix();
        wings.forEach((mesh, side) => mesh.setMatrixAt(i, turn.multiplyMatrices(bat.matrix, local.makeRotationZ(side ? -flap : flap))));
        bodies.setMatrixAt(i, bat.matrix);
        for (const side of [0, 1]) {
          const x = side ? .09 : -.09;
          ears.setMatrixAt(i * 2 + side, turn.multiplyMatrices(bat.matrix, local.makeTranslation(x, .22, .16)));
          eyes.setMatrixAt(i * 2 + side, turn.multiplyMatrices(bat.matrix, local.makeTranslation(x * .9, .07, .28)));
        }
      }
      for (const mesh of all) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

function heartPath(ctx, x, y, size) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * .9);
  ctx.bezierCurveTo(x - size * 1.7, y - size * .1, x - size * .9, y - size * 1.2, x, y - size * .35);
  ctx.bezierCurveTo(x + size * .9, y - size * 1.2, x + size * 1.7, y - size * .1, x, y + size * .9);
}

// Aidin's phone, while calling and once the boyfriend has answered.
export function makeCallPhone(scene) {
  const root = group(scene);
  const screens = [['My love', 'Calling…', '#ff8aa0'], ['On my way!', 'In my plane', '#0fb2c0']].map(([title, note, color]) => {
    const screen = sticker(380, 520, .0046, 34, ctx => {
      ctx.fillStyle = '#fffdf7';
      ctx.beginPath(); ctx.roundRect(0, 0, 380, 520, 64); ctx.fill();
      ctx.fillStyle = '#142339';
      ctx.beginPath(); ctx.roundRect(12, 12, 356, 496, 54); ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(190, 164, 96, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff5a54';
      heartPath(ctx, 190, 166, 52); ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fffdf7';
      ctx.font = '800 58px Vazirmatn, sans-serif';
      ctx.fillText(title, 190, 326);
      ctx.font = '500 36px Vazirmatn, sans-serif';
      ctx.fillText(note, 190, 396);
    });
    root.add(screen);
    return screen;
  });
  root.visible = false;
  return { root, screens };
}

// Hearts that always face the camera.
export function makeHearts(scene, count = 14) {
  return Array.from({ length: count }, (_, i) => {
    const heart = sticker(128, 128, .0052, 33, ctx => {
      heartPath(ctx, 64, 66, 40);
      ctx.lineJoin = 'round';
      ctx.lineWidth = 12; ctx.strokeStyle = '#fffdf7'; ctx.stroke();
      ctx.fillStyle = i % 3 ? '#ff5a54' : '#ff8aa0'; ctx.fill();
    });
    heart.visible = false;
    scene.add(heart);
    return heart;
  });
}

// The boyfriend's little propeller plane. The nose points along +z, and a banner follows behind.
export function makePlane(scene) {
  const root = group(scene), body = group(root);
  const block = (parent, color, w, h, d, x, y, z) => {
    const object = part(parent, new T.BoxGeometry(w, h, d), material(color), x, y, z);
    object.castShadow = true;
    return object;
  };
  ball(body, brand.coral, .78, .72, 2.0, 0, 0, 0);
  ball(body, 0xfffdf7, .70, .50, 1.72, 0, -.27, .06);
  ball(body, 0xffbe2b, .52, .52, .42, 0, 0, 1.72);
  ball(body, brand.navy, .52, .14, .60, 0, .60, -.10);
  for (const y of [-.20, 1.28]) {
    block(body, 0xfffdf7, 5.0, .12, .98, 0, y, .55);
    for (const side of [-1, 1]) block(body, brand.turquoise, .70, .13, 1.0, side * 2.16, y, .55);
  }
  for (const side of [-1, 1]) {
    for (const z of [.24, .86]) block(body, brand.navy, .07, 1.46, .07, side * 1.72, .54, z);
    block(body, brand.navy, .07, .80, .07, side * .52, .90, .70);
    block(body, brand.navy, .09, .50, .09, side * .46, -.76, .74).rotation.z = side * .35;
    const wheel = part(body, new T.CylinderGeometry(.27, .27, .18, 20), material(0x1d232e), side * .58, -1.02, .74);
    wheel.rotation.z = Math.PI / 2;
    // Eyes on the nose, so the plane looks as surprised as the CTO.
    ball(body, 0xffffff, .17, .20, .10, side * .28, .30, 1.72);
    ball(body, brand.navy, .08, .11, .06, side * .26, .30, 1.81);
  }
  block(body, brand.turquoise, 1.90, .10, .56, 0, .16, -1.76);
  block(body, brand.turquoise, .11, .92, .62, 0, .56, -1.80);
  fuse(body);
  const propeller = group(body, 0, 0, 2.15);
  ball(propeller, brand.navy, .15, .15, .16, 0, 0, 0);
  for (const turn of [0, Math.PI / 2]) block(propeller, brand.navy, .16, 1.9, .06, 0, 0, 0).rotation.z = turn;
  fuse(propeller);
  const pilot = makeCharacter(body, { name: '', x: 0, z: -.12, shirt: 0x2b43c9, skin: 0xd99f78, hair: 0x2b2024, style: 'short', glasses: true, cameo: true });
  pilot.root.position.y = -.42;
  for (const leg of pilot.legs) leg.visible = false;
  const banner = group(root, 0, .95, -2.1);
  part(banner, new T.CylinderGeometry(.018, .018, 1.1, 6), material(brand.navy), 0, 0, -.5).rotation.x = Math.PI / 2;
  const canvas = document.createElement('canvas');
  canvas.width = 1200; canvas.height = 270;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fffdf7'; ctx.fillRect(0, 0, 1200, 270);
  ctx.fillStyle = '#ff8aa0'; ctx.fillRect(0, 0, 1200, 22); ctx.fillRect(0, 248, 1200, 22);
  ctx.fillStyle = '#142339';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '800 138px Vazirmatn, sans-serif';
  ctx.fillText('Be nice to Aidin!', 600, 142);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const paint = new T.MeshBasicMaterial({ map, toneMapped: false });
  for (const side of [-1, 1]) part(banner, new T.PlaneGeometry(4.4, .99), paint, side * .01, 0, -3.2).rotation.y = side * Math.PI / 2;
  root.visible = false;
  return { root, body, propeller, pilot, banner };
}

// A whole pizza, one unit in radius, lying flat.
export function makePizza(parent) {
  const root = group(parent);
  part(root, new T.CylinderGeometry(.95, .90, .09, 36), material(0xd99a55), 0, .045, 0);
  part(root, new T.CylinderGeometry(.86, .86, .05, 36), material(0xffc94a), 0, .10, 0);
  part(root, new T.TorusGeometry(.90, .10, 10, 36), material(0xc98342), 0, .09, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 13; i++) {
    const angle = i * 2.399, out = .74 * Math.sqrt((i + .4) / 13);
    ball(root, 0xd8413b, .125, .035, .125, Math.cos(angle) * out, .13, Math.sin(angle) * out);
    ball(root, 0x4f9a4a, .085, .022, .042, Math.cos(angle + .5) * (out * .8 + .12), .135, Math.sin(angle + .5) * (out * .8 + .12));
  }
  fuse(root);
  root.visible = false;
  return root;
}

export function makeChefHat(head) {
  const root = group(head, 0, .24, -.01);
  part(root, new T.CylinderGeometry(.235, .225, .24, 24), material(0xfffdf7), 0, .10, 0);
  part(root, new T.CylinderGeometry(.24, .23, .07, 24), material(brand.saffron), 0, .015, 0);
  for (let i = 0; i < 6; i++) ball(root, 0xfffdf7, .16, .15, .16, Math.cos(i * 1.047) * .16, .30, Math.sin(i * 1.047) * .16);
  ball(root, 0xfffdf7, .19, .17, .19, 0, .37, 0);
  fuse(root);
  root.visible = false;
  return root;
}

// Ali's melting pot, the stream it pours, and the puddle it leaves.
export function makeMeltingPot(scene) {
  const root = group(scene), pot = group(root);
  const iron = new T.MeshStandardMaterial({ color: brand.navyMid, roughness: .45, metalness: .3, side: T.DoubleSide });
  const molten = new T.MeshStandardMaterial({ color: 0xffb516, roughness: .16, metalness: .35, emissive: 0xc96a00, emissiveIntensity: .75 });
  const bowl = part(pot, new T.LatheGeometry([[0, -.62], [.48, -.58], [.82, -.24], [.90, .16], [1.0, .28], [1.0, .36], [.86, .34], [.80, .14]].map(([x, y]) => new T.Vector2(x, y)), 34), iron);
  bowl.castShadow = true;
  for (const side of [-1, 1]) part(pot, new T.TorusGeometry(.17, .05, 8, 18), iron, side * 1.02, .06, 0);
  const gold = part(pot, new T.CylinderGeometry(.84, .62, .3, 34), molten);
  const bubbles = Array.from({ length: 9 }, (_, i) => {
    const bubble = part(pot, new T.SphereGeometry(.13, 12, 9), molten, Math.cos(i * 2.4) * (.15 + i * .06), 0, Math.sin(i * 2.4) * (.15 + i * .06));
    return bubble;
  });
  const flameShape = new T.ConeGeometry(1, 1, 8).translate(0, .5, 0);
  const hot = [0xff5a14, 0xffbe2b].map(color => new T.MeshBasicMaterial({ color, toneMapped: false }));
  const flames = Array.from({ length: 12 }, (_, i) => part(root, flameShape, hot[i % 2], Math.cos(i * .524) * (i % 2 ? .30 : .52), -1.0, Math.sin(i * .524) * (i % 2 ? .30 : .52)));
  const stream = part(scene, new T.CylinderGeometry(.17, .30, 1, 18), molten);
  const puddle = part(scene, new T.CylinderGeometry(1, 1.04, .05, 36), molten);
  root.visible = stream.visible = puddle.visible = false;
  return {
    root, pot, stream, puddle,
    // `level` is how full the pot is, from 0 to 1.
    simmer(age, level, fire) {
      gold.position.y = -.34 + .44 * level;
      gold.scale.set(.75 + .22 * level, 1, .75 + .22 * level);
      gold.visible = level > .02;
      bubbles.forEach((bubble, i) => {
        const cycle = (age * 1.6 + i * .37) % 1;
        bubble.visible = level > .2;
        bubble.position.y = gold.position.y + .10 + cycle * .14;
        bubble.scale.setScalar(Math.sin(cycle * Math.PI) * (.7 + i % 3 * .3) + .01);
      });
      flames.forEach((flame, i) => {
        flame.visible = fire > .02;
        const height = fire * (.55 + .22 * Math.sin(age * 23 + i * 2));
        flame.scale.set(.17 * fire + .01, height + .01, .17 * fire + .01);
      });
    },
  };
}
