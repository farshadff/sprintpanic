import * as T from './deps/three/build/three.module.js';
import { brand } from './office.js';

const disc = new T.CircleGeometry(1, 40);
const starShape = new T.Shape();
for (let i = 0; i < 18; i++) {
  const angle = i * Math.PI / 9;
  const radius = i % 2 ? .46 : i % 4 ? .82 : 1;
  if (i) starShape.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  else starShape.moveTo(radius, 0);
}
const starGeometry = new T.ShapeGeometry(starShape);

function overlay(color, opacity, extra = {}) {
  return new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false, ...extra });
}

// A danger zone inside a landing ring: the pale disc is the full area, the solid disc fills it up to the moment of impact.
// Soheil's Ash Cloud: soft puffs that hug the floor, so the CTO stays visible inside.
export function makeAshCloud(scene) {
  const root = new T.Group();
  const shape = new T.SphereGeometry(1, 14, 10);
  const paints = [0x5a6678, 0x1f3247].map(color => new T.MeshLambertMaterial({ color, transparent: true, opacity: .5, depthWrite: false }));
  const puffs = Array.from({ length: 22 }, (_, i) => {
    const puff = new T.Mesh(shape, paints[i % 3 ? 0 : 1]);
    root.add(puff);
    return puff;
  });
  root.visible = false;
  scene.add(root);
  return {
    root,
    draw(radius, strength, clock) {
      puffs.forEach((puff, i) => {
        const angle = i * 2.399 + clock * .35;
        const reach = Math.sqrt((i + .5) / puffs.length) * (radius - .3);
        const size = (.34 + (i * 7 % 5) * .045) * strength;
        puff.position.set(Math.cos(angle) * reach, .22 + .10 * Math.sin(clock * 1.7 + i), Math.sin(angle) * reach);
        puff.scale.set(size, size * .72, size);
      });
    },
  };
}

export function addZone(ring, radius, color) {
  const area = new T.Mesh(disc, overlay(color, .20));
  const fill = new T.Mesh(disc, overlay(color, .42));
  area.scale.setScalar(radius);
  fill.scale.setScalar(.001);
  area.position.z = -.012;
  fill.position.z = -.008;
  ring.add(area, fill);
  ring.userData.zone = { area, fill, radius };
}

export function fillZone(ring, progress) {
  const { zone } = ring.userData;
  if (zone) zone.fill.scale.setScalar(Math.max(.001, zone.radius * progress));
}

export function tintZone(ring, color) {
  for (const part of ring.children) part.material.color.setHex(color);
}

export function disposeZone(ring) {
  for (const part of ring.children) part.material.dispose();
}

// The swoosh stays on screen a little longer than the swing. It never blocks another lash.
export function makeSwoosh(scene) {
  const positions = [], colors = [], index = [];
  const steps = 30, bands = [.24, .72, 1];
  const tint = [new T.Color(0x0b0b0e), new T.Color(0x0b0b0e), new T.Color(0x2c2c33)];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = -.95 + t * 2.1;
    bands.forEach((radius, band) => {
      positions.push(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);
      colors.push(tint[band].r, tint[band].g, tint[band].b, t * t * [0, .28, .6][band]);
    });
    if (!i) continue;
    for (let band = 0; band < 2; band++) {
      const a = (i - 1) * 3 + band, b = i * 3 + band;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
  geometry.setIndex(index);
  const mesh = new T.Mesh(geometry, overlay(0xffffff, 1, { vertexColors: true, side: T.DoubleSide }));
  mesh.visible = false;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return (position, aim, side, reach, age) => {
    mesh.visible = age >= 0 && age < .30;
    if (!mesh.visible) return;
    mesh.position.set(position.x, 1.22, position.z);
    mesh.rotation.y = aim;
    const grow = Math.min(1, .55 + age * 6);
    mesh.scale.set(side * reach * grow, 1, reach * grow);
    mesh.material.opacity = 1 - age / .30;
  };
}

// Mahshid's scream: rings and a pressure dome that sweep the whole office.
export function makeShockwave(scene, reach = 15) {
  const ringShape = new T.TorusGeometry(1, .034, 8, 96);
  const rings = Array.from({ length: 5 }, (_, i) => {
    const ring = new T.Mesh(ringShape, overlay(i % 2 ? 0xffffff : 0xff5fa2, 0));
    ring.rotation.x = -Math.PI / 2;
    return ring;
  });
  const dome = new T.Mesh(new T.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), overlay(0xff8aa0, 0, { side: T.DoubleSide }));
  const parts = [...rings, dome];
  for (const part of parts) {
    part.visible = false;
    part.frustumCulled = false;
    scene.add(part);
  }
  // Age counts from the impact. A negative age hides the wave.
  return (x, z, age) => {
    parts.forEach((part, i) => {
      const progress = (age - (part === dome ? 0 : i * .24)) / .95;
      part.visible = age >= 0 && progress > 0 && progress < 1;
      if (!part.visible) return;
      const eased = 1 - (1 - progress) ** 2;
      part.position.set(x, part === dome ? .03 : .95, z);
      part.scale.setScalar(.3 + eased * reach);
      part.material.opacity = (part === dome ? .30 : .92) * (1 - progress ** 2);
    });
  };
}

// Comic impact stars, reused from a small pool.
export function makeHitStars(scene, camera) {
  const stars = Array.from({ length: 6 }, () => {
    const root = new T.Group();
    const outer = new T.Mesh(starGeometry, overlay(brand.saffron, 1, { depthTest: false }));
    const inner = new T.Mesh(starGeometry, overlay(0xffffff, 1, { depthTest: false }));
    inner.scale.setScalar(.58);
    inner.position.z = .01;
    outer.renderOrder = 8;
    inner.renderOrder = 9;
    root.add(outer, inner);
    root.visible = false;
    scene.add(root);
    return { root, outer, inner, born: -Infinity, size: 1, spin: 0 };
  });
  let next = 0;
  return {
    hit(x, y, z, time, size = 1, color = brand.saffron) {
      const star = stars[next++ % stars.length];
      Object.assign(star, { born: time, size, spin: Math.random() * 3 });
      star.outer.material.color.setHex(color);
      star.root.position.set(x, y, z);
    },
    update(time) {
      for (const { root, outer, inner, born, size, spin } of stars) {
        const age = (time - born) / .26;
        root.visible = age >= 0 && age < 1;
        if (!root.visible) continue;
        root.quaternion.copy(camera.quaternion);
        root.rotateZ(spin + age * .5);
        root.scale.setScalar(size * (.35 + .65 * Math.sin(Math.min(1, age * 1.9) * Math.PI / 2)));
        outer.material.opacity = inner.material.opacity = 1 - age * age;
      }
    },
    clear() { for (const star of stars) star.born = -Infinity; },
  };
}

// Light beams are upright cards turned to the fixed camera, so both edges can fade out softly.
export const beamYaw = Math.atan2(5.4, 21);
const beamGeometry = new T.PlaneGeometry(2, 1).translate(0, .5, 0);
let beamFade;

function fadeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(64, 64);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const across = Math.cos((x / 63 - .5) * Math.PI);
      const offset = (y * 64 + x) * 4;
      image.data.fill(255, offset, offset + 3);
      image.data[offset + 3] = 255 * across * across * (y / 63);
    }
  }
  ctx.putImageData(image, 0, 0);
  return new T.CanvasTexture(canvas);
}

export function makeBeam(parent, color, radius, height, opacity) {
  beamFade ??= fadeTexture();
  const beam = new T.Mesh(beamGeometry, overlay(color, opacity, { map: beamFade, side: T.DoubleSide }));
  beam.scale.set(radius * 1.35, height, 1);
  beam.rotation.y = beamYaw;
  parent.add(beam);
  return beam;
}

// A bouncing arrow over the coworker the next lash will hit.
export function makeTargetArrow(scene) {
  const root = new T.Group();
  const edge = new T.Mesh(new T.ConeGeometry(.21, .30, 4), new T.MeshBasicMaterial({ color: brand.navy, toneMapped: false }));
  const core = new T.Mesh(new T.ConeGeometry(.15, .22, 4), new T.MeshBasicMaterial({ color: brand.saffron, toneMapped: false, depthTest: false }));
  edge.rotation.x = core.rotation.x = Math.PI;
  core.renderOrder = 4;
  root.add(edge, core);
  root.visible = false;
  scene.add(root);
  return root;
}
