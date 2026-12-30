import * as T from './deps/three/build/three.module.js';
import { createLanRoom, lanEnabled, lanStep, seededRandom } from './lan.js';
import { extraAbilities } from './extra-abilities.js';
import { makeAshCloud, addZone, beamYaw, disposeZone, fillZone, makeBeam, makeHitStars, makeShockwave, makeSwoosh, makeTargetArrow, tintZone } from './effects.js';
import { ball, benchPivot, brand, createEnvironment, createOffice, createSky, crewSpecs, groundShadow, makeArmor, makeCharacter, makeGiantBanana, makeProp, makeSnack, makeIronArmor, roleColors } from './office.js';
import { makeChecklist, makeDemon, makeDragTools, makeMeltingPot, makeMoneyBurst, makeParcel, makePhone, makeRage, makeStamp, makeTruck, makeTabby, makeClawStreaks, makeQuake, makeCookieBanner, makeCookie, makeCrumb, makeDisco, makeBats, makeCallPhone, makeHearts, makePlane, makePizza, makeChefHat } from './specials.js';

const byId = id => document.getElementById(id);
const stage = byId('stage');
const labels = byId('labels');
const requiredRoles = ['Backend', 'Frontend', 'QA'];
const rounds = [
  { time: 26, needs: [3, 3, 3], focus: 1.91, throwGap: 2.41 },
  { time: 28, needs: [4, 3, 4], focus: 1.77, throwGap: 2.05 },
  { time: 30, needs: [4, 4, 5], focus: 1.62, throwGap: 1.78 },
].map(round => ({ ...round, goal: round.needs.reduce((total, needed) => total + needed, 0) }));
const lashRange = 4.05;
// Mohadese's drag and drop also resizes the CTO.
const resizes = {
  Mohadese: { size: .5, pace: .5, reach: .7, hitArea: .6, label: 1, notice: '<b>Resized to 50%!</b> Half the size, half the speed, but harder to hit.' },
};
const resizeLength = 7;
// Naghme's tracking cookies.
const cookieCount = 3;
const cookieLength = 13;
const cookieSize = .66;
// Mahshid's karaoke: how long everyone dances, and the seconds between beats.
const discoLength = 10;
const beatLength = .5;
// Soheil's bats on the screen.
const batLength = 9;
const screenBats = 14;
// Aidin's pizza: slices on the floor, their size, and how long the CTO wears the rest.
const sliceCount = 8;
const sliceSize = 1.55;
const pizzaLength = 11;
const pizzaHat = .52;
// Seconds that Aidin adds to the sprint for one finished ticket.
const scopeCut = 3;
const bananaSize = 1.45;
const silentFilmLength = 9;
const parcelCount = 7;
const parcelLength = 10;
const paperLength = 6;
// How long the cracks stay on the floor after Mahshid's earthquake.
const crackLength = 5;
const ironCapacity = 10;
const catSwipeCount = 10;
const catSwipeGap = .095;
const cashShotCount = 8;
const cashShotGap = .125;
const billFlight = .55;
const moneyRainLength = 9;
// About one bill in three is one of Ali's own.
const fakeShare = .35;
const goldLength = 7;
// What every special ability costs the CTO afterwards, on top of any HP:
// `slow` is the share of walking speed left, `weak` is the share of lash power left, and `dazed` makes walking wobbly.
const setbacks = {
  yell: { dazed: 4 }, delivery: { dazed: 4 }, plane: { dazed: 5 }, cat: { dazed: 3 }, 'banana-bonk': { dazed: 3 },
  trader: { slow: goldLength, pace: .5 }, pizza: { slow: 7, pace: .6 }, cookies: { slow: 6, pace: .7 }, disco: { slow: discoLength, pace: .7 },
  imp: { weak: 7 }, bats: { weak: 7 }, stamp: { weak: paperLength },
};
const weakLash = .5;
const deskRange = 2.85;
const lashDuration = .19;
const comboWindow = 1.1;
const recoveryTime = 5;
const visitDelay = .81;
const designBonusHp = 8;
const cooldown = { drop: .3, aiHeavy: 3, special: 10 };
const specialHitLockout = 4;
const ctoSpecialCooldown = 12;
// Wi-Fi play: a special pressed this close to ready is held and fires by itself.
const specialBuffer = 2;
// Live play between two player films, so a full queue never locks the CTO in place.
const filmBreather = 1.2;
const introLength = 1.1;
// Every ability has its own number, on the number row and the numpad: special1, special2 and so on.
const specialNumber = kind => /^special[1-5]$/.test(kind) ? Number(kind.at(-1)) : 0;
const specialKey = code => /^(Digit|Numpad)[1-5]$/.test(code) ? `special${code.at(-1)}` : null;
const dropKeys = { Space: 'small', Numpad0: 'small', KeyE: 'heavy', NumpadDecimal: 'heavy' };
const competitiveLashGap = .24;
const sprintsToWin = 2;
const crossfireWindow = 1.9;
const crossfireDamage = 3;
const signatureMoves = {
  Mahdi: ['massage'], Ali: ['trader', 'cash-gun'], Neli: ['cat'], Mahsa: ['stamp', 'delivery'],
  Naser: ['banana-bonk'], Soheil: ['imp', 'bats', 'silent-film'], Mahshid: ['yell', 'disco'],
  Naghme: ['cookies'], Mohadese: ['drag'], Aidin: ['plane', 'pizza'],
};
const throwables = [
  { kind: 'tomato', radius: .54, hp: 10, flight: .62, arc: 1.97, color: 0xef6458 },
  { kind: 'shoe', radius: .69, hp: 14, flight: .70, arc: 1.76, color: 0xc5a9e6 },
  { kind: 'paper', radius: .49, hp: 7, flight: .54, arc: 2.18, color: 0xf2e2ca },
  { kind: 'sock', radius: .50, hp: 5, flight: .60, arc: 2.10, color: 0xa9d86e, shout: 'Smelly sock!' },
  { kind: 'donut', radius: .50, hp: 6, flight: .58, arc: 2.00, color: 0xff8aa0 },
  { kind: 'keyboard', radius: .64, hp: 11, flight: .68, arc: 1.80, color: 0xfffdf7 },
];
// Aidin still throws like a café owner.
const pizzaSlice = { kind: 'pizza', radius: .56, hp: 7, flight: .66, arc: 2.15, color: 0xffc94a, shout: 'Order up!' };
// Once in a while someone picks up the furniture. It flies slower, but lands on a much bigger ring.
const heavyChance = .05;
const heavyThrows = [
  { kind: 'printer', name: 'Printer', hp: 20, color: 0xe7e3d6 },
  { kind: 'monitor', name: 'Monitor', hp: 18, color: 0x24384f },
  { kind: 'laptop', name: 'Laptop', hp: 15, color: 0x8a9bb0 },
  { kind: 'chair', name: 'Chair', hp: 20, color: 0xff5a54 },
].map(prop => ({ ...prop, heavy: true, radius: 1.05, flight: 1.05, arc: 2.9, warning: 0xff7a1f }));
const hotTea = { kind: 'tea', radius: .91, hp: 11, flight: .8, arc: 1.72, color: 0xc88955, warning: 0xffa44d };
const bananaPeel = { kind: 'banana', radius: .53, hp: 6, flight: .71, arc: 1.8, color: 0xffd34f, warning: 0xf4d650 };
const dollarBill = { kind: 'cash', radius: .51, flight: .74, arc: 2.05, color: 0x7bd6a3, warning: 0x80e0a9 };
const specialMoves = ['tea', 'scream', 'banana', 'armor', 'cookies', 'banana-bonk', 'trader', 'cash-gun', 'imp', 'silent-film', 'cat', 'drag:Mohadese', 'stamp', 'delivery', 'disco', 'bats', 'pizza', 'plane'];
// Every special ability plays at 70% speed, sound cues included, so there is time to enjoy it.
const filmPace = .7;
const filmMoves = {
  yell: { by: 'Mahshid', title: 'Office Earthquake', length: 4.40, impactAt: .71, color: 0xff8aa0, spark: 0xffd2dc },
  imp: { by: 'Soheil', title: 'Inferno Summon', length: 3.10, impactAt: 2.05, color: 0xff5a14, spark: 0xffbe2b },
  trader: { by: 'Backend Trader', title: 'Fake Money Machine', length: 5.20, impactAt: 3.10, color: 0xffbe2b, spark: 0xffe08a },
  'cash-gun': { title: 'Cash cannon', length: 3.48, impactAt: 1.74, color: 0x4adb98, spark: 0xffe6ae },
  massage: { title: 'Iron massage', length: 3.65, impactAt: 2.96, color: 0x0fb2c0, spark: 0xe7f7f6 },
  cookies: { by: 'Frontend Junior', title: 'Accept All Cookies', length: 4.55, impactAt: 2.35, color: 0xffbe2b, spark: 0xffefad },
  'silent-film': { title: 'Silent film', length: 1.67, impactAt: .80, color: 0xc3c3c3, spark: 0xffffff },
  'banana-bonk': { by: 'CPO', title: 'Big Banana Bonk', length: 3.44, impactAt: 2.58, color: 0xffdb70, spark: 0xffedb7 },
  drag: { title: 'Drag and Drop', length: 2.78, impactAt: 2.08, color: 0xff8aa0, spark: 0x8fe9f2 },
  delivery: { title: 'Express Delivery', length: 3.95, impactAt: 2.02, color: 0x0fb2c0, spark: 0xffbe2b },
  cat: { title: 'Claw rush', length: 2.85, impactAt: 1.33, color: 0xefab44, spark: 0xffe6ae },
  disco: { title: 'Karaoke Break', length: 4.30, impactAt: 1.45, color: 0xff8aa0, spark: 0xffbe2b },
  plane: { title: 'Boyfriend Airlines', length: 4.90, impactAt: 2.50, color: 0xff5a54, spark: 0xff8aa0 },
  pizza: { title: 'Pizza Delivery', length: 4.60, impactAt: 2.45, color: 0xffbe2b, spark: 0xffefad },
  bats: { title: 'Night of the Bats', length: 4.10, impactAt: 2.55, color: 0x7a5cff, spark: 0xb9a2ff },
  stamp: { title: 'Failed QA', length: 3.62, impactAt: 1.68, color: 0xff5a54, spark: 0xffd2dc },
};
// Signature moves come first, then the extra abilities. The position is the ability's number.
const abilitiesOf = name => [
  ...(signatureMoves[name] ?? []).map(move => ({ move, name: filmMoves[move].title })),
  ...extraAbilities[name],
];
const slipLength = .78;
const deskJokes = {
  west: [['Who broke prod?', 'I should probably check.'], ['Still building?', 'Time for a cookie.']],
  east: [['Snack deployment?', 'Ship the donuts.'], ['Any bugs left?', 'They’re features now.'], ['Who ate my donut?', 'Check the audit log.']],
  rear: [['Where is the PR?', 'Right over there.'], ['That one?', 'Exactly that one.']],
  front: [['Is he gone?', 'Pass the cookies.'], ['Stand-up?', 'I’m already seated.'], ['Did you push?', 'Only my chair.']],
  product: [['New roadmap?', 'It has pizza now.'], ['One more feature?', 'Coffee first.']],
};
const banterBeats = [
  { activity: 'chat', duration: 1.24, speaker: 0 },
  { activity: 'chat', duration: 1.29, speaker: 1 },
  { activity: 'laugh', duration: .91 },
  { activity: 'eat', duration: 1.95 },
];
const ctoSpec = { name: 'Farshad', x: .17, z: 4.21, shirt: brand.turquoise, skin: 0xe0a67e, hair: 0x312334, style: 'short' };
const touch = matchMedia('(pointer: coarse)').matches;
const soundClips = {
  lash: '__LASH_CRACK_WAV__',
  developer: '__DEVELOPER_YELP_WAV__',
  ctoHit: '__CTO_YELP_WAV__',
  ctoSob: '__CTO_SOB_WAV__',
  mahshidScream: '__MAHSHID_SCREAM_WAV__',
  quack: '__JUNIOR_QUACK_WAV__',
  bananaBonk: '__BANANA_BONK_WAV__',
  earthquake: '__EARTHQUAKE_WAV__',
  demonRoar: '__DEMON_ROAR_WAV__',
  naserHiish: '__NASER_HIISH_WAV__',
  moneyCrash: '__MONEY_CRASH_WAV__',
  truckDelivery: '__TRUCK_DELIVERY_WAV__',
};
// The sound mix. Clips are recorded at different levels, so each one is balanced here.
const clipVolume = { lash: .7, mahshidScream: 1.2, earthquake: .6, developer: 1.9, ctoHit: 2.1, ctoSob: 1.4, quack: 1.6, bananaBonk: 1.6 };
const beepVolume = 2.6;
const developerPitch = [1.14, .92, 1.27, .99, 1, 1.04, 1.19, 1, 1, 1.23];
const tearThreshold = 90;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function startGame() {
  const scene = new T.Scene();
  const cinemaPanel = byId('cinematic');
  const cinemaHits = byId('cinematic-hits');
  const app = byId('app');
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x191a2a, 0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.tabIndex = -1;
  canvas.setAttribute('aria-label', '3D office. Use WASD or arrow keys to move and Space to swing.');
  byId('world').append(canvas);

  const camera = new T.OrthographicCamera();
  const lookOffset = new T.Vector3(5.4, 17.5, 21);
  const lookCenter = new T.Vector3(.25, 1.42, .15);
  const right = new T.Vector3(lookOffset.z, 0, -lookOffset.x).normalize();
  const down = new T.Vector3(lookOffset.x, 0, lookOffset.z).normalize();
  const projectVector = new T.Vector3();
  const flatDir = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);

  const skyLight = new T.HemisphereLight(0xdff6ff, 0xf0c79a, 1.05);
  scene.add(skyLight);
  const keyLight = new T.DirectionalLight(0xfff0d2, 2.35);
  keyLight.position.set(-5.5, 13, 7.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048);
  Object.assign(keyLight.shadow.camera, { left: -12.5, right: 12.5, top: 10.5, bottom: -10.5, near: .5, far: 32 });
  keyLight.shadow.normalBias = .033;
  keyLight.shadow.bias = -.0003;
  scene.add(keyLight);
  const fill = new T.DirectionalLight(0x9fe6ee, .55);
  fill.position.set(7, 4, -6);
  scene.add(fill);

  scene.environment = createEnvironment(renderer);
  scene.environmentIntensity = .42;
  const updateSky = createSky(scene);
  const { blocks, benches } = createOffice(scene);
  const player = makeCharacter(scene, ctoSpec);
  const requiredTeams = requiredRoles.map((role, index) => ({ role, index, tickets: 0 }));
  const designTeam = { role: 'Design', tickets: 0 };
  const productTeam = { role: 'PM', tickets: 0 };
  // Optional tickets: Design heals, and Product moves the deadline.
  const bonusTeams = [designTeam, productTeam];
  const teams = [...requiredTeams, ...bonusTeams];
  const crew = crewSpecs.map((spec, index) => ({
    ...makeCharacter(scene, spec, true), spec, index, pitch: developerPitch[index] ?? 1,
    tag: makeTag(spec.label ?? (spec.immune ? 'CPO · Immune' : spec.role), spec.guest ? 'guest' : spec.immune ? 'cpo' : spec.signature === 'massage' ? 'ally' : '', spec.role),
    team: spec.immune ? null : teams.find(team => team.role === spec.role),
    lift: 0, throwAt: Infinity, focusUntil: 0, flinchUntil: 0, nextDrop: 0, laughUntil: 0, throws: 0,
    human: false, aiHeavyAt: 0, specialAt: 0, specialBlockedUntil: 0,
    lastSpillAt: -Infinity, healAt: 0, activity: '', speech: null, snack: null, armor: null, armorHits: 0, armorUntil: 0, screamUntil: 0, fearUntil: 0, bonkedUntil: 0,
  }));
  const adults = crew.filter(person => person.team);
  const soheil = adults.find(person => person.spec.signature === 'imp');
  const trader = adults.find(person => person.spec.signature === 'trader');
  const mahdi = adults.find(person => person.spec.signature === 'massage');
  const junior = crew.find(person => person.spec.signature === 'cookies');
  const cpo = crew.find(person => person.spec.signature === 'banana-bonk');
  const neli = adults.find(person => person.spec.signature === 'cat');
  const specialCasters = { imp: soheil, 'silent-film': soheil, trader, 'cash-gun': trader, cookies: junior, 'banana-bonk': cpo, cat: neli };
  const qa = adults.find(person => person.spec.signature === 'stamp');
  const mahshid = adults.find(person => person.spec.signature === 'yell');
  const aidin = adults.find(person => person.spec.signature === 'plane');
  const designers = adults.filter(person => person.team === designTeam);
  const desks = Object.entries(deskJokes).map(([bench, jokes], i) => ({
    members: adults.filter(person => person.spec.bench === bench),
    jokes, index: i, attended: false, beat: -1, beatAt: Infinity, joke: 0,
  }));
  for (const person of adults) {
    person.speech = makeTag('', 'speech');
    person.speech.hidden = true;
    person.snack = makeSnack(person.arms[1], person.index % 2 === 1);
    person.armor = makeArmor(person.torso);
  }
  const playerTag = makeTag('Farshad · CTO', 'cto');
  const dragTools = makeDragTools(scene, Object.keys(resizes));
  const playerRing = worldRing(.44, brand.turquoise, .045);
  addZone(playerRing, .44, brand.turquoise);
  const playerShadow = groundShadow(scene, 1.15, 1.15, 0, 0, .42);
  const aimRing = worldRing(.58, brand.saffron, .045);
  addZone(aimRing, .58, brand.saffron);
  const targetArrow = makeTargetArrow(scene);
  const drawSwoosh = makeSwoosh(scene);
  const hitStars = makeHitStars(scene, camera);
  const casterBeam = makeBeam(scene, 0xffffff, .85, 4.6, 0);
  casterBeam.visible = false;
  const imp = makeDemon(scene);
  const cookieBanner = makeCookieBanner(scene);
  const filmCookies = Array.from({ length: 6 }, () => makeCookie(scene));
  const disco = makeDisco(scene);
  const bats = makeBats(scene);
  const callPhone = makeCallPhone(scene);
  const hearts = makeHearts(scene);
  const plane = makePlane(scene);
  const filmPizza = makePizza(scene);
  const wornPizza = makePizza(player.head);
  wornPizza.position.set(0, .35, 0);
  wornPizza.rotation.set(-.10, 0, .12);
  const chefHat = makeChefHat(aidin.head);
  const dazeStars = Array.from({ length: 5 }, (_, i) => {
    const star = new T.Mesh(new T.OctahedronGeometry(i % 2 ? .085 : .115), new T.MeshBasicMaterial({ color: i % 2 ? 0xfff3c4 : brand.saffron, toneMapped: false }));
    star.visible = false;
    scene.add(star);
    return star;
  });
  const giantBanana = makeGiantBanana(scene);
  const cpoRunner = makeCharacter(scene, { ...cpo.spec, cameo: true });
  cpoRunner.root.visible = false;
  // A private copy of the head paint, so only the angry double turns red.
  const rageSkin = cpoRunner.head.children.find(child => child.isMesh && child.material.vertexColors).material.clone();
  cpoRunner.head.traverse(child => {
    if (!child.isMesh || !child.material.vertexColors) return;
    rageSkin.onBeforeCompile = child.material.onBeforeCompile;
    if (child.parent === cpoRunner.head) child.material = rageSkin;
  });
  const rageShow = makeRage(scene);
  const meltingPot = makeMeltingPot(scene);
  const goldStack = Array.from({ length: 3 }, () => {
    const bar = makeProp(scene, 'gold');
    bar.visible = false;
    return bar;
  });
  const goldPaint = new T.MeshStandardMaterial({ color: 0xffbf2b, roughness: .22, metalness: .55, emissive: 0x7a4a00, emissiveIntensity: .5 });
  const gildable = [];
  let gilded = false;
  player.root.traverse(object => {
    const awake = player.eyes.some(eye => eye === object.parent) || object.parent === wornPizza;
    if (object.isMesh && !awake) gildable.push({ mesh: object, paint: object.material });
  });
  const drawMoneyBurst = makeMoneyBurst(scene);
  const traderRunner = makeCharacter(scene, { ...trader.spec, cameo: true });
  const cashGun = makeProp(traderRunner.root, 'cash-gun');
  cashGun.visible = false;
  const shotBills = Array.from({ length: cashShotCount }, () => {
    const bill = makeProp(scene, 'cash');
    bill.visible = false;
    return bill;
  });
  const cashWarning = worldRing(.82, 0x4adb98, .04);
  addZone(cashWarning, .82, 0x4adb98);
  traderRunner.root.visible = false;
  const singer = makeCharacter(scene, { ...mahshid.spec, cameo: true });
  singer.root.visible = false;
  const tabby = makeTabby(scene);
  const clawStreaks = makeClawStreaks(scene);
  const catWarning = worldRing(.86, brand.saffron, .04);
  addZone(catWarning, .86, brand.saffron);
  const phone = makePhone(scene);
  const truck = makeTruck(scene);
  const masseur = makeCharacter(scene, { ...mahdi.spec, cameo: true });
  masseur.root.visible = false;
  const iron = makeIronArmor(player.torso);
  const checklist = makeChecklist(scene);
  const stamp = makeStamp(scene);
  // Yaw first, so the CTO can tumble and lie flat from any direction.
  player.root.rotation.order = 'YXZ';
  const filmMoney = ['gold', 'fake', 'gold', 'fake', 'gold', 'fake', 'gold', 'fake'].map(kind => {
    const prop = makeProp(scene, kind);
    prop.visible = false;
    return prop;
  });
  const filmRings = [.037, .025, .018].map(thickness => {
    const ring = worldRing(1, 0xa086ff, thickness);
    ring.material.transparent = true;
    ring.material.depthWrite = false;
    ring.material.toneMapped = false;
    return ring;
  });
  const filmLight = new T.PointLight(0xbf8cff, 0, 5.6);
  scene.add(filmLight);
  const sparkPaint = new T.MeshBasicMaterial({ color: 0xffb774, toneMapped: false });
  const filmSparks = Array.from({ length: 15 }, () => {
    const spark = ball(scene, sparkPaint, .07, .07, .07, 0, 0, 0);
    spark.castShadow = spark.receiveShadow = spark.visible = false;
    return spark;
  });
  // A tapering black leather lash, drawn as one instanced mesh.
  const lashBeads = 84;
  const lashCord = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshStandardMaterial({ color: 0x0b0b0e, roughness: .42 }), lashBeads);
  lashCord.frustumCulled = lashCord.visible = false;
  scene.add(lashCord);
  const lashMatrix = new T.Matrix4();
  const drawShockwave = makeShockwave(scene);
  const quake = makeQuake(scene);

  const flying = [];
  const peels = [];
  const cashDrops = [];
  const cookies = [];
  const crumbs = [];
  const parcelDrops = [];
  const bugs = [];
  const screamWaves = [];
  const abilityZones = [];
  const queuedSpecials = new Map();
  let activePlayerCast = null;
  let nextPlayerCastAt = 0;
  const ashCloud = makeAshCloud(scene);
  let ash = null;
  const specialDeck = [];
  const slipDir = new T.Vector3();
  const tearOrigin = new T.Vector3();
  const particles = [];
  const bloodSpills = [];
  const bloodDrop = new T.MeshBasicMaterial({ color: 0xc5293b, toneMapped: false });
  const stainOutline = new T.Shape();
  const stainRadii = [1, .86, 1.03, .74, .96, 1.12, .91, .78, 1, .86, .94, .79];
  stainRadii.forEach((radius, i) => {
    const angle = i * Math.PI * 2 / stainRadii.length;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) stainOutline.moveTo(x, y);
    else stainOutline.lineTo(x, y);
  });
  const stainGeometry = new T.ShapeGeometry(stainOutline);
  const bugWarning = new T.MeshBasicMaterial({ color: brand.coral, transparent: true, opacity: .36, depthWrite: false, toneMapped: false });
  const zoneDisc = new T.CircleGeometry(1, 28);
  const captions = [];
  const keys = new Set();
  let audio;
  let effectsOutput;
  let soundBuffers;
  const voices = new Map();
  const activeSounds = new Set();
  let soundGeneration = 0;
  let muted = false;
  let phase = 'intro';
  let paused = false;
  let width = 0;
  let height = 0;
  let viewX = 0;
  let cameraWidth = 0;
  let time = 0;
  let ambienceTime = 0;
  let health = 100;
  let sprint = 0;
  let deadline = rounds[0].time;
  let tickets = 0;
  let score = 0;
  let comboTarget = null;
  let comboHits = 0;
  let comboAward = 0;
  let lastComboHit = -Infinity;
  let bonusTime = false;
  let nextSpecialAt = Infinity;
  let cinematic = null;
  let nextAutomaticFilmAt = 0;
  let ctoSpecialAt = 0;
  let secondWindUntil = 0;
  let earthquakePending = false;
  let moneyRainUntil = 0;
  let goldUntil = 0;
  let slow = { until: 0, pace: 1 };
  let dazedUntil = 0;
  let weakUntil = 0;
  let nextBillAt = 0;
  let discoUntil = 0;
  let discoLight = 0;
  let danceClock = 0;
  let nextNote = 0;
  let batsUntil = 0;
  let pizzaUntil = 0;
  // Automatic specials wait until this time, so the lasting effects get their moment.
  let quietUntil = 0;
  let silentFilmUntil = 0;
  // Below 1 while a scene schedules its sounds, to match the slower picture.
  let cuePace = 1;
  let ironHits = 0;
  let cracksUntil = 0;
  let sprintsMet = 0;
  let sprintsBlocked = 0;
  let competitive = false;
  let employeePlayers = 0;
  let lastEmployeeHit = -Infinity;
  let lastEmployeeThrower = null;
  let dropReadyAt = 0;
  let nextRoundAt = Infinity;
  let noticeUntil = 0;
  let lastLash = -1;
  let lashAim = 0;
  let lashLength = lashRange;
  let lashSide = 1;
  let lastDamage = -1;
  let lastDodge = -1;
  let slowedUntil = 0;
  let resized = null;
  let resizeUntil = 0;
  let paper = 0;
  let paperUntil = 0;
  let firstDeck = true;
  let playerSize = 1;
  let slippedAt = -Infinity;
  let nextTearAt = 0;
  let nextSobAt = Infinity;
  let sobStartedAt = -Infinity;
  let tearSide = 1;
  let facing = Math.PI;
  let walkTime = 0;
  let speed = 0;
  let hitFlash = 0;
  let nextDustAt = 0;
  let punchAt = -Infinity;
  let currentPrompt = '';
  let aimed = null;
  let joyX = 0;
  let joyY = 0;
  let joyPointer = null;
  let random = Math.random;
  let lan;
  let replaying = false;
  let ctoHuman = false;
  let networkX = 0;
  let networkY = 0;
  let nextAiLash = 0;
  let nextAiPath = 0;
  let aiPath = [];

  function worldRing(radius, color, thickness) {
    const ring = new T.Mesh(new T.TorusGeometry(radius, thickness, 7, 38), new T.MeshBasicMaterial({ color }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = .024;
    ring.visible = false;
    scene.add(ring);
    return ring;
  }

  function removeRing(ring) {
    ring.removeFromParent();
    disposeZone(ring);
    ring.geometry.dispose();
    ring.material.dispose();
  }

  function makeTag(text, state = '', role = '') {
    const tag = document.createElement('div');
    tag.className = `tag ${state}`;
    if (role) tag.dataset.role = role;
    const label = document.createElement('span');
    label.textContent = text;
    tag.append(label);
    labels.append(tag);
    return tag;
  }

  function placeLabel(element, x, y, z, opacity = 1) {
    projectVector.set(x, y, z).project(camera);
    const sx = (projectVector.x * .5 + .5) * width;
    const sy = (-projectVector.y * .5 + .5) * height;
    element.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0)`;
    element.style.opacity = opacity;
    return { x: sx, y: sy };
  }

  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.45 : 1.7));
    renderer.setSize(width, height, false);
  }

  function updateCamera(dt) {
    const aspect = width / Math.max(height, 1);
    const portrait = aspect < .93;
    const zoomed = portrait && phase !== 'intro' && (!lanEnabled || lan?.slot === 0);
    const xGoal = zoomed ? T.MathUtils.clamp(player.root.position.dot(right), -4.85, 4.85) : 0;
    viewX = T.MathUtils.damp(viewX, xGoal, 6, dt);
    const normalWidth = Math.max(portrait ? 21.5 : 19.6, 12.35 * aspect);
    // The scream pulls the camera back at impact so the shock wave is seen crossing the room.
    const blast = cinematic?.kind === 'yell' ? cinematic.age - cinematic.impactAt : -1;
    const zoomBlend = cinematic ? filmBlend(cinematic) * (1 - .85 * T.MathUtils.smoothstep(blast, 0, .35)) *
      (cinematic.kind === 'imp' ? 1 - .62 * T.MathUtils.smoothstep(cinematic.age, .4, 1.1) : cinematic.kind === 'drag' ? .72 :
        cinematic.kind === 'cookies' ? 1 - .92 * T.MathUtils.smoothstep(cinematic.age, 1.2, 1.65) :
        cinematic.kind === 'disco' ? 1 - .85 * T.MathUtils.smoothstep(cinematic.age, 1.3, 1.8) :
        cinematic.kind === 'bats' ? 1 - .92 * T.MathUtils.smoothstep(cinematic.age, .8, 1.3) :
        cinematic.kind === 'plane' ? 1 - .80 * T.MathUtils.smoothstep(cinematic.age, 1.35, 1.85) :
        cinematic.kind === 'pizza' ? 1 - .70 * T.MathUtils.smoothstep(cinematic.age, 1.70, 2.15) :
        cinematic.kind === 'cash-gun' ? 1 - .30 * T.MathUtils.smoothstep(cinematic.age, .45, 1.15) :
        cinematic.kind === 'trader' ? 1 - .45 * T.MathUtils.smoothstep(cinematic.age, 1.85, 2.35) :
          cinematic.kind === 'delivery' ? 1 - .72 * T.MathUtils.smoothstep(cinematic.age, .95, 1.4) :
          cinematic.kind === 'massage' ? 1 :
          cinematic.kind === 'cat' ? 1 - .34 * T.MathUtils.smoothstep(cinematic.age, .45, 1.1) :
          cinematic.kind === 'stamp' ? 1 - .35 * T.MathUtils.smoothstep(cinematic.age, 1.2, 1.6) :
            cinematic.kind === 'banana-bonk' ? .80 : 1) : 0;
    const intro = cinematic?.kind === 'intro';
    // A film picks up the camera exactly where its introduction left it.
    const settle = cinematic?.from ? T.MathUtils.smoothstep(cinematic.age, 0, .35) : 1;
    const zoom = T.MathUtils.lerp(reducedMotion ? .72 : 1, zoomBlend, settle);
    const playWidth = zoomed ? Math.max(10.35, 14.2 * aspect) : normalWidth;
    const targetWidth = intro && portrait ? T.MathUtils.lerp(playWidth, 6.6, zoom) :
      playWidth * (1 - (portrait ? .31 : intro ? .60 : .47) * zoom);
    cameraWidth = cameraWidth ? T.MathUtils.damp(cameraWidth, targetWidth, 7, dt) : targetWidth;
    const halfH = cameraWidth / (2 * aspect);
    camera.left = -cameraWidth / 2;
    camera.right = cameraWidth / 2;
    camera.top = halfH;
    camera.bottom = -halfH;
    camera.near = .1;
    camera.far = 85;
    camera.updateProjectionMatrix();
    const center = lookCenter.clone().addScaledVector(right, viewX);
    if (portrait && !zoomed) center.y -= Math.min(6.5, height * .14 * cameraWidth / Math.max(width, 1));
    if (cinematic) {
      center.lerp(settle < 1 ? cinematic.from.clone().lerp(cinematic.focus, settle) : cinematic.focus, zoom);
      if (blast > 0 && !reducedMotion) {
        const shake = .30 * quakeForce(blast);
        center.addScaledVector(right, (Math.sin(blast * 53) + .6 * Math.sin(blast * 31 + 1)) * shake);
        center.y += (Math.sin(blast * 61) + .5 * Math.sin(blast * 37)) * shake * .8;
      }
      const impactAge = cinematic.age - cinematic.impactAt;
      if (!reducedMotion && impactAge >= 0 && impactAge < .22) {
        center.addScaledVector(right, Math.sin(impactAge * 66) * (.22 - impactAge) * (['imp', 'trader', 'delivery', 'stamp', 'cookies', 'bats', 'plane', 'pizza'].includes(cinematic.kind) ? 2.6 : .8));
      }
    }
    const punch = time - punchAt;
    if (!cinematic && !reducedMotion && punch < .12) center.addScaledVector(right, Math.sin(punch * 78) * (.12 - punch) * .5);
    camera.position.copy(center).add(lookOffset);
    camera.lookAt(center);
    if (!reducedMotion && blast > 0) camera.rotateZ(Math.sin(blast * 23) * .022 * quakeForce(blast));
    camera.updateMatrixWorld();
  }

  function wakeAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (muted || !Audio) return;
    try {
      if (!audio) {
        audio = new Audio();
        effectsOutput = audio.createGain();
        effectsOutput.gain.value = silentFilmUntil ? 0 : 1;
        // Soft limiter: untouched up to 70%, then rounded off, so stacked sounds never crackle.
        const limiter = audio.createWaveShaper();
        limiter.curve = Float32Array.from({ length: 4097 }, (_, i) => {
          const x = (i / 2048 - 1) * 4, size = Math.abs(x);
          return Math.sign(x) * (size < .7 ? size : .7 + .29 * Math.tanh((size - .7) / .29));
        });
        const headroom = audio.createGain();
        headroom.gain.value = .25;
        effectsOutput.connect(headroom).connect(limiter).connect(audio.destination);
        soundBuffers = Promise.all(Object.entries(soundClips).map(async ([name, encoded]) => {
          const bytes = Uint8Array.from(atob(encoded), char => char.charCodeAt(0));
          return [name, await audio.decodeAudioData(bytes.buffer)];
        })).then(Object.fromEntries).catch(() => null);
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch { audio = undefined; }
  }

  function playClips(cues) {
    if (replaying || muted || silentFilmUntil || !audio || !soundBuffers) return;
    const requestedAt = audio.currentTime;
    const pace = cuePace;
    const generation = soundGeneration;
    soundBuffers.then(buffers => {
      if (!buffers || muted || paused || silentFilmUntil || generation !== soundGeneration) return;
      const start = Math.max(requestedAt, audio.currentTime);
      for (const { clip, delay = 0, rate = 1, voice } of cues) {
        const at = start + delay / pace;
        const source = audio.createBufferSource();
        source.buffer = buffers[clip];
        source.playbackRate.value = rate;
        const gain = audio.createGain();
        gain.gain.value = clipVolume[clip] ?? 1;
        source.connect(gain).connect(effectsOutput);
        if (voice !== undefined) {
          stopVoice(voice, at);
          voices.set(voice, { source, gain });
        }
        trackSound(source, gain, voice);
        source.start(at);
      }
    });
  }

  function syncGameAudio() {
    if (effectsOutput) effectsOutput.gain.value = muted || silentFilmUntil ? 0 : 1;
  }

  function setSilentFilm(until) {
    const start = until > 0 && !silentFilmUntil;
    silentFilmUntil = until;
    app.classList.toggle('silent-film', until > 0);
    syncGameAudio();
    if (start) {
      soundGeneration++;
      for (const source of activeSounds) source.stop();
      activeSounds.clear();
      voices.clear();
    }
  }

  function trackSound(source, gain, voice) {
    activeSounds.add(source);
    source.onended = () => {
      activeSounds.delete(source);
      if (voices.get(voice)?.source === source) voices.delete(voice);
      gain.disconnect();
    };
  }

  function stopVoice(voice, at = audio?.currentTime) {
    const playing = voices.get(voice);
    if (!playing) return;
    voices.delete(voice);
    playing.gain.gain.setTargetAtTime(0, at, .008);
    playing.source.stop(at + .033);
  }

  // Strength of the earthquake, from 0 to 1, by seconds since it hit. It ends with one aftershock.
  function quakeForce(age) {
    const main = T.MathUtils.smoothstep(age, 0, .08) * (1 - T.MathUtils.smoothstep(age, 1.3, 2.5));
    return Math.max(main, .45 * T.MathUtils.smoothstep(age, 2.6, 2.7) * (1 - T.MathUtils.smoothstep(age, 2.75, 3.3)));
  }

  function filmBlend(shot) {
    const fadeIn = shot.from ? 1 : T.MathUtils.smoothstep(shot.age, 0, .34);
    const fadeOut = shot.leadsToFilm ? 1 : 1 - T.MathUtils.smoothstep(shot.age, shot.length - .40, shot.length);
    return fadeIn * fadeOut * (reducedMotion ? .72 : 1);
  }

  function traderLanding() {
    const p = player.root.position;
    for (const direction of [right, down]) {
      for (const side of [-1, 1]) {
        const spot = p.clone().addScaledVector(direction, side * 1.70);
        if (canWalk(spot.x, spot.z)) return spot.setY(0);
      }
    }
    return new T.Vector3(T.MathUtils.clamp(p.x - 1.28, -7.5, 7.5), 0, p.z);
  }

  function openCinemaPanel(caster, title, look) {
    const mine = lan?.slot != null && lan.slot === caster.index + 1;
    byId('cinematic-caster').textContent = mine ? `${caster.spec.name} · you` : caster.spec.name;
    byId('cinematic-title').textContent = title;
    cinemaPanel.dataset.move = look;
    cinemaHits.hidden = true;
    cinemaPanel.hidden = false;
    stage.classList.add('cinematic');
    labels.hidden = true;
    showPrompt('');
    aimRing.visible = false;
  }

  // In Wi-Fi play every special opens on its caster, so the whole room sees who used it.
  function introduce(caster, title, { look = 'intro', color, spark = 0xffffff }, cast) {
    if (!lanEnabled) return cast();
    const origin = new T.Vector3(caster.spec.x, 1.27, caster.spec.z);
    const parts = [...caster.arms, caster.head];
    cinematic = {
      kind: 'intro', caster, origin, spawn: origin.clone().setY(0), focus: origin.clone().setY(1.7), color, spark, cast,
      age: 0, length: introLength, impactAt: Infinity, leadsToFilm: look !== 'intro', pose: parts.map(part => [part, part.rotation.clone()]),
    };
    openCinemaPanel(caster, title, look);
    beep(392, 588, .12, .036, 'triangle');
    beep(588, 880, .20, .036, 'triangle', .13);
    return null;
  }

  function updateIntro(shot, dt) {
    shot.age += dt;
    const raise = T.MathUtils.smoothstep(shot.age, .10, .36);
    for (const arm of shot.caster.arms) arm.rotation.x = -2.5 * raise;
    shot.caster.head.rotation.x = -.16 * raise;
    drawFilmEffects(shot, 0);
    cinemaPanel.style.setProperty('--film-blend', filmBlend(shot));
    if (shot.age < shot.length) return;
    for (const [part, rotation] of shot.pose) part.rotation.copy(rotation);
    closeCinematic();
    activePlayerCast = shot.cast(shot.focus);
  }

  function startCinematic(caster, victim = null, kind = caster.spec.signature, from = null) {
    if (cinematic || phase !== 'play' || paused) return false;
    caster.specialAt = time + cooldown.special;
    const move = filmMoves[kind];
    if (lanEnabled && !from) {
      introduce(caster, move.title, { look: kind, color: move.color, spark: move.spark }, focus => {
        startCinematic(caster, victim, kind, focus);
        return null;
      });
      return true;
    }
    const origin = new T.Vector3(caster.spec.x, 1.27, caster.spec.z);
    let spawn = kind === 'imp' ? demonLanding() : origin.clone().setY(0);
    if (victim) spawn = new T.Vector3(victim.spec.x, 0, victim.spec.z);
    cinematic = {
      ...move, kind, caster, victim, from, origin, spawn, focus: origin.clone(), age: 0, hit: false, playerTilt: player.root.rotation.z,
      competitive,
    };
    if (kind === 'trader') Object.assign(cinematic, { spawn: traderLanding(), start: player.root.position.clone().setY(0), facing: player.root.rotation.y });
    if (kind === 'massage') {
      cinematic.spawn.copy(player.root.position).setY(0);
      cinematic.facing = player.root.rotation.y;
      cinematic.start = player.root.position.clone();
    }
    if (kind === 'silent-film') setSilentFilm(time + silentFilmLength);
    if (kind === 'cat') planCatShot(cinematic);
    if (kind === 'cash-gun') planCashShot(cinematic);
    if (kind === 'cookies' || kind === 'bats') cinematic.start = player.root.position.clone().setY(0);
    if (kind === 'delivery' || kind === 'plane') planDelivery();
    if (kind === 'pizza') {
      planPizza();
      cinematic.facing = player.root.rotation.y;
    }
    if (kind === 'stamp') cinematic.start = player.root.position.clone().setY(0);
    if (kind === 'drag') {
      cinematic.resize = resizes[caster.spec.name];
      cinematic.start = player.root.position.clone().setY(0);
      cinematic.dest = dropSpot();
    }
    if (kind === 'imp') {
      imp.root.position.copy(spawn);
      const p = player.root.position;
      imp.root.rotation.y = Math.atan2(p.x - spawn.x, p.z - spawn.z);
    }
    openCinemaPanel(caster, move.title, kind);
    stopVoice('cto-sob');
    cuePace = filmPace;
    if (kind === 'yell') playClips([{ clip: 'mahshidScream', delay: .44, voice: caster.index }, { clip: 'earthquake', delay: move.impactAt, rate: .8, voice: 'quake' }]);
    else if (kind === 'cookies') {
      beep(880, 1180, .08, .036, 'triangle', .20);
      beep(1300, 1700, .06, .045, 'square', 1.02);
      beep(660, 990, .16, .036, 'triangle', 1.10);
      for (let i = 0; i < 16; i++) beep(95 + (i * 37) % 50, 48, .11, .050, 'triangle', 1.42 + i * .105);
      for (let i = 0; i < 3; i++) beep(420 + i * 90, 700 + i * 110, .09, .036, 'square', 3.62 + i * .16);
    } else if (kind === 'disco') {
      beep(260, 1040, .40, .032, 'sine', .62);
      beep(1900, 700, .18, .018, 'sawtooth', 1.18);
    } else if (kind === 'plane') {
      for (const at of [.25, .37, .60, .72]) beep(1050, 1050, .07, .034, 'triangle', at);
      beep(660, 990, .14, .036, 'triangle', .97);
      // A small engine coming in fast, with a falling whistle on top.
      for (let i = 0; i < 26; i++) beep(92 + i * 3.4, 60 + i * 3, .035, .020 + i * .0016, 'sawtooth', 1.42 + i * .041);
      beep(1900, 520, .75, .026, 'sine', 1.72);
      for (let i = 0; i < 16; i++) beep(120 + i * 6, 90 + i * 6, .035, .045 - i * .002, 'sawtooth', 4.10 + i * .045);
    } else if (kind === 'pizza') {
      for (let i = 0; i < 3; i++) {
        beep(300 + i * 90, 760 + i * 150, .20, .034, 'sine', .48 + i * .45);
        beep(200, 120, .06, .040, 'triangle', .88 + i * .45);
      }
      beep(980, 260, .55, .034, 'sine', 1.84);
    } else if (kind === 'bats') {
      beep(70, 46, 1.5, .060, 'sawtooth', .35);
      for (let i = 0; i < 46; i++) beep(2300 + (i * 577) % 1700, 3300 + (i * 311) % 900, .028, .012, 'square', .75 + i * .048);
      for (let i = 0; i < 18; i++) beep(170 + (i * 29) % 60, 80, .06, .036, 'triangle', .9 + i * .10);
    } else if (kind === 'imp') {
      playClips([{ clip: 'demonRoar', delay: .45, rate: .8, voice: 'demon' }]);
    } else if (kind === 'drag') {
      beep(980, 1240, .05, .04, 'square', .84);
      beep(330, 880, .62, .034, 'triangle', 1.05);
      beep(880, 420, .34, .036, 'triangle', 1.52);
    } else if (kind === 'trader') {
      // Plops, a printer that never stops, bubbling, a leap, and the pour.
      for (let i = 0; i < 8; i++) beep(i % 2 ? 900 : 520, i % 2 ? 300 : 130, .10, .040, 'triangle', .82 + i * .15);
      for (let i = 0; i < 14; i++) beep(1500 + i % 2 * 500, 1300, .028, .016, 'square', .45 + i * .08);
      for (let i = 0; i < 14; i++) beep(130 + (i * 53) % 90, 260 + (i * 71) % 120, .06, .034, 'sine', 1.0 + i * .075);
      beep(240, 880, .36, .036, 'triangle', 1.98);
      beep(150, 70, .14, .055, 'triangle', 2.54);
      for (let i = 0; i < 12; i++) beep(620 - i * 30, 260 - i * 8, .07, .034, 'sine', 2.90 + i * .065);
    } else if (kind === 'cash-gun') {
      beep(230, 760, .33, .033, 'triangle', .30);
      for (let i = 0; i < cashShotCount; i++) {
        const fire = move.impactAt - billFlight + i * cashShotGap;
        beep(1450, 420, .055, .025, 'square', fire);
        beep(480, 160, .095, .029, 'triangle', fire);
      }
    } else if (kind === 'cat') {
      beep(540, 940, .14, .035, 'sine', .19);
      beep(640, 450, .22, .032, 'triangle', .52);
      beep(480, 250, .19, .027, 'sine', .65);
    } else if (kind === 'stamp') {
      beep(820, 1060, .10, .036, 'triangle', .50);
      beep(820, 1060, .10, .036, 'triangle', .80);
      beep(210, 120, .34, .045, 'square', 1.12);
      beep(1300, 260, .36, .030, 'sine', 1.38);
    } else if (kind === 'massage') {
      beep(340, 650, .28, .032, 'sine', .15);
      for (let i = 0; i < 6; i++) beep(190, 110, .12, .024, 'triangle', 1.12 + i * .21);
      beep(370, 980, .35, .033, 'sine', 2.46);
      beep(1200, 720, .17, .043, 'triangle', move.impactAt);
      beep(1740, 1730, .35, .018, 'sine', move.impactAt);
    } else if (kind === 'delivery') {
      beep(900, 1350, .07, .04, 'triangle', .78);
      playClips([{ clip: 'truckDelivery', delay: 1.12, rate: filmPace, voice: 'truck' }]);
    }
    else if (kind === 'banana-bonk') playClips([{ clip: 'naserHiish', delay: 1.10, rate: .82, voice: 'naser' }]);
    else beep(270, 490, .26, .036, 'triangle');
    cuePace = 1;
    return true;
  }

  function closeCinematic() {
    if (!cinematic) return;
    if (cinematic.kind === 'yell') {
      stopVoice(cinematic.caster.index);
      stopVoice('quake');
      if (cinematic.hit) cracksUntil = time + crackLength;
      else quake.clear();
      player.root.position.y = 0;
      poseOffice(restPose);
    }
    if (['cookies', 'disco', 'bats'].includes(cinematic.kind)) {
      player.root.position.y = 0;
      poseOffice(restPose);
      bats.hide();
      if (cinematic.kind !== 'disco') setGloom(0);
      cookieBanner.root.visible = singer.root.visible = disco.mic.visible = false;
      for (const { root } of filmCookies) root.visible = false;
      for (const line of disco.lyrics) line.visible = false;
      mahshid.root.visible = true;
    }
    if (cinematic.kind === 'imp') stopVoice('demon');
    if (cinematic.kind === 'delivery') {
      stopVoice('truck');
      cinematic.parcels.forEach(({ object, to, turn }, i) => {
        if (!cinematic.hit || i >= parcelCount) { scene.remove(object); return; }
        object.visible = true;
        object.position.copy(to);
        object.rotation.set(0, turn, 0);
        parcelDrops.push({ object, expiresAt: time + parcelLength });
      });
    }
    if (cinematic.kind === 'pizza') {
      player.root.position.y = 0;
      filmPizza.visible = chefHat.visible = false;
      for (const { object, to, turn } of cinematic.slices) {
        if (!cinematic.hit) { scene.remove(object); continue; }
        object.visible = true;
        object.position.copy(to);
        object.rotation.set(0, turn, 0);
        object.scale.setScalar(sliceSize);
        crumbs.push({ object, beam: makeBeam(object, brand.saffron, .26, .9, .5), expiresAt: time + pizzaLength, armedAt: time + .2, heal: 4, pizza: true });
      }
      if (cinematic.hit) pizzaUntil = time + pizzaLength;
    }
    if (cinematic.kind === 'plane') player.root.position.y = 0;
    if (cinematic.kind === 'cat' || cinematic.kind === 'cash-gun') {
      player.root.rotation.y = cinematic.facing;
      player.root.rotation.z = cinematic.playerTilt;
      player.head.rotation.z = 0;
    }
    plane.root.visible = callPhone.root.visible = false;
    for (const heart of hearts) heart.visible = false;
    if (['trader', 'delivery', 'stamp', 'plane'].includes(cinematic.kind)) hopCrew(0);
    if (cinematic.kind === 'massage') {
      mahdi.root.visible = true;
      masseur.root.visible = false;
      player.root.position.copy(cinematic.start);
      player.root.rotation.set(0, cinematic.facing, cinematic.playerTilt);
      player.head.rotation.set(0, 0, 0);
      iron.plate.position.z = 0;
      iron.plate.scale.setScalar(1);
      iron.shoulders.forEach((cap, i) => { cap.position.x = i ? .38 : -.38; });
      iron.root.visible = ironHits > 0;
    }
    if (cinematic.kind === 'trader' || cinematic.kind === 'cash-gun') trader.root.visible = true;
    cashGun.visible = cashWarning.visible = false;
    for (const bill of shotBills) bill.visible = false;
    if (cinematic.kind === 'banana-bonk') cpo.root.visible = true;
    cinematic = null;
    cinemaPanel.style.setProperty('--film-blend', '0');
    cinemaPanel.style.setProperty('--impact-glow', '0');
    cinemaPanel.hidden = true;
    stage.classList.remove('cinematic');
    labels.hidden = false;
    drawShockwave(0, 0, -1);
    imp.root.visible = imp.pit.visible = false;
    setGloom(0);
    dragTools.hide();
    meltingPot.root.visible = meltingPot.stream.visible = meltingPot.puddle.visible = false;
    for (const bar of goldStack) bar.visible = false;
    phone.root.visible = truck.root.visible = rageShow.root.visible = false;
    for (const puff of rageShow.steam) puff.visible = false;
    drawMoneyBurst(0, 0, -1);
    giantBanana.visible = false;
    cpoRunner.root.visible = false;
    player.root.rotation.x = 0;
    for (const leg of player.legs) leg.rotation.z = 0;
    checklist.root.visible = stamp.root.visible = false;
    traderRunner.root.visible = false;
    tabby.root.visible = clawStreaks.root.visible = catWarning.visible = false;
    cinemaHits.hidden = true;
    filmLight.intensity = 0;
    casterBeam.visible = false;
    for (const effect of [...filmRings, ...filmSparks, ...filmMoney]) effect.visible = false;
  }

  function drawImpShot(shot) {
    const { age, spawn, origin, caster, focus } = shot;
    const p = player.root.position;
    const transfer = T.MathUtils.smoothstep(age, .25, .85);
    const rise = T.MathUtils.smoothstep(age, .45, 1.30);
    const roar = T.MathUtils.smoothstep(age, 1.10, 1.32) * (1 - T.MathUtils.smoothstep(age, 1.62, 1.82));
    const windup = T.MathUtils.smoothstep(age, 1.30, 1.80);
    const strike = T.MathUtils.smoothstep(age, 1.88, 2.06);
    const vanish = T.MathUtils.smoothstep(age, 2.58, 3.02);
    focus.set((p.x + spawn.x) / 2, 1.3 + rise * .9, (p.z + spawn.z) / 2).lerp(origin, 1 - transfer);
    caster.arms[0].rotation.set(-1.15, -.56, -.12);
    caster.head.rotation.x = -.24 * (1 - transfer);
    imp.root.visible = rise > 0 && vanish < 1;
    imp.pit.visible = age > .30 && vanish < 1;
    imp.pit.position.copy(spawn);
    imp.pit.scale.setScalar(Math.max(.01, T.MathUtils.smoothstep(age, .30, .70) * (1 - vanish)));
    imp.root.position.copy(spawn);
    imp.root.position.y = -5.4 * (1 - rise) - 5.4 * vanish;
    imp.body.position.z = strike * .35;
    imp.body.rotation.set(-.10 * windup - .10 * roar + strike * .30, strike * .46, 0);
    imp.head.rotation.set(-.34 * roar + strike * .22, Math.sin(age * 38) * .07 * roar, 0);
    imp.arms[0].rotation.set(-.35 - windup * 2.35 + strike * 2.15, 0, -.30 + strike * .25);
    imp.arms[1].rotation.set(-.30 - roar * .5, 0, .34 + roar * .45);
    imp.update(age);
    // The whole office cowers while it is up.
    for (const person of crew) {
      if (person === caster) continue;
      const fear = rise * (1 - vanish);
      person.head.rotation.x = .24 * fear;
      for (const arm of person.arms) arm.rotation.x = -1.18 * fear;
    }
  }

  // Lights down for the demon, so its fire carries the room.
  function setGloom(amount) {
    skyLight.intensity = 1.05 * (1 - .74 * amount);
    keyLight.intensity = 2.35 * (1 - .80 * amount);
    fill.intensity = .55 * (1 - .8 * amount);
    scene.environmentIntensity = .42 * (1 - .7 * amount);
  }

  function demonLanding() {
    const p = player.root.position;
    // Behind the CTO as seen by the camera, so it looms without hiding anyone.
    for (const [across, depth] of [[0, -2.5], [-1.7, -1.9], [1.7, -1.9], [-2.5, 0], [2.5, 0]]) {
      const spot = p.clone().addScaledVector(right, across).addScaledVector(down, depth);
      if (Math.abs(spot.x) < 6.6 && spot.z > -4.3 && spot.z < 4.4) return spot.setY(0);
    }
    return new T.Vector3(p.x > 0 ? p.x - 2.4 : p.x + 2.4, 0, T.MathUtils.clamp(p.z, -4.2, 4.2));
  }

  function dropSpot() {
    const p = player.root.position;
    let best = p.clone();
    let bestScore = 0;
    for (let i = 0; i < 60; i++) {
      const x = -7.2 + random() * 14.4, z = -4.9 + random() * 9.8;
      if (!canWalk(x, z)) continue;
      if ([...peels, ...bugs].some(({ object }) => Math.hypot(object.position.x - x, object.position.z - z) < 1.6)) continue;
      const score = Math.min(8, Math.hypot(x - p.x, z - p.z)) + random() * 2;
      if (score > bestScore) { best = new T.Vector3(x, 0, z); bestScore = score; }
    }
    return best;
  }

  function drawDragShot(shot) {
    const { age, origin, spawn, focus, start, dest, caster } = shot;
    const p = player.root.position;
    const arrive = T.MathUtils.smoothstep(age, .22, .78);
    const grab = T.MathUtils.smoothstep(age, .80, .98);
    const carry = T.MathUtils.smoothstep(age, 1.02, 1.88);
    const drop = T.MathUtils.smoothstep(age, 1.92, shot.impactAt);
    const leave = T.MathUtils.smoothstep(age, 2.34, 2.72);
    const lift = 1.35 * grab * (1 - drop);
    p.lerpVectors(start, dest, carry).setY(lift);
    playerSize = 1 + (shot.resize.size - 1) * T.MathUtils.smoothstep(age, 1.45, 1.92);
    player.root.scale.setScalar(playerSize);
    player.root.rotation.z = shot.playerTilt + Math.sin(age * 13) * .24 * grab * (1 - drop);
    player.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(age * 19 + i * Math.PI) * .75 * grab * (1 - drop); });
    player.arms.forEach((arm, i) => { arm.rotation.x = -2.2 * grab * (1 - drop); arm.rotation.z = (i ? 1 : -1) * .5 * grab * (1 - drop); });
    player.mouth.scale.y = .025 + .06 * grab * (1 - drop);
    caster.arms[1].rotation.x = -.3 - arrive * .9 + Math.sin(age * 9) * .16;
    spawn.set(p.x, 0, p.z);
    focus.set(p.x, 1.2, p.z).lerp(origin, 1 - arrive);
    const { frame, cursor, pointers, sizes } = dragTools;
    const center = p.clone().setY(p.y + 1.12 * playerSize);
    frame.visible = age > .84 && leave < 1;
    frame.position.copy(center);
    frame.quaternion.copy(camera.quaternion);
    frame.scale.setScalar(playerSize * (1 + .35 * (1 - grab)) * (1 - leave * .9));
    const corner = new T.Vector3(.75, -1.17, 0).multiplyScalar(playerSize).applyQuaternion(camera.quaternion).add(center);
    cursor.visible = age > .20 && leave < 1;
    cursor.position.copy(origin).setY(2.4).lerp(corner, arrive);
    cursor.position.y += Math.sin(arrive * Math.PI) * 1.1 + leave * 4;
    cursor.quaternion.copy(camera.quaternion);
    cursor.scale.setScalar(.55 + .45 * arrive - .16 * Math.max(0, 1 - Math.abs(age - .84) / .10));
    for (const [name, pointer] of Object.entries(pointers)) pointer.visible = name === caster.spec.name;
    sizes.forEach((label, i) => {
      label.visible = frame.visible && leave === 0 && i === (Math.abs(playerSize - 1) > Math.abs(shot.resize.size - 1) / 2 ? shot.resize.label : 0);
      label.position.set(0, 1.17 * playerSize + .36, 0).applyQuaternion(camera.quaternion).add(center);
      label.quaternion.copy(camera.quaternion);
    });
  }

  function planCatShot(shot) {
    const target = player.root.position.clone().setY(0);
    const flank = right.clone().addScaledVector(down, -.35).normalize();
    const directions = [flank, flank.clone().negate(), down, down.clone().negate()];
    let bestScore = -1;
    for (const direction of directions) {
      const perch = target.clone().addScaledVector(direction, 1.52);
      const entry = target.clone().addScaledVector(direction, 4.18);
      const score = 2 * Number(canWalk(perch.x, perch.z)) + Number(canWalk(entry.x, entry.z));
      if (score <= bestScore) continue;
      bestScore = score;
      Object.assign(shot, { target, perch, entry, heading: Math.atan2(-direction.x, -direction.z) });
    }
    shot.spawn.copy(shot.perch);
    shot.facing = player.root.rotation.y;
    shot.hits = 0;
    shot.damage = 0;
    catWarning.position.copy(target).setY(.038);
    fillZone(catWarning, 0);
  }

  function drawCatShot(shot) {
    const { age, origin, target, entry, perch, focus, impactAt, caster } = shot;
    const { root, body, head, tail, forelegs, hindlegs } = tabby;
    const arrive = T.MathUtils.smoothstep(age, .60, impactAt - .075);
    const lastSwipe = impactAt + (catSwipeCount - 1) * catSwipeGap;
    const retreat = T.MathUtils.smoothstep(age, lastSwipe + .09, shot.length - .08);
    const swiping = age - impactAt;
    catWarning.visible = arrive > 0 && swiping < 0;
    fillZone(catWarning, arrive);
    const leap = Math.sin(arrive * Math.PI);
    const bound = Math.sin(retreat * Math.PI);
    root.visible = arrive > 0 && retreat < 1;
    root.position.copy(entry).lerp(perch, arrive).lerp(entry, retreat).setY(.94 * leap + .6 * bound);
    root.rotation.y = shot.heading + Math.PI * T.MathUtils.smoothstep(retreat, 0, .36);
    root.scale.setScalar(Math.max(.01, Math.min(1, arrive * 7, (1 - retreat) * 5)));
    const lift = T.MathUtils.smoothstep(age, impactAt - .13, impactAt) *
      (1 - T.MathUtils.smoothstep(age, lastSwipe, lastSwipe + .20));
    body.rotation.x = -.20 * leap - .20 * lift + .20 * bound;
    head.rotation.x = .18 * lift;
    tail.rotation.set(-.22 * leap, Math.sin(age * 11) * (.30 + .16 * lift), 0);
    forelegs.forEach(({ front, claws }, side) => {
      const phase = swiping / catSwipeGap - side;
      const nearest = Math.round(phase / 2) * 2;
      const paw = Math.max(0, 1 - Math.abs(phase - nearest) / .77) * lift;
      front.rotation.set(-.72 * leap - .93 * lift - .85 * paw, (side ? -1 : 1) * (.18 * lift + .42 * paw), 0);
      claws.visible = paw > .35;
      hindlegs[side].rotation.x = (.55 + .17 * side) * (leap - bound) + .18 * lift;
    });
    const call = T.MathUtils.smoothstep(age, .08, .27) * (1 - T.MathUtils.smoothstep(age, .49, .85));
    caster.arms[0].rotation.set(-.45 - 1.60 * call, 0, .28 * call);
    caster.head.rotation.x = -.20 * call;
    caster.mouth.scale.y = .022 + .062 * call;

    const swipeIndex = Math.min(catSwipeCount - 1, Math.floor(swiping / catSwipeGap));
    const trail = swiping - swipeIndex * catSwipeGap;
    const hit = swiping >= 0 ? Math.max(0, 1 - trail / catSwipeGap) : 0;
    const side = swipeIndex % 2 ? -1 : 1;
    player.root.rotation.y = shot.facing - Math.sin(shot.heading - shot.facing) * .55 * lift;
    player.root.rotation.z = shot.playerTilt + side * .24 * hit;
    player.head.rotation.z = side * -.18 * hit;
    player.mouth.scale.y = .02 + .07 * lift;
    player.arms.forEach((arm, i) => { arm.rotation.x = (-1.35 + (i ? .21 : -.21) * hit * side) * lift; });
    const streak = clawStreaks.root;
    streak.visible = hit > 0;
    streak.position.copy(target).addScaledVector(down, .50 * playerSize).setY(1.37 * playerSize);
    streak.quaternion.copy(camera.quaternion);
    const swipeScale = playerSize * (.85 + .34 * (1 - hit));
    streak.scale.set(side * swipeScale, swipeScale, swipeScale);
    clawStreaks.paint.opacity = hit * .94;
    const reveal = T.MathUtils.smoothstep(age, .37, 1.08);
    focus.copy(origin).setY(1.95).lerp(target, reveal).lerp(perch, .28 * reveal);
    focus.y = T.MathUtils.lerp(1.95, 1.56, reveal);
  }

  // Count every impact even if a slow frame spans several hits.
  function applyRapidHits(shot, count, gap, label) {
    const due = Math.min(count, 1 + Math.floor((shot.age - shot.impactAt) / gap));
    if (shot.hits >= due) return;
    while (shot.hits < due) {
      shot.hits++;
      if (blockIronHit(true)) continue;
      shot.damage += Math.min(1, health);
      damage(1, true, 'rapid-hit');
      beep(1060 + (shot.hits % 2) * 280, 290, .064, .020, 'triangle');
    }
    cinemaHits.hidden = false;
    cinemaHits.textContent = `${shot.hits} / ${count} ${label}`;
  }

  function planCashShot(shot) {
    const target = player.root.position.clone().setY(0);
    const flank = right.clone().addScaledVector(down, -.32).normalize();
    const directions = [flank.clone().negate(), flank, down.clone().negate(), down];
    const spots = directions.map(dir => target.clone().addScaledVector(dir, 3.25));
    const stand = spots.find(p => canWalk(p.x, p.z)) ?? traderLanding();
    const heading = Math.atan2(target.x - stand.x, target.z - stand.z);
    const hand = (stand.x - target.x) * right.x + (stand.z - target.z) * right.z < 0 ? -1 : 1;
    Object.assign(shot, { target, stand, heading, hand, facing: player.root.rotation.y, hits: 0, damage: 0 });
    shot.spawn.copy(target);
    cashWarning.position.copy(target).setY(.038);
    fillZone(cashWarning, 0);
  }

  function drawCashShot(shot) {
    const { age, origin, stand, heading, hand, target, impactAt, focus } = shot;
    const enter = T.MathUtils.smoothstep(age, .10, .84);
    const exit = T.MathUtils.smoothstep(age, 2.92, shot.length);
    const aim = T.MathUtils.smoothstep(age, .64, 1.07) * (1 - exit);
    const fireAt = impactAt - billFlight;
    const lastHit = impactAt + (cashShotCount - 1) * cashShotGap;
    const recoil = age >= fireAt && age < lastHit - billFlight + cashShotGap
      ? 1 - ((age - fireAt) % cashShotGap) / cashShotGap : 0;
    const body = traderRunner.root;
    trader.root.visible = enter === 0;
    body.visible = cashGun.visible = enter > 0 && exit < 1;
    body.position.copy(origin).setY(0).lerp(stand, enter).lerp(origin, exit);
    body.position.y = 1.54 * Math.sin(enter * Math.PI) + 1.28 * Math.sin(exit * Math.PI);
    body.rotation.y = heading;
    traderRunner.head.rotation.x = .11 * aim;
    traderRunner.mouth.scale.y = .036 + .027 * recoil;
    traderRunner.legs.forEach((leg, i) => { leg.rotation.x = (i ? 1 : -1) * .66 * Math.sin(age * 17) * (1 - enter + exit); });
    const grip = traderRunner.arms[hand > 0 ? 1 : 0];
    grip.rotation.set(-1.52 * aim + .07 * recoil, 0, 0);
    traderRunner.arms[hand > 0 ? 0 : 1].rotation.set(-.37 * aim, 0, -.3 * hand * aim);
    cashGun.position.set(.36 * hand, 1.245 - .395 * Math.cos(grip.rotation.x), -.395 * Math.sin(grip.rotation.x));
    cashGun.rotation.set(-.62 * (1 - aim) - .10 * recoil, 0, 0);
    cashGun.scale.setScalar(.60 + .40 * aim);

    const muzzle = cashGun.localToWorld(new T.Vector3(0, .305, .72));
    const across = new T.Vector3(Math.cos(heading), 0, -Math.sin(heading));
    shotBills.forEach((bill, i) => {
      const elapsed = age - fireAt - i * cashShotGap;
      const flight = T.MathUtils.clamp(elapsed / billFlight, 0, 1);
      const drift = T.MathUtils.clamp((elapsed - billFlight) / .48, 0, 1);
      bill.visible = elapsed >= 0 && drift < 1;
      if (!bill.visible) return;
      const side = i % 2 ? 1 : -1;
      bill.position.copy(muzzle).lerp(target, flight);
      bill.position.y += (1.29 + .20 * Math.sin(i * 2.4)) * playerSize * flight + .35 * Math.sin(flight * Math.PI);
      bill.position.addScaledVector(across, side * (.18 * flight + .84 * drift));
      bill.position.y += drift * (.65 - 1.5 * drift);
      bill.rotation.set(.45 + Math.sin(flight * 8 + i) * .4 + drift * 4, heading + side * .42, side * (flight * 1.2 + drift * 4));
      bill.scale.setScalar((.92 + .62 * Math.sin(flight * Math.PI)) * (1 - drift));
    });
    const warning = T.MathUtils.smoothstep(age, .70, impactAt);
    cashWarning.visible = warning > 0 && age < impactAt;
    fillZone(cashWarning, warning);
    const hit = age >= impactAt && age < lastHit + cashShotGap ? 1 - ((age - impactAt) % cashShotGap) / cashShotGap : 0;
    const protect = T.MathUtils.smoothstep(age, 1.25, impactAt) * (1 - T.MathUtils.smoothstep(age, lastHit, lastHit + .42));
    player.root.rotation.y = shot.facing + Math.atan2(Math.sin(heading + Math.PI - shot.facing), Math.cos(heading + Math.PI - shot.facing)) * protect;
    player.root.rotation.z = shot.playerTilt + .11 * hit;
    player.head.rotation.z = -.14 * hit;
    player.mouth.scale.y = .02 + .065 * protect;
    player.arms.forEach((arm, i) => { arm.rotation.set(-1.46 * protect, 0, (i ? 1 : -1) * .33 * protect); });
    const pan = T.MathUtils.smoothstep(age, .53, 1.26);
    focus.copy(origin).setY(1.7).lerp(stand, enter).lerp(target, pan * .53);
    focus.y = T.MathUtils.lerp(1.70, 1.28, enter);
  }

  // Lifts the whole team  // Lifts the whole team off their chairs for a moment.
  function hopCrew(height, skip) {
    for (const person of crew) {
      person.root.position.y = (person.spec.guest ? .235 : 0) + height;
      if (person === skip) continue;
      const fear = Math.min(1, height * 3);
      for (const arm of person.arms) arm.rotation.x = -1.3 * fear;
      person.mouth.scale.y = .02 + .06 * fear;
    }
  }

  function drawTraderShot(shot) {
    const { age, origin, caster, focus, spawn, start } = shot;
    const enter = T.MathUtils.smoothstep(age, .15, .45);
    const leap = T.MathUtils.clamp((age - 1.95) / .60, 0, 1);
    const tilt = T.MathUtils.smoothstep(age, 2.70, 3.0) * (1 - T.MathUtils.smoothstep(age, 3.95, 4.2));
    const landed = age - shot.impactAt;
    const golden = landed >= 0 && !shot.blocked;
    const front = Math.atan2(down.x, down.z);
    const toward = start.clone().sub(spawn).setY(0).normalize();
    const riding = age >= 1.95;
    caster.root.visible = !riding;
    caster.arms.forEach((arm, i) => { arm.rotation.x = -2.95 * enter + .08 * Math.sin(age * 22 + i); });
    caster.head.rotation.x = -.30 * enter;
    caster.mouth.scale.y = .03 + .05 * enter;

    // A stack of gold bars, because the ladder was too expensive.
    const pile = T.MathUtils.smoothstep(age, 1.70, 2.20);
    goldStack.forEach((bar, i) => {
      const rise = T.MathUtils.clamp(pile * 1.6 - i * .3, 0, 1);
      bar.visible = rise > 0;
      bar.position.copy(spawn).setY(.21 + i * .42 - 2 * (1 - rise));
      bar.rotation.set(0, front + (i - 1) * .16, 0);
      bar.scale.setScalar(2.8);
    });
    const body = traderRunner.root;
    body.visible = riding;
    const from = origin.clone().setY(.2), to = spawn.clone().setY(1.24);
    body.position.lerpVectors(from, to, leap);
    body.position.y += Math.sin(leap * Math.PI) * 1.5 + (landed > .9 ? Math.abs(Math.sin(age * 9)) * .16 : 0);
    body.rotation.set(0, Math.atan2(toward.x, toward.z) * 1 + (1 - leap) * Math.PI * 2, 0);
    traderRunner.arms.forEach((arm, i) => { arm.rotation.set(-2.9 + 1.0 * tilt + (landed > .9 ? .3 * Math.sin(age * 18 + i * 3) : 0), 0, (i ? 1 : -1) * .1); });
    traderRunner.legs.forEach((leg, i) => { leg.rotation.set(Math.sin(leap * Math.PI) * (i ? -.9 : .7), 0, 0); });
    traderRunner.mouth.scale.y = .05 + .03 * Math.sin(age * 16);

    // Everything drops in, the level climbs, and it starts to bubble.
    const level = T.MathUtils.smoothstep(age, .75, 1.8) * (1 - .92 * T.MathUtils.smoothstep(age, 2.95, 3.75));
    const held = riding ? body.position.clone().setY(body.position.y + 2.95) : origin.clone().setY(3.35);
    held.addScaledVector(toward, .78 * tilt);
    meltingPot.root.visible = enter > 0 && age < 4.35;
    meltingPot.root.position.copy(held);
    meltingPot.root.scale.setScalar(Math.max(.01, (enter + .25 * Math.sin(enter * Math.PI)) * (1 - T.MathUtils.smoothstep(age, 4.15, 4.35))));
    meltingPot.root.rotation.set(0, Math.atan2(toward.x, toward.z), 0);
    meltingPot.pot.rotation.x = 1.95 * tilt + .04 * Math.sin(age * 31) * level;
    meltingPot.simmer(age, level, enter * (1 - T.MathUtils.smoothstep(age, 1.85, 2.1)));
    filmMoney.forEach((prop, i) => {
      const local = T.MathUtils.clamp((age - .45 - i * .15) / .42, 0, 1);
      prop.visible = local > 0 && local < 1;
      const side = i % 2 ? 1 : -1;
      prop.position.copy(origin).setY(1.1).addScaledVector(right, side * 1.7 * (1 - local));
      prop.position.y += local * 2.4 + Math.sin(local * Math.PI) * 1.5;
      prop.rotation.set(local * 7, i, local * 5);
      prop.scale.setScalar(2.1 - .7 * local);
    });

    // The pour. The CTO looks up just in time to regret it.
    const top = 2.05 * playerSize;
    const flow = T.MathUtils.smoothstep(age, 2.88, shot.impactAt);
    const dry = T.MathUtils.smoothstep(age, 3.55, 3.85);
    const lip = held.y + .10;
    const high = T.MathUtils.lerp(lip, top, dry), low = T.MathUtils.lerp(lip, top - .15, flow);
    meltingPot.stream.visible = flow > 0 && dry < 1;
    meltingPot.stream.position.copy(start).setY((high + low) / 2);
    meltingPot.stream.scale.set(1 + .12 * Math.sin(age * 40), Math.max(.01, high - low), 1 + .12 * Math.cos(age * 37));
    meltingPot.puddle.visible = golden;
    meltingPot.puddle.position.copy(start).setY(.03);
    const spread = 1.25 * T.MathUtils.smoothstep(landed, 0, .8) * (1 - T.MathUtils.smoothstep(age, 4.6, 5.2));
    meltingPot.puddle.scale.set(Math.max(.01, spread), 1, Math.max(.01, spread * .86));
    drawMoneyBurst(start.x, start.z, golden ? landed : -1, 1 - T.MathUtils.smoothstep(age, shot.length - .4, shot.length));
    const scare = T.MathUtils.smoothstep(age, 2.60, 2.85);
    gild(golden);
    // Frozen mid-scream, then one stiff wobble.
    player.root.position.copy(start);
    player.root.rotation.y = shot.facing + Math.atan2(Math.sin(front - shot.facing), Math.cos(front - shot.facing)) * T.MathUtils.smoothstep(age, 2.0, 2.4);
    player.root.rotation.z = shot.playerTilt + (landed > .75 ? .20 * Math.exp(-(landed - .75) * 2.6) * Math.sin((landed - .75) * 13) : 0);
    player.arms.forEach((arm, i) => { arm.rotation.x = -2.5 * scare + (golden ? 0 : .3 * Math.sin(age * 30 + i * 2) * scare); arm.rotation.z = (i ? 1 : -1) * .35 * scare; });
    player.head.rotation.x = -.25 * scare;
    player.mouth.scale.y = .02 + .07 * scare;
    focus.copy(origin).setY(2.6).lerp(start.clone().lerp(spawn, .5).setY(1.1), T.MathUtils.smoothstep(age, 1.85, 2.4));
  }

  // Swaps the CTO's paint for solid gold and back. The eyes stay awake.
  function gild(on) {
    if (gilded === on) return;
    gilded = on;
    for (const { mesh, paint } of gildable) mesh.material = on ? goldPaint : paint;
  }

  // Mahsa: one tap, and a delivery truck arrives a little too fast.
  function drawDeliveryShot(shot) {
    const { age, origin, caster, focus, spawn, parcels: boxes } = shot;
    const enter = T.MathUtils.smoothstep(age, .12, .38);
    const tapped = age >= .78;
    const drive = T.MathUtils.clamp((age - 1.12) / (shot.impactAt - 1.12), 0, 1);
    const stopped = age - shot.impactAt;
    const leave = T.MathUtils.clamp((age - 3.0) / .62, 0, 1);
    const tap = Math.max(0, 1 - Math.abs(age - .78) / .12);
    caster.arms[0].rotation.x = -.95 * enter;
    caster.arms[1].rotation.x = -.8 * enter - .5 * tap;
    caster.head.rotation.x = .12;
    caster.mouth.scale.y = .02 + .055 * Number(tapped);
    phone.root.visible = enter > 0 && age < 1.75;
    phone.root.position.set(origin.x, 3.35 + Math.sin(age * 4) * .04, origin.z);
    phone.root.quaternion.copy(camera.quaternion);
    phone.root.scale.setScalar(Math.max(.01, enter * (1 - T.MathUtils.smoothstep(age, 1.5, 1.75)) * (1 - .14 * tap)));
    phone.screens.forEach((screen, i) => { screen.visible = Boolean(i) === tapped; });
    // It flies in over the desks and lands on its target.
    const { heading } = shot;
    truck.root.visible = drive > 0 && leave < 1;
    const away = (1 - drive) + leave * leave;
    truck.root.position.copy(spawn).addScaledVector(heading, -16 * away);
    truck.root.position.y = 5.5 * away + 3.6 * Math.sin(Math.min(1, away) * Math.PI);
    const pitch = stopped < 0 ? .42 * Math.sin(Math.min(1, away * 1.6) * Math.PI) : -.35 * leave;
    truck.root.rotation.set(0, Math.atan2(heading.z, -heading.x), pitch, 'YXZ');
    const rock = stopped > 0 ? Math.exp(-stopped * 4.5) * Math.cos(stopped * 17) : 0;
    truck.body.rotation.z = .20 * rock;
    truck.body.position.y = .14 * Math.abs(rock);
    for (const wheel of truck.wheels) wheel.rotation.z = away * 30;
    // The CTO does not see it coming, then sees most of the ceiling.
    tossCto(shot, stopped);
    const p = player.root.position;
    boxes.forEach((box, i) => {
      const flight = T.MathUtils.clamp((stopped - .04 - i * .035) / .82, 0, 1);
      box.object.visible = flight > 0 && (i < parcelCount || age < 3.35);
      box.object.position.lerpVectors(box.from, box.to, flight);
      box.object.position.y = 2.6 * (1 - flight) + Math.sin(flight * Math.PI) * (2.6 + i % 3 * .7) + .01;
      box.object.rotation.set((1 - flight) * (6 + i), box.turn + (1 - flight) * 5, (1 - flight) * 4);
      box.object.scale.setScalar(i < parcelCount ? 1.15 : 1.15 * (1 - T.MathUtils.smoothstep(age, 3.0, 3.35)) + .01);
    });
    hopCrew(stopped > 0 && stopped < .45 ? Math.sin(stopped / .45 * Math.PI) * .40 : 0, caster);
    focus.copy(spawn).lerp(p, .55).setY(1.7).lerp(origin.clone().setY(2.0), 1 - T.MathUtils.smoothstep(age, 1.0, 1.55));
  }

  // Whatever hit the CTO, this is the flight: a somersault, a flat landing, and getting up again.
  function tossCto(shot, stopped) {
    const { age, start, dest } = shot;
    const p = player.root.position;
    if (shot.blocked) return;
    const flight = T.MathUtils.clamp(stopped / 1.02, 0, 1);
    const down01 = T.MathUtils.smoothstep(stopped, .94, 1.04) * (1 - T.MathUtils.smoothstep(stopped, 1.42, 1.72));
    const tumbling = flight > 0 && flight < 1;
    p.lerpVectors(start, dest, flight);
    p.y = Math.sin(flight * Math.PI) * 4.4 + .16 * down01 + (stopped > 1.02 && stopped < 1.24 ? Math.sin((stopped - 1.02) / .22 * Math.PI) * .35 : 0);
    player.root.rotation.x = tumbling ? -flight * Math.PI * 4 : 0;
    player.root.rotation.z = shot.playerTilt - 1.48 * down01;
    const flail = Number(tumbling);
    player.arms.forEach((arm, i) => { arm.rotation.x = Math.sin(age * 31 + i * 2) * 1.5 * flail; arm.rotation.z = (i ? 1 : -1) * (1.1 * flail + .7 * down01); });
    player.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(age * 27 + i * Math.PI) * .9 * flail; });
    player.mouth.scale.y = .02 + .07 * Math.max(flail, down01);
  }

  // Aidin makes one phone call. The boyfriend has a plane and no landing licence.
  function drawPlaneShot(shot) {
    const { age, origin, caster, focus, spawn, heading } = shot;
    const enter = T.MathUtils.smoothstep(age, .12, .38);
    const answered = age >= .95;
    const drive = T.MathUtils.clamp((age - 1.45) / (shot.impactAt - 1.45), 0, 1);
    const stopped = age - shot.impactAt;
    const leave = T.MathUtils.clamp((age - 4.15) / .75, 0, 1);
    const front = Math.atan2(down.x, down.z);
    caster.arms[1].rotation.set(-2.2 * enter, 0, .35 * enter);
    caster.arms[0].rotation.x = -.4 - (stopped > .3 ? 1.9 + .4 * Math.sin(age * 16) : 0);
    caster.head.rotation.z = .16 * enter * Math.sin(age * 5);
    caster.mouth.scale.y = .02 + .05 * Math.abs(Math.sin(age * 11)) * Number(age < 1.6) + .05 * Number(stopped > .3);
    callPhone.root.visible = enter > 0 && age < 1.85;
    callPhone.root.position.set(origin.x, 3.35 + Math.sin(age * 4) * .04, origin.z).addScaledVector(right, 1.1);
    callPhone.root.quaternion.copy(camera.quaternion);
    if (!answered) callPhone.root.rotateZ(Math.sin(age * 42) * .05);
    callPhone.root.scale.setScalar(Math.max(.01, enter * (1 - T.MathUtils.smoothstep(age, 1.62, 1.85))));
    callPhone.screens.forEach((screen, i) => { screen.visible = Boolean(i) === answered; });

    // Down over the desks, one loop of wobble, and straight into the CTO.
    const away = (1 - drive) + leave * leave;
    const rock = stopped > 0 ? Math.exp(-stopped * 3.2) * Math.cos(stopped * 15) : 0;
    const parked = Number(stopped > 0) * (1 - leave);
    plane.root.visible = drive > 0 && leave < 1;
    plane.root.position.copy(spawn).addScaledVector(heading, leave > 0 ? 17 * leave * leave : -19 * (1 - drive));
    plane.root.position.y = 1.28 + (leave > 0 ? 8 * leave * leave : 6.2 * (1 - drive) ** 1.3);
    plane.root.rotation.set(leave > 0 ? -.45 * leave : .30 * (1 - drive), Math.atan2(heading.x, heading.z), Math.sin(age * 9) * .22 * Math.min(1, away * 2), 'YXZ');
    plane.body.rotation.x = .20 * parked + .20 * rock;
    plane.body.position.y = .10 * Math.abs(rock);
    plane.propeller.rotation.z = stopped > 0 && leave === 0 ? Math.sin(stopped * 9) * Math.exp(-stopped * 2) * 2 : age * 46;
    plane.banner.rotation.set(.10 * Math.sin(age * 8) + .16 * parked, .14 * Math.sin(age * 6), 0);
    plane.pilot.arms[0].rotation.x = -.6;
    plane.pilot.arms[1].rotation.set(-2.7 * Math.max(parked, leave), 0, .5 * Math.sin(age * 17) * parked);
    plane.pilot.head.rotation.y = parked * Math.atan2(Math.sin(front - plane.root.rotation.y), Math.cos(front - plane.root.rotation.y)) * .75;
    plane.pilot.mouth.scale.y = .025 + .05 * parked;
    tossCto(shot, stopped);

    // Love is in the air. So is the CTO.
    const pilotSpot = plane.root.position.clone().setY(plane.root.position.y + 1.7);
    hearts.forEach((heart, i) => {
      const fromPilot = i % 2 === 1 && stopped > .35;
      const cycle = (age * .75 + i * .173) % 1;
      heart.visible = age > .5 && (i % 2 ? fromPilot && leave < .3 : true);
      heart.position.copy(fromPilot ? pilotSpot : origin.clone().setY(2.2)).addScaledVector(right, (fromPilot ? 0 : 1.0) + Math.sin(i * 2.4 + cycle * 4) * .5);
      heart.position.y += cycle * 1.9;
      heart.quaternion.copy(camera.quaternion);
      heart.scale.setScalar(Math.max(.01, Math.sin(cycle * Math.PI) * (.55 + i % 3 * .22)));
    });
    hopCrew(stopped > 0 && stopped < .45 ? Math.sin(stopped / .45 * Math.PI) * .45 : 0, caster);
    focus.copy(spawn).lerp(player.root.position, .45).setY(1.9).lerp(origin.clone().setY(2.1), 1 - T.MathUtils.smoothstep(age, 1.45, 2.0));
  }

  function planPizza() {
    cinematic.start = player.root.position.clone().setY(0);
    cinematic.slices = Array.from({ length: sliceCount }, () => {
      const object = makeProp(scene, 'pizza');
      object.visible = false;
      return { object, to: clearSpot(1.2).clone(), turn: random() * 6 };
    });
  }

  // Aidin used to run a café. The dough skills never left.
  function drawPizzaShot(shot) {
    const { age, origin, caster, focus, start } = shot;
    const hat = T.MathUtils.smoothstep(age, .15, .40);
    chefHat.visible = true;
    chefHat.scale.setScalar(Math.max(.01, hat * (1 + .5 * Math.sin(hat * Math.PI))));
    const made = T.MathUtils.smoothstep(age, .45, 1.65);
    const thrown = T.MathUtils.clamp((age - 1.80) / (shot.impactAt - 1.80), 0, 1);
    const landed = age - shot.impactAt;
    // Every toss sends it higher and makes it bigger.
    const toss = age < 1.80 ? Math.abs(Math.sin((age - .45) / 1.35 * Math.PI * 3)) * (.35 + made * 1.1) : 0;
    const above = origin.clone().setY(2.75 + toss).addScaledVector(right, .75 * made);
    const top = start.clone().setY(2.02 * playerSize);
    filmPizza.visible = age > .45 && landed < 0;
    filmPizza.position.copy(above).lerp(top, thrown);
    filmPizza.position.y += Math.sin(thrown * Math.PI) * 3.0;
    filmPizza.scale.setScalar(Math.max(.01, T.MathUtils.lerp(.25 + 1.15 * made, 1.15, thrown * thrown)));
    filmPizza.rotation.set(.30 * Math.sin(age * 9), age * 15, .22 * Math.cos(age * 8), 'YXZ');
    const push = age > .45 && age < 1.80 ? 1 - Math.min(1, toss) : 0;
    const fling = T.MathUtils.smoothstep(age, 1.66, 1.84) * (1 - T.MathUtils.smoothstep(age, 2.1, 2.5));
    caster.arms.forEach((arm, i) => { arm.rotation.set(-2.55 - .4 * push + 1.7 * fling, 0, (i ? -1 : 1) * .15); });
    caster.head.rotation.x = -.34 * made * (1 - fling) + .1 * fling;
    caster.mouth.scale.y = .02 + .05 * made;

    // It fits like a hat. The rest of the order lands everywhere else.
    if (shot.blocked) return;
    wornPizza.visible = landed >= 0;
    const flop = landed >= 0 ? Math.exp(-landed * 4) * Math.cos(landed * 20) : 0;
    wornPizza.scale.set(pizzaHat * (1 + .25 * flop), pizzaHat * (1 - .5 * flop), pizzaHat * (1 + .25 * flop));
    const squash = landed >= 0 ? .42 * Math.exp(-landed * 5) * Math.cos(landed * 16) : 0;
    player.root.scale.set(playerSize * (1 + squash * .5), playerSize * (1 - squash), playerSize * (1 + squash * .5));
    const daze = T.MathUtils.smoothstep(landed, 0, .15) * (1 - T.MathUtils.smoothstep(landed, 1.35, 1.75));
    player.root.position.copy(start);
    player.root.rotation.y = shot.facing + Math.sin(landed * 7) * .55 * daze;
    player.root.rotation.z = shot.playerTilt + Math.sin(landed * 11) * .14 * daze;
    player.arms.forEach((arm, i) => { arm.rotation.x = -1.5 * daze + Math.sin(age * 17 + i * 2) * .45 * daze; arm.rotation.z = (i ? 1 : -1) * .5 * daze; });
    player.mouth.scale.y = .02 + .07 * daze;
    shot.slices.forEach(({ object, to, turn }, i) => {
      const flight = T.MathUtils.clamp((landed - .05 - i * .05) / .80, 0, 1);
      object.visible = flight > 0;
      object.position.copy(top).lerp(to, flight);
      object.position.y += Math.sin(flight * Math.PI) * (1.9 + i % 3 * .6) + .08 * flight;
      object.rotation.set((1 - flight) * (9 + i), turn + (1 - flight) * 6, (1 - flight) * 5);
      object.scale.setScalar(sliceSize);
    });
    focus.copy(origin).setY(2.5).lerp(start.clone().lerp(lookCenter, .35).setY(1.8), T.MathUtils.smoothstep(age, 1.78, 2.35));
  }

  function planDelivery() {
    const start = player.root.position.clone().setY(0);
    // Come in over whichever side leaves the truck standing on the clearest floor.
    let heading;
    let best = -1;
    for (let i = 0; i < 16; i++) {
      const direction = new T.Vector3(Math.cos(i * Math.PI / 8), 0, Math.sin(i * Math.PI / 8));
      const side = new T.Vector3(-direction.z, 0, direction.x);
      let clear = direction.x < -.3 ? .5 : 0;
      for (let along = 1; along < 5.6; along += .6) {
        for (const across of [-.8, 0, .8]) {
          const spot = start.clone().addScaledVector(direction, -along).addScaledVector(side, across);
          if (canWalk(spot.x, spot.z)) clear++;
        }
      }
      if (clear > best) { best = clear; heading = direction; }
    }
    // Land the CTO on open floor, as far along the truck's heading as the room allows.
    let dest = start.clone();
    let bestLanding = -Infinity;
    for (let i = 0; i < 90; i++) {
      const spot = new T.Vector3(-7.2 + random() * 14.4, 0, -4.8 + random() * 9.7);
      const travel = spot.clone().sub(start);
      if (!canWalk(spot.x, spot.z) || travel.length() < 2.2) continue;
      const landing = travel.dot(heading) - Math.abs(travel.length() - 5) * .6;
      if (landing > bestLanding) { bestLanding = landing; dest = spot; }
    }
    const stop = start.clone().addScaledVector(heading, -2.55);
    cinematic.spawn.copy(stop);
    Object.assign(cinematic, { heading, start, dest });
    if (cinematic.kind === 'plane') return;
    cinematic.parcels = Array.from({ length: 13 }, (_, i) => {
      let to = new T.Vector3(-7 + random() * 14, 0, -4.5 + random() * 9.3);
      if (i < parcelCount) {
        for (let tries = 0; tries < 12; tries++) {
          to = clearSpot(1.1).clone();
          if (to.distanceTo(dest) > 1.1) break;
        }
      }
      const object = makeParcel(scene);
      object.visible = false;
      return { object, from: stop.clone().addScaledVector(heading, -1.2), to, turn: random() * 6 };
    });
  }

  // A random clear floor spot, at least `apart` from the CTO.
  function clearSpot(apart = 0) {
    const p = player.root.position;
    const spot = new T.Vector3();
    for (let tries = 0; tries < 80; tries++) {
      spot.set(-7.3 + random() * 14.6, 0, -4.9 + random() * 9.9);
      if (canWalk(spot.x, spot.z) && spot.distanceTo(p) >= apart) return spot;
    }
    return p.clone().setY(0);
  }

  function drawMassageShot(shot) {
    const { age, origin, spawn, focus, impactAt } = shot;
    const arrive = T.MathUtils.smoothstep(age, .12, 1.04);
    const leave = T.MathUtils.smoothstep(age, impactAt + .06, shot.length);
    const rub = T.MathUtils.smoothstep(age, .86, 1.12) * (1 - T.MathUtils.smoothstep(age, 2.22, 2.52));
    const fit = T.MathUtils.smoothstep(age, 2.43, impactAt);
    const front = Math.atan2(down.x, down.z) + 1.28;
    const behind = new T.Vector3(-Math.sin(front), 0, -Math.cos(front));
    const stand = spawn.clone().addScaledVector(behind, .48 * playerSize);
    const body = masseur.root;
    mahdi.root.visible = arrive === 0;
    body.visible = arrive > 0 && leave < 1;
    body.position.copy(origin).setY(0).lerp(stand, arrive).lerp(origin, leave);
    body.position.y = 1.65 * Math.sin(arrive * Math.PI) + 1.2 * Math.sin(leave * Math.PI);
    body.scale.setScalar(playerSize);
    body.rotation.y = front;
    masseur.head.rotation.set(.16 * rub, -.45 * rub, 0);
    masseur.mouth.scale.y = .032;
    const sway = Math.sin((age - 1.1) * 15);
    const reach = T.MathUtils.smoothstep(age, .72, 1.08) * (1 - T.MathUtils.smoothstep(age, 2.31, 2.59));
    masseur.arms.forEach((arm, i) => {
      const side = i ? 1 : -1;
      arm.rotation.set(-1.90 * reach - .14 * sway * side * rub, side * .06 * rub, 0);
      arm.position.y = 1.245 + .055 * rub;
      masseur.legs[i].rotation.x = side * .56 * Math.sin(age * 15) * (1 - arrive + leave);
      player.arms[i].rotation.set(0, 0, side * (.14 * rub + .32 * fit * (1 - leave)));
      player.legs[i].rotation.x = 0;
    });
    player.root.position.copy(spawn);
    player.root.rotation.set(0, front, 0);
    player.torso.rotation.set(0, 0, .05 * sway * rub);
    player.torso.position.y = 1.02 - .02 * rub;
    player.head.position.y = 1.74;
    player.head.rotation.set(.13 * rub, -.49, .13 * sway * rub);
    player.eyes.forEach(eye => { eye.scale.y = 1 - .92 * rub; });
    player.mouth.scale.y = .024 + .02 * fit;
    player.mouth.visible = true;
    player.frown.visible = false;
    iron.root.visible = fit > 0;
    iron.plate.position.z = (1 - fit) * 1.18;
    iron.plate.scale.setScalar(.2 + .8 * fit);
    iron.shoulders.forEach((cap, i) => { cap.position.x = (i ? 1 : -1) * (.38 + 1.10 * (1 - fit)); });
    focus.copy(origin).setY(1.65).lerp(spawn, arrive);
    focus.addScaledVector(behind, .24 * playerSize * arrive);
    focus.y = T.MathUtils.lerp(1.65, 1.24 * playerSize, arrive);
  }

  // QA verdict: three checks, one giant stamp, one paper-thin CTO.
  function drawStampShot(shot) {
    const { age, origin, caster, focus, start } = shot;
    const p = player.root.position;
    const enter = T.MathUtils.smoothstep(age, .12, .36);
    const slams = [shot.impactAt, shot.impactAt + .56];
    const yaw = Math.atan2(down.x, down.z);
    checklist.root.visible = enter > 0 && age < 1.72;
    checklist.root.position.set(origin.x, 3.45 + Math.sin(age * 4) * .04, origin.z);
    checklist.root.quaternion.copy(camera.quaternion);
    checklist.root.scale.setScalar(Math.max(.01, enter * (1 - T.MathUtils.smoothstep(age, 1.5, 1.72))));
    const done = [.50, .80, 1.12].filter(at => age >= at).length;
    checklist.screens.forEach((screen, i) => { screen.visible = i === done; });
    caster.head.rotation.x = .10;
    caster.head.rotation.z = done === 3 ? Math.sin(age * 15) * .12 : 0;
    // Mahsa swings along with the stamp.
    const swing = Math.max(...slams.map(at => T.MathUtils.smoothstep(age, at - .30, at - .06) * (1 - T.MathUtils.smoothstep(age, at - .04, at + .05))));
    caster.arms[1].rotation.x = -.6 * enter - 2.0 * swing;
    caster.mouth.scale.y = .02 + .05 * swing;
    const pressed = age >= slams[0] && !shot.blocked;
    const since = age - slams[1];
    const lie = pressed ? 1 - T.MathUtils.smoothstep(age, slams[1] + .72, slams[1] + 1.12) : 0;
    let height;
    if (!pressed) height = 11 * (1 - Math.min(1, Math.max(0, age - 1.38) / (slams[0] - 1.38)) ** 2);
    else if (since < 0) height = Math.max(0, Math.sin(T.MathUtils.clamp((age - slams[0] - .10) / .46, 0, 1) * Math.PI)) * 2.3;
    else height = Math.max(0, since - .08) ** 2 * 60;
    stamp.root.visible = age > 1.38 && height < 13;
    stamp.root.position.copy(start).setY(height + .06);
    stamp.root.rotation.set(0, yaw, since < 0 && pressed ? Math.sin(age * 22) * .05 : 0);
    stamp.mark.visible = pressed;
    stamp.mark.material.opacity = .92;
    stamp.mark.position.copy(start).setY(.021);
    stamp.mark.rotation.set(-Math.PI / 2, yaw, 0);
    paper = pressed ? 1 : 0;
    player.root.rotation.set(-Math.PI / 2 * lie, pressed ? yaw : player.root.rotation.y, 0);
    p.copy(start).addScaledVector(down, .55 * lie).setY(.06 * lie);
    player.root.scale.set(playerSize * (1 + .38 * paper), playerSize * (1 - .10 * lie), playerSize * (1 - .92 * paper));
    player.arms.forEach((arm, i) => { arm.rotation.x = 0; arm.rotation.z = (i ? 1 : -1) * 1.15 * lie; });
    player.legs.forEach((leg, i) => { leg.rotation.x = 0; leg.rotation.z = (i ? 1 : -1) * .30 * lie; });
    player.mouth.scale.y = pressed ? .06 : .02 + .05 * T.MathUtils.smoothstep(age, 1.3, 1.5);
    if (!pressed) player.head.rotation.x = -.55 * T.MathUtils.smoothstep(age, 1.30, 1.50);
    else player.head.rotation.x = 0;
    const thud = Math.max(...slams.map(at => age > at && age < at + .32 ? Math.sin((age - at) / .32 * Math.PI) : 0));
    hopCrew(thud * .34, caster);
    focus.set(start.x, 1.3, start.z).lerp(origin.clone().setY(2.0), 1 - T.MathUtils.smoothstep(age, 1.18, 1.55));
  }

  // Moves every bench, with the people who sit there, to wherever `pose` puts it.
  function poseOffice(pose) {
    for (const bench of benches) {
      const { pivot, home, name } = bench;
      const { x = 0, y = 0, z = 0, roll = 0, yaw = 0, wide = 1, tall = 1 } = pose(bench);
      pivot.position.set(home.x + x, home.y + y, home.z + z);
      pivot.rotation.set(0, yaw, roll);
      pivot.scale.set(wide, tall, Math.min(wide, 1.6));
      pivot.updateMatrixWorld();
      for (const person of crew) {
        if (person.spec.bench !== name) continue;
        const { root, spec } = person;
        const base = spec.guest ? .235 : 0;
        root.position.set(spec.x - home.x, base - benchPivot, spec.z - home.z).applyMatrix4(pivot.matrixWorld);
        root.rotation.copy(pivot.rotation);
        if (cinematic) root.scale.setScalar(spec.guest ? .76 : 1);
        root.scale.multiply(pivot.scale);
        // Labels stay above whichever end is up.
        person.lift = Math.max(0, root.position.y - base - 1.75, root.position.y - base + 1.85 * (tall * Math.cos(roll) - 1));
      }
    }
  }

  function restPose() {
    return {};
  }

  // Naghme clicks "Accept all", and the office gets every last cookie.
  function drawCookieShot(shot) {
    const { age, origin, caster, focus, start } = shot;
    const enter = T.MathUtils.smoothstep(age, .12, .38);
    const clicked = age >= 1.05;
    const press = Math.max(0, 1 - Math.abs(age - 1.05) / .12);
    const leave = T.MathUtils.smoothstep(age, 1.75, 2.05);
    const wide = T.MathUtils.smoothstep(age, 1.2, 1.65);
    cookieBanner.root.visible = enter > 0 && leave < 1;
    cookieBanner.root.position.set(origin.x, 3.35 + Math.sin(age * 4) * .04, origin.z).addScaledVector(right, .6);
    cookieBanner.root.quaternion.copy(camera.quaternion);
    cookieBanner.root.scale.setScalar(Math.max(.01, enter * (1 - leave) * (1 - .12 * press)));
    cookieBanner.screens.forEach((screen, i) => { screen.visible = Boolean(i) === clicked; });
    caster.arms[1].rotation.x = -.3 - 1.2 * press;
    caster.head.rotation.x = .08;
    caster.mouth.scale.y = .02 + .05 * T.MathUtils.smoothstep(age, 1.1, 1.3);

    // They bowl through from the right. The first one finds the CTO, and three turn round to follow.
    const rest = [];
    filmCookies.forEach(({ root, wheel, eyes }, i) => {
      const size = [1.75, 1.15, 1.35, 1.0, 1.5, .9][i];
      const lane = i ? [0, -3.4, 2.7, -1.2, 4.3, .9][i] : start.z;
      const from = 13 + [0, 2.2, 3.4, 6, 7.4, 9][i];
      const x = i ? from - (age - 1.35) * 11.5 : start.x + (shot.impactAt - age) * 11.5;
      const stays = i > 0 && i <= cookieCount;
      const stop = T.MathUtils.smoothstep(age, 2.9, 3.6);
      const seat = new T.Vector3([0, 5.9, 2.1, -1.4][i] ?? 0, 0, [0, 0, 5.0, -2.1][i] ?? 0);
      root.visible = age > 1.3 && (x > -15 || stays);
      if (!root.visible) return;
      const spot = new T.Vector3(x, 0, lane);
      if (stays && stop > 0) spot.set(-11, 0, lane).lerp(seat, stop);
      const small = stays ? T.MathUtils.lerp(size, cookieSize, stop) : size;
      spot.y = Math.abs(Math.sin(spot.x * .9 + i)) * .55 * (1 - stop);
      root.position.copy(spot);
      root.scale.setScalar(small);
      const chase = Math.atan2(start.x - spot.x, start.z - spot.z);
      root.rotation.set(0, stays && stop > .9 ? chase : stays && stop > 0 ? Math.PI / 2 : -Math.PI / 2, Math.sin(age * 9 + i) * .08);
      wheel.rotation.x = stop > .95 ? 0 : -spot.x / small * (stop > 0 ? -1 : 1);
      eyes.visible = stays && stop > .55;
      eyes.position.y = 1 + (stop > .95 ? Math.abs(Math.sin(age * 12 + i)) * .05 : 0);
      rest[i] = spot;
    });
    shot.rest = rest;
    // Benches hop as the cookies pass beneath them.
    poseOffice(bench => {
      let bump = 0;
      for (const { root } of filmCookies) if (root.visible && age < 3.0) bump = Math.max(bump, 1 - Math.hypot(root.position.x - bench.home.x, (root.position.z - bench.home.z) * .7) / 3.2);
      bump = Math.max(0, bump);
      return { y: bump * .75, roll: Math.sin(age * 17 + bench.home.x) * .12 * bump };
    });
    for (const person of crew) {
      if (person === caster) continue;
      const panic = Math.min(1, person.root.position.y * 3);
      person.arms.forEach((arm, i) => { arm.rotation.x = -2.4 * panic + Math.sin(age * 22 + i) * .3 * panic; });
      person.mouth.scale.y = .02 + .07 * panic;
    }
    const thrown = age - shot.impactAt;
    const toss = shot.blocked ? 0 : T.MathUtils.clamp(thrown / .85, 0, 1);
    player.root.position.copy(start).setY(Math.sin(toss * Math.PI) * 2.6);
    player.root.rotation.z = shot.playerTilt + (thrown > 0 && toss < 1 ? toss * Math.PI * 4 : 0);
    player.arms.forEach((arm, i) => { arm.rotation.x = -2.6 * Math.sin(toss * Math.PI); arm.rotation.z = (i ? 1 : -1) * .6 * Math.sin(toss * Math.PI); });
    player.mouth.scale.y = .02 + .06 * Number(wide > .5);
    focus.copy(origin).setY(2.1).lerp(lookCenter.clone().setY(1.9), wide);
  }

  function releaseCookies(shot) {
    clearCookies();
    quietUntil = time + 6;
    for (let i = 1; i <= cookieCount; i++) {
      const cookie = makeCookie(scene);
      cookie.root.visible = true;
      cookie.root.position.copy(shot.rest[i] ?? clearSpot(3)).setY(0);
      cookie.root.scale.setScalar(cookieSize);
      cookies.push({ ...cookie, hits: 2, expiresAt: time + cookieLength, stunnedUntil: time + .5 + i * .35, push: new T.Vector3(), pace: 2.5 + i * .35, lift: 0 });
    }
  }

  function clearCookies() {
    for (const cookie of cookies) scene.remove(cookie.root);
    for (const crumb of crumbs) { scene.remove(crumb.object); crumb.beam.material.dispose(); }
    cookies.length = crumbs.length = 0;
  }

  // Any swing breaks cookies that are close enough, on top of hitting a teammate.
  function lashCookies() {
    const p = player.root.position;
    for (let i = cookies.length - 1; i >= 0; i--) {
      const cookie = cookies[i], c = cookie.root.position;
      if (Math.hypot(c.x - p.x, c.z - p.z) > 2.9 * lashReach() / lashRange) continue;
      cookie.hits--;
      cookie.stunnedUntil = time + .7;
      cookie.push.set(c.x - p.x, 0, c.z - p.z).normalize().multiplyScalar(6);
      confetti(c.x, .8, c.z, 0xd99a55, 12);
      if (cookie.hits > 0) {
        pop('Crack!', c.x, 1.7, c.z, 'neutral');
        beep(360, 140, .10, .045, 'square');
        continue;
      }
      scene.remove(cookie.root);
      cookies.splice(i, 1);
      score += 30;
      pop('Crumbled! +30 pts', c.x, 1.9, c.z);
      beep(520, 90, .22, .050, 'square');
      for (let k = 0; k < 3; k++) {
        const angle = k * 2.1 + random(), x = c.x + Math.cos(angle) * .8, z = c.z + Math.sin(angle) * .8;
        const spot = canWalk(x, z) ? new T.Vector3(x, 0, z) : clearSpot(.8);
        const object = makeCrumb(scene);
        object.position.copy(spot);
        object.scale.setScalar(1.25);
        crumbs.push({ object, beam: makeBeam(object, brand.saffron, .28, 1.0, .5), expiresAt: time + 8, armedAt: time + .35 });
      }
    }
  }

  function updateCookies(dt) {
    const p = player.root.position;
    for (let i = cookies.length - 1; i >= 0; i--) {
      const cookie = cookies[i], c = cookie.root.position;
      if (time >= cookie.expiresAt) {
        confetti(c.x, .7, c.z, 0xd99a55, 10);
        pop('Cookie expired', c.x, 1.7, c.z, 'neutral');
        scene.remove(cookie.root);
        cookies.splice(i, 1);
        continue;
      }
      const dx = p.x - c.x, dz = p.z - c.z, away = Math.hypot(dx, dz) || 1;
      const stunned = time < cookie.stunnedUntil;
      let vx = cookie.push.x, vz = cookie.push.z;
      cookie.push.multiplyScalar(Math.exp(-dt * 5));
      if (!stunned) { vx += dx / away * cookie.pace; vz += dz / away * cookie.pace; }
      // Cookies keep some distance from each other.
      for (const other of cookies) {
        if (other === cookie) continue;
        const ox = c.x - other.root.position.x, oz = c.z - other.root.position.z, gap = Math.hypot(ox, oz) || 1;
        if (gap < 1.5) { vx += ox / gap * (1.5 - gap) * 3; vz += oz / gap * (1.5 - gap) * 3; }
      }
      c.x = T.MathUtils.clamp(c.x + vx * dt, -7.6, 7.6);
      c.z = T.MathUtils.clamp(c.z + vz * dt, -5, 5.2);
      // Desks do not stop them. They hop on top and roll across.
      cookie.lift = T.MathUtils.damp(cookie.lift, canWalk(c.x, c.z) ? 0 : 1.08, 10, dt);
      c.y = cookie.lift + Math.abs(Math.sin(time * 7 + i * 2)) * .10;
      cookie.root.rotation.y = Math.atan2(dx, dz);
      cookie.root.rotation.z = stunned ? Math.sin(time * 30) * .16 : Math.sin(time * 6 + i) * .07;
      cookie.wheel.rotation.x += (stunned ? -2 : cookie.pace / cookieSize) * dt;
      if (away > .85 || stunned || cookie.lift > .5 || time < paperUntil) continue;
      cookie.push.set(-dx / away * 7, 0, -dz / away * 7);
      cookie.stunnedUntil = time + 1.5;
      if (!blockIronHit() && time - lastDamage > .36) {
        pop('Tracked! −5 HP', p.x, 2.17, p.z, 'hurt');
        damage(5, true);
        if (phase === 'end') return;
      }
    }
    for (let i = crumbs.length - 1; i >= 0; i--) {
      const { object, beam, expiresAt, armedAt, heal: portion = 3 } = crumbs[i];
      const eaten = time > armedAt && Math.hypot(p.x - object.position.x, p.z - object.position.z) < .7;
      object.position.y = .06 + Math.abs(Math.sin(time * 4 + i)) * .14;
      object.rotation.y = time * 1.6 + i;
      beam.rotation.y = beamYaw - object.rotation.y;
      if (!eaten && time < expiresAt) continue;
      scene.remove(object);
      beam.material.dispose();
      crumbs.splice(i, 1);
      if (!eaten) continue;
      const heal = Math.min(portion, 100 - health);
      health += heal;
      score += 15;
      pop(heal ? `Yum! +${heal} HP` : 'Yum! +15 pts', p.x, 2.2, p.z);
      banterSound('eat', 1.2);
    }
  }

  // 1 right on the beat, falling to 0 before the next.
  function beatPulse() {
    return Math.exp(-(danceClock % beatLength) / beatLength * 3.2);
  }

  function onBeat() {
    const phase01 = (danceClock % beatLength) / beatLength;
    return phase01 < .32 || phase01 > .78;
  }

  // Four bars of four-on-the-floor, played live so it always matches the dancing.
  function playGroove() {
    while (danceClock >= nextNote * beatLength / 2) {
      const step = nextNote++ % 32;
      const bass = [110, 110, 131, 147, 98, 98, 131, 123][step >> 2];
      if (step % 2 === 0) beep(150, 44, .13, .055, 'sine');
      else beep(7200, 5200, .03, .008, 'square');
      if (step % 4 === 2) beep(1500, 420, .06, .016, 'sawtooth');
      beep(bass * (step % 2 ? 2 : 1), bass * (step % 2 ? 2 : 1), .11, .026, 'sawtooth');
      const tune = [659, 0, 784, 659, 0, 587, 659, 0, 523, 0, 587, 659, 0, 0, 0, 0, 659, 0, 784, 880, 0, 784, 659, 0, 587, 0, 523, 587, 0, 0, 784, 0][step];
      if (tune) beep(tune, tune * 1.01, .16, .020, 'triangle');
    }
  }

  function dancePose(amount) {
    return bench => {
      const side = Math.sin(danceClock * Math.PI / beatLength + bench.home.x);
      return { y: amount * .20 * beatPulse(), roll: amount * .035 * side };
    };
  }

  // Everybody dances, whether they want to or not.
  function dancePeople(amount) {
    if (amount < .02) return;
    const swing = danceClock * Math.PI / beatLength;
    for (const person of crew) {
      const offset = person.index % 2 ? Math.PI : 0;
      person.arms.forEach((arm, i) => {
        const up = Math.sin(swing + offset + i * Math.PI);
        arm.rotation.x = T.MathUtils.lerp(arm.rotation.x, -1.75 - 1.0 * up, amount);
      });
      person.head.rotation.z = T.MathUtils.lerp(person.head.rotation.z, Math.sin(swing + offset) * .30, amount);
      person.mouth.scale.y = Math.max(person.mouth.scale.y, .045 * amount);
    }
    const hop = Math.abs(Math.sin(swing)) * .16 * amount;
    player.root.position.y += hop;
    player.torso.rotation.y += Math.sin(swing) * .35 * amount;
    player.head.rotation.z = Math.sin(swing) * .22 * amount;
    if (!lashCord.visible) player.arms.forEach((arm, i) => { arm.rotation.x += (-1.3 - .9 * Math.sin(swing + i * Math.PI)) * amount; });
  }

  // Runs in normal play. The lights fade in and out around the song.
  function updateDisco(dt, playing) {
    discoLight = T.MathUtils.damp(discoLight, Number(playing), 7, dt);
    if (!playing && discoLight < .01) {
      if (discoLight) {
        discoLight = 0;
        player.head.rotation.z = 0;
        disco.draw(0, 0, 0, 0, 0);
        setGloom(0);
      }
      poseOffice(restPose);
      return;
    }
    danceClock += dt;
    if (playing) playGroove();
    poseOffice(dancePose(discoLight));
    dancePeople(discoLight);
    disco.draw(discoLight, danceClock, beatPulse(), lookCenter.x + 4.1, -2.4, player.root.position);
    setGloom(.85 * discoLight);
  }

  // Mahshid climbs on the desk and sings. Nobody asked.
  function drawDiscoShot(shot, dt) {
    const { age, origin, focus } = shot;
    const jump = T.MathUtils.smoothstep(age, .30, .95);
    const party = T.MathUtils.smoothstep(age, 1.15, 1.75);
    const body = singer.root;
    if (shot.hit) {
      danceClock += dt;
      playGroove();
    }
    const beat = shot.hit ? beatPulse() : 0;
    const swing = danceClock * Math.PI / beatLength;
    mahshid.root.visible = age < .30;
    body.visible = !mahshid.root.visible;
    const stand = origin.clone().setY(1.02).add(new T.Vector3(0, 0, 1.0));
    body.position.copy(origin).setY(.25).lerp(stand, jump);
    body.position.y += Math.sin(jump * Math.PI) * 1.1 + .14 * beat;
    const front = Math.atan2(down.x, down.z);
    body.rotation.set(0, front + (1 - jump) * -Math.PI * 2 + Math.sin(swing) * .30 * party, Math.sin(swing) * .07 * party);
    singer.arms[0].rotation.set(-1.95, 0, .55);
    singer.arms[1].rotation.set(-2.7 * party - .35 * Math.sin(swing) * party, 0, .35 * party);
    singer.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(swing + i * Math.PI) * .35 * party; });
    singer.head.rotation.x = -.22 * party;
    singer.mouth.scale.y = .02 + (.06 + .04 * Math.sin(age * 19)) * party;
    // The microphone sits just in front of the mouth.
    disco.mic.visible = body.visible;
    disco.mic.position.copy(body.position).add(new T.Vector3(0, 1.12, 0)).addScaledVector(down, .50).addScaledVector(right, -.20);
    disco.mic.rotation.set(-.35, front, -.45);
    disco.mic.scale.setScalar(1.15);
    if (party > 0) {
      poseOffice(dancePose(party));
      for (const arm of player.arms) arm.rotation.x = 0;
      player.root.position.y = 0;
      player.torso.rotation.y = 0;
      dancePeople(party);
      // The CTO turns to the camera, jumps, and spins once per bar.
      const bar = danceClock / (beatLength * 4) % 1;
      player.root.rotation.y = front + T.MathUtils.smoothstep(bar, .72, .98) * Math.PI * 2 * Number(shot.hit);
      player.root.position.y *= 2.2;
      player.mouth.scale.y = .05 * party;
    }
    disco.draw(party, danceClock, beat, lookCenter.x + 4.1, -2.4, player.root.position);
    setGloom(.85 * party);
    const line = age < 2.75 ? 0 : 1;
    disco.lyrics.forEach((sheet, i) => {
      sheet.visible = age > 1.62 && i === line && age < shot.length - .2;
      sheet.position.set(-.9, 2.75, -4.6);
      sheet.quaternion.copy(camera.quaternion);
      sheet.rotateZ(.05 * Math.sin(swing));
      sheet.scale.setScalar(.98 + .08 * beat);
    });
    focus.copy(origin).setY(2.3).lerp(lookCenter.clone().setY(2.7), T.MathUtils.smoothstep(age, 1.3, 1.8));
    discoLight = party;
  }

  // Soheil: the lights go out, a swarm rises, circles the office, and flies straight at the screen.
  function drawBatShot(shot) {
    const { age, origin, caster, focus, start } = shot;
    const dark = T.MathUtils.smoothstep(age, .15, .85);
    const wide = T.MathUtils.smoothstep(age, .8, 1.3);
    const charge = age - 1.95;
    setGloom(.92 * dark * (1 - T.MathUtils.smoothstep(age, shot.length - .5, shot.length)));
    caster.arms[0].rotation.set(-2.7 * dark, -.2, -.25);
    caster.arms[1].rotation.set(-2.7 * dark, .2, .25);
    caster.head.rotation.x = -.35 * dark;
    caster.mouth.scale.y = .02 + .07 * dark;
    const toward = lookOffset.clone().normalize();
    const up = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    bats.draw((bat, i) => {
      const born = .55 + (i % 40) * .018;
      const local = age - born;
      const spread = (i * .618034) % 1;
      const angle = i * 2.399 + local * (2.6 + spread * 1.2);
      const ring = T.MathUtils.smoothstep(local, .1, .9);
      const radius = ring * (2.2 + spread * 4.2);
      const hub = origin.clone().setY(1.6).lerp(new T.Vector3(lookCenter.x, 2.4, lookCenter.z), ring);
      bat.position.set(hub.x + Math.cos(angle) * radius, hub.y + spread * 3.0 * ring + Math.sin(local * 5 + i) * .25, hub.z + Math.sin(angle) * radius * .7);
      bat.rotation.set(-.15, -angle, .35, 'YXZ');
      let size = local > 0 ? Math.min(1, local / .3) * (.42 + spread * .25) : .001;
      // In waves they leave the circle and grow towards the viewer.
      const rush = T.MathUtils.clamp((charge - (i % 8) * .10) / .75, 0, 1);
      if (rush > 0) {
        const sx = Math.cos(i * 2.399) * (1 + spread * 12), sy = Math.sin(i * 2.399) * (1 + spread * 7);
        const goal = lookCenter.clone().addScaledVector(right, sx).addScaledVector(up, sy).addScaledVector(toward, 12);
        const pull = rush * rush;
        bat.position.lerp(goal, pull);
        bat.quaternion.slerp(camera.quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(.9, 0, Math.sin(i) * .4))), Math.min(1, rush * 2));
        size *= 1 + pull * 4.5;
        if (rush >= 1) size = .001;
      }
      bat.scale.setScalar(Math.max(.001, size));
      return age * (19 + spread * 9) + i;
    });
    for (const person of crew) {
      if (person === caster) continue;
      person.head.rotation.x = .26 * wide;
      person.arms.forEach((arm, i) => { arm.rotation.x = (-2.3 + Math.sin(age * 21 + i * 2 + person.index) * .3) * wide; });
      person.mouth.scale.y = .02 + .06 * wide;
    }
    const swat = shot.blocked ? 0 : T.MathUtils.smoothstep(age, 1.3, 1.6);
    player.root.position.copy(start).setY(Math.abs(Math.sin(age * 12)) * .16 * swat);
    player.root.rotation.z = shot.playerTilt + Math.sin(age * 14) * .12 * swat;
    player.arms.forEach((arm, i) => { arm.rotation.x = (-2.4 + Math.sin(age * 25 + i * 3) * .7) * swat; });
    player.mouth.scale.y = .02 + .06 * swat;
    focus.copy(origin).setY(1.9).lerp(lookCenter.clone().setY(2.3), wide);
  }

  // The bats that reached the glass hang around on the screen itself.
  function landBats() {
    const shape = 'M50 34C46 26 45 20 44 14L48 20H52L56 14C55 20 54 26 50 34Z';
    byId('bats').innerHTML = Array.from({ length: screenBats }, (_, i) => {
      // Spread around the edges, so the CTO stays easy to follow.
      const angle = i / screenBats * Math.PI * 2 + .2, reach = i % 2 ? 43 : 33;
      const x = 50 + Math.cos(angle) * reach, y = 52 + Math.sin(angle) * reach * .95;
      return `<svg class="bat" viewBox="0 0 100 70" style="left:${x}%;top:${y}%;--size:${(1 + (i * 5) % 4 * .22).toFixed(2)};--lean:${(i * 47) % 50 - 25}deg;--late:${-(i * .37).toFixed(2)}s;--outx:${(Math.cos(angle) * 70).toFixed(0)}vw;--outy:${(Math.sin(angle) * 70 - 20).toFixed(0)}vh">
        <g class="wing"><path d="M48 26C38 10 22 8 2 14C10 22 11 30 10 42C18 34 25 36 28 48C34 38 41 40 46 50Z"/></g>
        <g class="wing right"><path d="M52 26C62 10 78 8 98 14C90 22 89 30 90 42C82 34 75 36 72 48C66 38 59 40 54 50Z"/></g>
        <path d="${shape}"/><ellipse cx="50" cy="38" rx="8" ry="15"/><circle cx="50" cy="25" r="8"/><circle class="eye" cx="46.5" cy="24" r="2"/><circle class="eye" cx="53.5" cy="24" r="2"/></svg>`;
    }).join('');
    byId('night').hidden = false;
  }

  function clearBats() {
    batsUntil = 0;
    byId('bats').replaceChildren();
    byId('night').hidden = true;
  }

  function shooBats() {
    const waiting = [...byId('bats').querySelectorAll('.bat:not(.leaving)')];
    if (!waiting.length || time >= batsUntil) return;
    for (const bat of waiting.slice(0, 2)) scareBat(bat);
    score += 10;
    beep(2600, 3900, .06, .016, 'square');
    if (waiting.length > 2) return;
    batsUntil = time;
    score += 50;
    pop('Bats gone! +50 pts', player.root.position.x, 2.7, player.root.position.z);
    byId('night').hidden = true;
  }

  function scareBat(bat) {
    bat.classList.add('leaving');
    setTimeout(() => bat.remove(), 700);
  }

  function updateBats() {
    if (!batsUntil || time < batsUntil) return;
    batsUntil = 0;
    byId('night').hidden = true;
    for (const bat of byId('bats').querySelectorAll('.bat:not(.leaving)')) scareBat(bat);
  }

  // The darkness leaves a pool of light around the CTO.
  function aimTorch() {
    const night = byId('night');
    if (night.hidden) return;
    projectVector.copy(player.root.position).setY(1).project(camera);
    night.style.setProperty('--x', `${((projectVector.x * .5 + .5) * 100).toFixed(1)}%`);
    night.style.setProperty('--y', `${((.5 - projectVector.y * .5) * 100).toFixed(1)}%`);
  }



  function drawSilentFilm(shot) {
    const { age, origin, caster, focus } = shot;
    const raise = T.MathUtils.smoothstep(age, .10, .45) * (1 - T.MathUtils.smoothstep(age, 1.17, 1.58));
    caster.arms[0].rotation.set(-.32 - 1.86 * raise, 0, -.33 * raise);
    caster.head.rotation.x = -.20 * raise;
    caster.mouth.scale.y = .022 + .064 * raise;
    focus.copy(origin).setY(1.70);
  }

  function drawBananaShot(shot, recoil) {
    const { age, origin, spawn, focus, victim } = shot;
    const approach = T.MathUtils.smoothstep(age, .18, .80);
    const raise = T.MathUtils.smoothstep(age, .30, .84);
    // Naser stops, boils over, and only then swings.
    const rage = T.MathUtils.smoothstep(age, .86, 1.90) * (1 - T.MathUtils.smoothstep(age, 2.75, 3.1));
    const strike = T.MathUtils.smoothstep(age, 2.30, 2.61);
    const exit = T.MathUtils.smoothstep(age, 3.16, 3.43);
    const shake = rage * (1 - strike) * (reducedMotion ? .3 : 1);
    const line = spawn.clone().sub(origin).setY(0).normalize();
    const stand = spawn.clone().addScaledVector(line, -4.3);
    const stride = Math.sin(age * 24) * (1 - approach);
    cpo.root.visible = age < .20;
    cpoRunner.root.visible = age >= .20;
    cpoRunner.root.position.copy(origin).setY(0).lerp(stand, approach).addScaledVector(right, Math.sin(age * 83) * .055 * shake);
    cpoRunner.root.position.y = Math.abs(stride) * .12 + Math.abs(Math.sin(age * 27)) * .10 * shake;
    // While fuming, Naser turns to the camera with the banana held behind, so the red face is in full view.
    const fume = T.MathUtils.smoothstep(age, .80, 1.05) * (1 - T.MathUtils.smoothstep(age, 2.16, 2.36));
    const aim = Math.atan2(line.x, line.z);
    const toCamera = Math.atan2(down.x, down.z) - aim;
    cpoRunner.root.rotation.y = aim + Math.atan2(Math.sin(toCamera), Math.cos(toCamera)) * .85 * fume;
    cpoRunner.root.scale.setScalar(1 + rage * .30);
    cpoRunner.head.rotation.x = -.26 * shake;
    cpoRunner.head.rotation.z = Math.sin(age * 71) * .07 * shake;
    cpoRunner.head.scale.setScalar(1 + rage * .22);
    cpoRunner.mouth.scale.y = .02 + rage * .10;
    cpoRunner.brows.forEach((brow, i) => { brow.rotation.z = (i ? 1 : -1) * (.11 + rage * .42); });
    rageSkin.color.setRGB(1 + rage * .35, 1 - rage * .62, 1 - rage * .66);
    for (let i = 0; i < 2; i++) {
      cpoRunner.legs[i].rotation.x = (i ? 1 : -1) * stride * .69;
      cpoRunner.arms[i].rotation.x = -.39 - raise * 1.04 - rage * .35 * (1 - strike) + strike * .64;
    }
    giantBanana.visible = raise > 0 && exit < 1;
    giantBanana.position.copy(cpoRunner.root.position).addScaledVector(line, .27).addScaledVector(down, -1.0 * fume).addScaledVector(right, .55 * fume);
    giantBanana.position.y += 1.31 * (1 + rage * .30);
    giantBanana.rotation.set(.06, -Math.atan2(line.z, line.x), .24 + raise * .91 + rage * .22 * (1 - strike) - strike * 1.62, 'YZX');
    giantBanana.scale.setScalar((.50 + raise * (bananaSize - .50)) * (1 - exit * .86));
    const face = cpoRunner.root.position.clone();
    face.y += 1.62 * (1 + rage * .30);
    rageShow.root.visible = age > .92 && age < shot.impactAt + .10;
    rageShow.root.position.copy(face);
    rageShow.root.position.y += 1.55;
    rageShow.root.position.addScaledVector(right, Math.sin(age * 90) * .05 * shake);
    rageShow.root.quaternion.copy(camera.quaternion);
    rageShow.root.scale.setScalar(.55 + .60 * T.MathUtils.smoothstep(age, .92, 2.2));
    const word = Math.min(3, Math.floor((age - .92) / .33));
    rageShow.words.forEach((item, i) => { item.visible = i === word; });
    rageShow.steam.forEach((puff, i) => {
      const drift = (age * 1.9 + i / 6) % 1;
      puff.visible = rage > .25 && strike < .5;
      puff.position.copy(face).addScaledVector(right, (i % 2 ? 1 : -1) * (.42 + drift * .95));
      puff.position.y += .05 + drift * .5;
      puff.scale.setScalar((.07 + drift * .17) * rage);
    });
    victim.head.rotation.x = -.31 * recoil;
    victim.head.rotation.z = recoil * Math.sin(age * 21) * .18;
    victim.torso.position.y = (shot.competitive ? 1.02 : .81) - recoil * .13;
    victim.mouth.scale.y = .023 + recoil * .071 + rage * .03;
    for (const arm of victim.arms) arm.rotation.x = -Math.max(recoil * .93, rage * .75);
    focus.copy(origin).lerp(spawn.clone().addScaledVector(line, -1.9).setY(1.75), approach);
  }

  // Banana pulp on the lens: a burst of yellow blobs that drip and slide off the screen.
  function splashBanana() {
    const unit = Math.min(width, height);
    const spread = (from, to) => from + random() * (to - from);
    const blob = (x, y, r) => {
      const points = Array.from({ length: 18 }, (_, i) => {
        const angle = i * Math.PI / 9;
        const reach = r * (i % 2 ? spread(.62, .80) : spread(.95, 1.38));
        return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
      });
      const middle = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
      return `M${middle(points[17], points[0])}` + points.map((point, i) =>
        `Q${point[0].toFixed(1)} ${point[1].toFixed(1)} ${middle(point, points[(i + 1) % 18])}`).join('') + 'Z';
    };
    const spots = [[.5, .42, .30], [.13, .20, .19], [.87, .17, .21], [.10, .72, .20], [.90, .70, .19], [.34, .90, .15], [.68, .88, .17], [.36, .10, .13], [.66, .13, .11]];
    byId('banana-splash').innerHTML = `<svg viewBox="0 0 ${width} ${height}">${spots.map(([sx, sy, size], i) => {
      const x = (sx + spread(-.03, .03)) * width, y = (sy + spread(-.03, .03)) * height, r = size * unit;
      const drips = [-.45, .05, .5].map(side => {
        const w = r * spread(.13, .24), length = r * spread(.9, 1.9);
        return `<rect class="drip" x="${x + side * r - w / 2}" y="${y}" width="${w}" height="${length}" rx="${w / 2}"/>`;
      }).join('');
      const drops = Array.from({ length: 5 }, () => {
        const angle = random() * 7, away = r * spread(1.35, 1.95);
        return `<circle cx="${x + Math.cos(angle) * away}" cy="${y + Math.sin(angle) * away}" r="${r * spread(.05, .13)}"/>`;
      }).join('');
      return `<g class="splat" style="--late:${i ? spread(.02, .12).toFixed(2) : 0}s;transform-origin:${x}px ${y}px">${drips}<path d="${blob(x, y, r)}"/>${drops}
        <path class="shine" d="${blob(x - r * .16, y - r * .18, r * .52)}"/></g>`;
    }).join('')}</svg>`;
  }

  function drawFilmEffects(shot, pulse) {
    const { age, spawn, color } = shot;
    const yell = shot.kind === 'yell';
    filmLight.color.setHex(color);
    filmLight.position.set(spawn.x, yell ? 1.1 : .62, spawn.z);
    const demon = shot.kind === 'imp';
    if (demon) setGloom(filmBlend(shot));
    filmLight.distance = demon ? 13 : 5.6;
    if (demon) filmLight.position.y = 2.2;
    filmLight.intensity = filmBlend(shot) * (4 + pulse * 8) * (demon ? 5 + Math.sin(age * 27) : 1);
    casterBeam.visible = true;
    casterBeam.material.color.setHex(color);
    casterBeam.material.opacity = filmBlend(shot) * (.62 + pulse * .3);
    casterBeam.position.set(shot.origin.x, .02, shot.origin.z);
    filmRings.forEach((ring, i) => {
      const emerge = T.MathUtils.clamp((age - .12 - i * .13) / .82, 0, 1);
      ring.visible = !yell && emerge > 0 && age < 1.93;
      ring.material.color.setHex(i === 1 ? 0xffffff : color);
      ring.material.opacity = (1 - emerge * .55) * filmBlend(shot);
      ring.position.set(spawn.x, .05 + i * .037, spawn.z);
      ring.scale.setScalar(.58 + i * .17 + emerge * .58);
    });
    sparkPaint.color.setHex(shot.spark);
    filmSparks.forEach((spark, i) => {
      const trail = (age * 1.14 + i / filmSparks.length) % 1;
      const angle = i * 2.399 + age * (yell ? 2 : 3.6);
      const radius = yell ? .29 + trail * 1.55 : .7 + trail * .62;
      spark.visible = age > .20 && age < shot.length - .16;
      spark.position.set(spawn.x + Math.cos(angle) * radius, .34 + trail * (yell ? 1.82 : 2.35), spawn.z + Math.sin(angle) * radius);
      spark.scale.setScalar((1 - trail) * (.053 + pulse * .051) + .02);
    });
  }

  function updateCinematic(dt) {
    const shot = cinematic;
    if (shot.kind === 'intro') { updateIntro(shot, dt); return; }
    shot.age += dt * filmPace;
    const age = shot.age;
    const pulse = Math.max(0, 1 - Math.abs(age - shot.impactAt) / .23);
    if (!shot.hit && !shot.blocked && age >= shot.impactAt) {
      const strikesCto = ['imp', 'trader', 'cookies', 'delivery', 'bats', 'plane', 'pizza', 'stamp'].includes(shot.kind) ||
        (shot.kind === 'banana-bonk' && shot.competitive);
      shot.blocked = strikesCto && blockIronHit(true);
    }
    const recoil = shot.blocked ? 0 : T.MathUtils.smoothstep(age, shot.impactAt, shot.impactAt + .13) *
      (1 - T.MathUtils.smoothstep(age, shot.impactAt + .18, shot.length));
    if (shot.kind === 'yell') {
      const voice = T.MathUtils.smoothstep(age, .18, .55) * (1 - T.MathUtils.smoothstep(age, 1.45, 1.80));
      const blast = age - shot.impactAt;
      const force = quakeForce(blast);
      drawShockwave(shot.spawn.x, shot.spawn.z, blast);
      quake.draw(blast);
      // Every bench rattles on its own beat, and the CTO tries to stay standing.
      poseOffice(bench => {
        const beat = bench.home.x * 3 + bench.home.z;
        return { y: Math.abs(Math.sin(blast * 21 + beat)) * .26 * force, roll: Math.sin(blast * 27 + beat) * .055 * force, yaw: Math.sin(blast * 19 + beat) * .05 * force, x: Math.sin(blast * 33 + beat) * .07 * force };
      });
      player.root.position.y = Math.abs(Math.sin(blast * 15)) * .30 * force;
      player.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(blast * 15 + i * Math.PI) * .55 * force; });
      player.arms.forEach((arm, i) => { arm.rotation.x = -.5 * force; arm.rotation.z = (i ? 1 : -1) * (1.25 + .35 * Math.sin(blast * 17 + i * 2)) * force; });
      shot.caster.head.rotation.x = -.39 * voice;
      shot.caster.mouth.scale.y = .018 + (.106 + Math.sin(age * 32) * .014) * voice;
      for (const arm of shot.caster.arms) arm.rotation.x = -.92 * voice;
      for (const person of crew) {
        if (person === shot.caster) continue;
        person.head.rotation.x = .22 * recoil;
        for (const arm of person.arms) arm.rotation.x = -1.12 * recoil;
      }
    } else if (shot.kind === 'imp') drawImpShot(shot);
    else if (shot.kind === 'trader') drawTraderShot(shot);
    else if (shot.kind === 'massage') drawMassageShot(shot);
    else if (shot.kind === 'cookies') drawCookieShot(shot);
    else if (shot.kind === 'silent-film') drawSilentFilm(shot);
    else if (shot.kind === 'banana-bonk') drawBananaShot(shot, recoil);
    else if (shot.kind === 'drag') drawDragShot(shot);
    else if (shot.kind === 'delivery') drawDeliveryShot(shot);
    else if (shot.kind === 'stamp') drawStampShot(shot);
    else if (shot.kind === 'disco') drawDiscoShot(shot, dt);
    else if (shot.kind === 'bats') drawBatShot(shot);
    else if (shot.kind === 'plane') drawPlaneShot(shot);
    else if (shot.kind === 'pizza') drawPizzaShot(shot);
    else if (shot.kind === 'cat') {
      drawCatShot(shot);
      cuePace = filmPace;
      applyRapidHits(shot, catSwipeCount, catSwipeGap, 'swipes');
    } else if (shot.kind === 'cash-gun') {
      drawCashShot(shot);
      cuePace = filmPace;
      applyRapidHits(shot, cashShotCount, cashShotGap, 'bills');
    }
    if (shot.kind === 'yell' || shot.kind === 'imp') {
      player.root.rotation.z = shot.playerTilt - (shot.kind === 'yell' ? .28 * Math.cos((age - shot.impactAt) * 9) : 1.05) * recoil;
      player.head.rotation.x = -.30 * recoil;
      if (recoil > .01) player.mouth.scale.y = .025 + .075 * recoil;
    }
    drawFilmEffects(shot, pulse);
    cinemaPanel.style.setProperty('--film-blend', filmBlend(shot));
    cinemaPanel.style.setProperty('--impact-glow', pulse * (reducedMotion ? .14 : .29));
    if (!shot.hit && !shot.blocked && age >= shot.impactAt) {
      shot.hit = true;
      cuePace = filmPace;
      const filmDamage = amount => {
        shot.damage = shot.competitive ? Math.round(amount * .72) : amount;
        damage(shot.damage, true);
      };
      if (shot.kind === 'yell') {
        quake.start(shot.spawn.x, shot.spawn.z);
        for (const person of crew) {
          if (person !== shot.caster) person.fearUntil = time + 2.8;
        }
        slowedUntil = Math.max(slowedUntil, time + 1.30);
      } else if (shot.kind === 'imp') {
        slowedUntil = Math.max(slowedUntil, time + .57);
        filmDamage(14);
      } else if (shot.kind === 'trader') {
        playClips([{ clip: 'moneyCrash' }]);
        for (const note of [1320, 1980, 2640]) beep(note, note * .995, .55, .022, 'sine', .85);
        filmDamage(8);
      } else if (shot.kind === 'massage') {
        ironHits = ironCapacity;
      } else if (shot.kind === 'banana-bonk') {
        if (shot.competitive) filmDamage(8);
        else {
          shot.victim.bonkedUntil = time + 2.6;
          if (shot.victim.focusUntil > time) shot.victim.focusUntil += 2.6;
        }
        playClips([{ clip: 'bananaBonk' }]);
        splashBanana();
      } else if (shot.kind === 'drag') {
        resized = shot.resize;
        resizeUntil = time + resizeLength;
        beep(1180, 1180, .05, .045, 'square');
        beep(1560, 1560, .07, .04, 'square', .07);
      } else if (shot.kind === 'cookies') {
        playClips([{ clip: 'bananaBonk', rate: .6 }]);
        filmDamage(6);
      } else if (shot.kind === 'delivery') {
        playClips([{ clip: 'bananaBonk', rate: .7 }]);
        filmDamage(10);
      } else if (shot.kind === 'disco') {
        danceClock = 0;
        nextNote = 0;
      } else if (shot.kind === 'bats') {
        landBats();
        filmDamage(8);
      } else if (shot.kind === 'plane') {
        playClips([{ clip: 'bananaBonk', rate: .55 }]);
        beep(170, 38, .42, .070, 'square');
        for (let i = 0; i < 6; i++) beep(900 - i * 90, 300, .06, .026, 'square', .10 + i * .07);
        filmDamage(12);
      } else if (shot.kind === 'pizza') {
        playClips([{ clip: 'bananaBonk', rate: .8 }]);
        beep(420, 90, .26, .050, 'triangle', .04);
        filmDamage(5);
      } else if (shot.kind === 'stamp') {
        playClips([{ clip: 'bananaBonk', rate: .5 }, { clip: 'bananaBonk', rate: .45, delay: .56 }]);
        beep(130, 42, .25, .06, 'triangle');
        beep(130, 42, .25, .06, 'triangle', .56);
        paperUntil = time + (shot.competitive ? 2.5 : paperLength);
        filmDamage(6);
      }
    }
    cuePace = 1;
    if (age < shot.length) return;
    closeCinematic();
    if (health <= 0) { finish(false); return; }
    nextAutomaticFilmAt = time + (competitive ? 4.5 : .98);
    nextPlayerCastAt = time + filmBreather;
    if (shot.hits && !shot.damage) shot.blocked = true;
    if (shot.blocked) {
      showPrompt('<b>Iron armor!</b> Hit blocked.', 1.45);
      return;
    }
    setBack(shot.kind);
    if (shot.kind === 'trader') launchMarket(shot.competitive ? 2.5 : goldLength);
    if (shot.kind === 'drag') pop('Snapped to grid!', player.root.position.x, 1.7, player.root.position.z, 'neutral');
    if (shot.kind === 'cookies') {
      releaseCookies(shot);
      showPrompt(`<b>Cookies accepted!</b> −${shot.damage} HP. The tracking cookies follow you. Lash them!`, 2.2);
      return;
    }
    if (shot.kind === 'disco') quietUntil = discoUntil = time + (shot.competitive ? 5 : discoLength);
    if (shot.kind === 'bats') {
      batsUntil = time + batLength;
      quietUntil = time + 5;
    }
    if (shot.kind === 'banana-bonk') {
      const { x, z, role, label } = shot.victim.spec;
      pop('BONK!', x, 2.24, z, 'neutral');
      confetti(x, 1.58, z, 0xffd65f, 16);
      const result = shot.competitive ? `The CTO is dazed. −${shot.damage} HP.` : `${label ?? role} is dizzy.`;
      showPrompt(`<b>Big Banana Bonk!</b> ${result}`, 1.55);
      return;
    }
    const notices = {
      yell: '<b>Office earthquake!</b> Everyone is shaken.',
      imp: '<b>Inferno strike!</b> −14 HP.',
      trader: '<b>Solid gold CTO!</b> −8 HP. Grab the green bills. The pink ones are fake.',
      'silent-film': '<b>Silent film.</b> Sound returns when the film ends.',
      'cash-gun': `<b>Cash cannon!</b> Eight bills. −${shot.damage} HP.`,
      massage: '<b>Iron armor!</b> Mahdi’s armor blocks the next 10 hits.',
      cat: `<b>Claw rush!</b> Ten swipes. −${shot.damage} HP.`,
      disco: shot.competitive ? '<b>Karaoke break!</b> The CTO moves slower while the office dances.' : '<b>Karaoke break!</b> Nobody throws. Lash on the beat for +20 pts.',
      plane: '<b>Boyfriend Airlines!</b> −12 HP. Aidin has a very protective boyfriend.',
      pizza: '<b>Pizza delivery!</b> −5 HP. Eat the slices on the floor for +4 HP each.',
      bats: '<b>Night of the bats!</b> −8 HP. Lash to scare them off your screen.',
      delivery: '<b>Delivered, right to the CTO!</b> −10 HP. Open the parcels for prizes.',
      drag: shot.resize?.notice,
      stamp: '<b>Failed QA!</b> −6 HP. You’re paper-thin, so throws fly right past you.',
    };
    showPrompt(shot.damage ? notices[shot.kind]?.replace(/−\d+ HP/, `−${shot.damage} HP`) : notices[shot.kind], 1.45);
  }

  function beep(start, end, duration, volume, shape = 'sine', delay = 0) {
    if (replaying || muted || silentFilmUntil || !audio || audio.state !== 'running') return;
    duration /= cuePace;
    const at = audio.currentTime + delay / cuePace;
    const tone = audio.createOscillator();
    const envelope = audio.createGain();
    tone.type = shape;
    tone.frequency.setValueAtTime(start, at);
    tone.frequency.exponentialRampToValueAtTime(end, at + duration);
    envelope.gain.setValueAtTime(.001, at);
    envelope.gain.exponentialRampToValueAtTime(volume * beepVolume, at + .014);
    envelope.gain.exponentialRampToValueAtTime(.001, at + duration);
    tone.connect(envelope).connect(effectsOutput);
    trackSound(tone, envelope);
    tone.start(at);
    tone.stop(at + duration + .02);
  }

  function distanceTo(person) {
    const p = player.root.position;
    return Math.hypot(person.spec.x - p.x, person.spec.z - p.z);
  }

  function nearest(radius) {
    let best = null;
    let bestDistance = radius;
    for (const person of crew) {
      const distance = distanceTo(person);
      if (distance < bestDistance) {
        best = person;
        bestDistance = distance;
      }
    }
    return best;
  }

  function ticketGoal(team) {
    return bonusTeams.includes(team) || bonusTime ? 1 : rounds[sprint].needs[team.index];
  }

  function deskDone(team) {
    return team.tickets >= ticketGoal(team);
  }

  function sprintShipped() {
    return requiredTeams.every(deskDone);
  }

  function isFocused(person) {
    return person.team && time < person.focusUntil && !deskDone(person.team);
  }

  function armored(person) {
    return person.armorHits > 0 && time < person.armorUntil;
  }

  function inRoom(x, z) {
    return x >= -7.75 && x <= 7.77 && z >= -5.2 && z <= 5.38;
  }

  // When gravity returns over a desk, drift to the nearest clear floor before touching down.
  function canWalk(x, z) {
    const radius = .275;
    if (!inRoom(x, z)) return false;
    for (const obstacle of blocks) {
      if (Math.abs(x - obstacle.x) < obstacle.halfWidth + radius && Math.abs(z - obstacle.z) < obstacle.halfDepth + radius) return false;
    }
    for (const person of crew) {
      if (Math.hypot(x - person.spec.x, z - person.spec.z) < .62) return false;
    }
    return true;
  }

  // Tiny legs take tiny steps, and solid gold is heavy.
  function walkPace() {
    return (time < resizeUntil ? resized.pace : 1) * (time < slow.until ? slow.pace : 1) * (time < dazedUntil ? .8 : 1) *
      (time < secondWindUntil ? 1.25 : 1);
  }

  // Runs after every special ability, so none of them leaves the CTO untouched.
  function setBack(kind) {
    const cost = setbacks[kind];
    if (!cost) return;
    const p = player.root.position;
    if (cost.slow) {
      const duration = competitive ? Math.min(cost.slow, 5) : cost.slow;
      slow = { until: time + duration, pace: time < slow.until ? Math.min(slow.pace, cost.pace) : cost.pace };
    }
    if (cost.dazed) dazedUntil = time + cost.dazed;
    if (cost.weak) weakUntil = Math.max(weakUntil, time + cost.weak);
    pop(cost.slow ? `${Math.round((1 - cost.pace) * 100)}% slower!` : cost.dazed ? 'Dazed!' : 'Half lash power!', p.x, 2.75, p.z, 'hurt');
  }

  function slidePlayer(p, direction, stride) {
    const x = p.x + direction.x * stride;
    const z = p.z + direction.z * stride;
    const freeX = canWalk(x, p.z);
    if (freeX) p.x = x;
    const freeZ = canWalk(p.x, z);
    if (freeZ) p.z = z;
    // Round off desk corners: when the way ahead is clear a small step to one side, drift that way.
    if (!freeX && Math.abs(direction.x) > .5 && Math.abs(direction.z) < .45) nudge(p, x, 0, 0, stride * (1 - Math.abs(direction.z)));
    else if (!freeZ && Math.abs(direction.z) > .5 && Math.abs(direction.x) < .45) nudge(p, 0, z, stride * (1 - Math.abs(direction.x)), 0);
  }

  function nudge(p, x, z, stepX, stepZ) {
    for (const reach of [.18, .36, .54]) {
      for (const side of [-1, 1]) {
        const clear = stepX ? canWalk(p.x + side * reach, z) : canWalk(x, p.z + side * reach);
        if (!clear || !canWalk(p.x + side * stepX, p.z + side * stepZ)) continue;
        p.x += side * stepX;
        p.z += side * stepZ;
        return;
      }
    }
  }

  function localMovement() {
    return [
      T.MathUtils.clamp(joyX + Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')), -1, 1),
      T.MathUtils.clamp(joyY + Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp')), -1, 1),
    ];
  }

  function walkingSpeed() {
    return (time < slowedUntil ? 3.45 : time < paperUntil ? 5 : 6.1) * walkPace();
  }

  function movementDirection(direction, horizontal, vertical, magnitude) {
    direction.copy(right).multiplyScalar(horizontal).addScaledVector(down, vertical).divideScalar(Math.max(1, magnitude));
    // A dazed CTO weaves from side to side.
    if (time < dazedUntil) direction.applyAxisAngle(up, Math.sin(time * 4.2) * .75);
  }

  function move(dt, horizontal, vertical) {
    const slipAge = time - slippedAt;
    if (slipAge < slipLength) {
      slidePlayer(player.root.position, slipDir, Math.max(0, 1 - slipAge / .38) * dt * 5.3);
      speed = T.MathUtils.damp(speed, 0, 15, dt);
      return;
    }
    const magnitude = Math.hypot(horizontal, vertical);
    if (magnitude > .06) {
      movementDirection(flatDir, horizontal, vertical, magnitude);
      slidePlayer(player.root.position, flatDir, dt * walkingSpeed());
      facing = Math.atan2(flatDir.x, flatDir.z);
    }
    speed = T.MathUtils.damp(speed, Math.min(1, magnitude), 15, dt);
    walkTime += dt * speed * 13.8;
    if (speed > .7 && time >= nextDustAt) {
      nextDustAt = time + .13;
      const p = player.root.position;
      particle(0xfffdf7, p.x - flatDir.x * .3, .09, p.z - flatDir.z * .3, -flatDir.x * .7 + random() * .5 - .25, 1.15, -flatDir.z * .7, .36, .095);
    }
  }

  const pathSteps = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function planAiPath(goals) {
    const p = player.root.position;
    const stride = .42;
    const range = Math.min(3.0, lashReach() - .2);
    const start = { column: 0, row: 0, x: p.x, z: p.z, previous: null };
    const queue = [start];
    const visited = new Set([0]);
    for (let i = 0; i < queue.length; i++) {
      const point = queue[i];
      if (goals.some(({ spec }) => Math.hypot(spec.x - point.x, spec.z - point.z) <= range)) {
        const route = [];
        for (let node = point; node.previous; node = node.previous) route.push(node);
        return route;
      }
      for (const [dx, dz] of pathSteps) {
        const column = point.column + dx, row = point.row + dz;
        const key = column + row * 100;
        if (visited.has(key)) continue;
        visited.add(key);
        const x = p.x + column * stride, z = p.z + row * stride;
        if (canWalk(x, z) && canWalk((x + point.x) / 2, (z + point.z) / 2)) {
          queue.push({ column, row, x, z, previous: point });
        }
      }
    }
    return [];
  }

  function aiDodge() {
    const p = player.root.position;
    const protectedFromThrows = ironHits > 0 || time < goldUntil || time < paperUntil;
    const threats = protectedFromThrows ? [] : flying.filter(({ prop, destination, born, duration }) =>
      prop.hp && time < born + duration && born + duration - time < .49 &&
      Math.hypot(destination.x - p.x, destination.z - p.z) < prop.radius + .34);
    if (!threats.length) return null;
    let best = null;
    let clearance = -Infinity;
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      const x = Math.cos(angle), z = Math.sin(angle);
      const stride = 1.05 * walkPace();
      if (![.25, .55, 1].every(fraction => canWalk(p.x + x * stride * fraction, p.z + z * stride * fraction))) continue;
      const margin = Math.min(...threats.map(({ prop, destination }) => Math.hypot(
        destination.x - p.x - x * stride, destination.z - p.z - z * stride,
      ) - prop.radius));
      if (margin > clearance) {
        clearance = margin;
        best = { x, z };
      }
    }
    return best;
  }

  function aiMovement() {
    const p = player.root.position;
    const goals = adults.filter(person => requiredTeams.includes(person.team) && !deskDone(person.team));
    const reachable = goals.filter(person => distanceTo(person) < lashReach());
    if (health <= 67) useCtoExtra('special1');
    else if (reachable.filter(person => distanceTo(person) <= extraAbilities.Farshad[1].radius).length >= 2) useCtoExtra('special2');
    if (readyAt(nextAiLash) && (reachable.length || cookies.length || time < batsUntil)) {
      const target = reachable.find(person => !isFocused(person)) ?? reachable[0];
      lash(target);
      nextAiLash = time + .29;
    }
    const dodge = aiDodge();
    if (dodge) return [dodge.x * right.x + dodge.z * right.z, dodge.x * down.x + dodge.z * down.z];
    if (reachable.length || !goals.length) return [0, 0];
    if (readyAt(nextAiPath)) {
      aiPath = planAiPath(goals);
      nextAiPath = time + .48;
    }
    while (aiPath.length && Math.hypot(aiPath.at(-1).x - p.x, aiPath.at(-1).z - p.z) < .13) aiPath.pop();
    const next = aiPath.at(-1);
    if (!next) return [0, 0];
    const x = next.x - p.x, z = next.z - p.z;
    const distance = Math.hypot(x, z);
    return [(x * right.x + z * right.z) / distance, (x * down.x + z * down.z) / distance];
  }

  function showPrompt(text, duration = 0) {
    if (duration) noticeUntil = time + duration;
    if (text === currentPrompt) return;
    currentPrompt = text;
    byId('prompt').innerHTML = text;
    byId('prompt').hidden = !text;
  }

  function pop(text, x, y, z, style = '') {
    const item = document.createElement('div');
    item.className = `burst ${style}`;
    const span = document.createElement('span');
    span.textContent = text;
    item.append(span);
    labels.append(item);
    const caption = { item, x, y, z, born: time };
    captions.push(caption);
    return caption;
  }

  function resetBonusLap() {
    for (const team of requiredTeams) team.tickets = 0;
    for (const person of adults) {
      if (bonusTeams.includes(person.team)) continue;
      person.focusUntil = 0;
      person.ticketCaption = null;
    }
  }

  function openBonusTime() {
    bonusTime = true;
    sprintsMet++;
    score += 100;
    health = Math.min(100, health + 9);
    deadline = Math.max(deadline, time + (competitive ? 3 : 8));
    resetBonusLap();
    const p = player.root.position;
    confetti(p.x, 1.3, p.z, 0xdeed87, 18);
    showPrompt('<b>Sprint shipped! +100 pts.</b> Start another lap for bonus points.', 2.1);
  }

  function particle(color, x, y, z, vx, vy, vz, life, size = .048) {
    if (particles.length >= 85) return;
    const object = ball(scene, color, size, size * 1.32, size, x, y, z);
    object.castShadow = object.receiveShadow = false;
    particles.push({ object, vx, vy, vz, born: time, life, size });
  }

  function confetti(x, y, z, color, count = 9) {
    const offset = random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const angle = offset + i * 2.399;
      particle(color, x, y, z, Math.cos(angle) * (1.6 + random()), 1.5 + random() * 2.6,
        Math.sin(angle) * (1.6 + random()), .37 + random() * .39, .032 + random() * .025);
    }
  }

  function spillBlood(person) {
    if (bloodSpills.length >= 18) removeBloodSpill(bloodSpills.shift());
    const { x, z } = person.spec;
    const group = new T.Group();
    const stain = new T.MeshBasicMaterial({ color: 0xa21e33, transparent: true, depthWrite: false, toneMapped: false });
    group.name = 'Lash blood spill';
    scene.add(group);
    const drops = Array.from({ length: 8 }, (_, i) => {
      const radius = .035 + random() * .034;
      const object = ball(group, bloodDrop, radius, radius * 1.42, radius, x + .14, 1.44, z + .22);
      object.castShadow = object.receiveShadow = false;
      return { object, radius, vx: (i - 3.5) * .28, vy: 1.15 + random() * 1.1, vz: 2.6 + random() * .83 };
    });
    bloodSpills.push({ group, drops, stain, createdAt: ambienceTime });
  }

  function removeBloodSpill(spill) {
    spill.group.removeFromParent();
    spill.stain.dispose();
  }

  function updateInjuries(dt) {
    for (let i = bloodSpills.length - 1; i >= 0; i--) {
      const spill = bloodSpills[i];
      const remaining = recoveryTime - (ambienceTime - spill.createdAt);
      if (remaining <= 0) {
        removeBloodSpill(spill);
        bloodSpills.splice(i, 1);
        continue;
      }
      spill.stain.opacity = .92 * Math.min(1, remaining / 1.3);
      for (const drop of spill.drops) {
        if (!drop.object) continue;
        const position = drop.object.position;
        position.x += drop.vx * dt;
        position.y += (drop.vy - 4.6 * dt) * dt;
        position.z += drop.vz * dt;
        drop.vy -= 9.2 * dt;
        if (position.y > .024) continue;
        const stain = new T.Mesh(stainGeometry, spill.stain);
        stain.position.set(position.x, .014, position.z);
        stain.rotation.set(-Math.PI / 2, 0, random() * Math.PI);
        stain.scale.set(drop.radius * 2.9, drop.radius * 2.0, 1);
        spill.group.add(stain);
        spill.group.remove(drop.object);
        drop.object = null;
      }
    }
  }

  function work(person, amount) {
    const team = person.team;
    if (nextRoundAt !== Infinity || deskDone(team)) return;
    const before = Math.floor(team.tickets + 1e-6);
    const goal = ticketGoal(team);
    const progress = team.tickets + amount;
    team.tickets = progress + 1e-6 >= goal ? goal : progress;
    if (Math.floor(team.tickets + 1e-6) <= before) return;
    const { x, z } = person.spec;
    confetti(x, 1.46, z, 0xbde376, 7);
    beep(550, 710, .105, .037, 'triangle');
    beep(775, 940, .12, .031, 'triangle', .086);
    if (team === designTeam) {
      const heal = Math.min(designBonusHp, 100 - health);
      health += heal;
      score += 40;
      pop(heal ? `+${heal} HP · +40 pts` : '+40 pts', x, 2.17, z);
      return;
    }
    if (team === productTeam) {
      const extra = bonusTime ? 0 : scopeCut;
      deadline += extra;
      score += 40;
      pop(extra ? `Scope cut! +${extra} s` : '+40 pts', x, 2.17, z);
      return;
    }
    if (bonusTime) {
      score += 45;
      pop('+45 pts', x, 2.17, z);
    } else {
      tickets++;
      score += 30;
      const previous = person.ticketCaption;
      if (previous && time - previous.born < .36) {
        previous.ticketCount++;
        previous.item.firstElementChild.textContent = `+${previous.ticketCount} tickets`;
        previous.born = time;
      } else {
        person.ticketCaption = pop('+1 ticket', x, 2.07, z);
        person.ticketCaption.ticketCount = 1;
      }
    }
    if (!sprintShipped()) return;
    if (bonusTime) {
      score += 70;
      const bonusHeal = competitive ? 2 : 5;
      health = Math.min(100, health + bonusHeal);
      resetBonusLap();
      showPrompt(`<b>Bonus lap!</b> +70 pts and up to ${bonusHeal} HP.`, 1.55);
    } else {
      openBonusTime();
    }
  }

  function scoreComboHit(person) {
    comboHits = person === comboTarget && time - lastComboHit < comboWindow ? comboHits + 1 : 1;
    comboTarget = person;
    lastComboHit = time;
    comboAward = Math.min(80, (comboHits - 1) * 10);
    score += comboAward;
    if (comboHits === 5 || comboHits === 10) {
      beep(610, 945, .11, .028, 'triangle');
    }
  }

  function lashReach() {
    return lashRange * (time < resizeUntil ? resized.reach : 1);
  }

  function clickTarget(event) {
    const rect = canvas.getBoundingClientRect();
    let closestClick = event.pointerType === 'touch' ? 49 : 66;
    let target;
    for (const person of crew) {
      const { x, z } = person.spec;
      projectVector.set(x, (person.spec.guest ? 1.26 : 1.35) + person.lift, z).project(camera);
      const px = rect.left + (projectVector.x * .5 + .5) * width;
      const py = rect.top + (.5 - projectVector.y * .5) * height;
      const bodyY = T.MathUtils.clamp(event.clientY, py - height / cameraWidth * .54, py + height / cameraWidth * .37);
      const diff = Math.hypot(event.clientX - px, event.clientY - bodyY);
      if (diff < closestClick) { target = person; closestClick = diff; }
    }
    return target;
  }

  function lash(requested) {
    if (phase !== 'play' || paused || cinematic || time - slippedAt < slipLength) return;
    if (competitive && lastLash >= 0 && !readyAt(lastLash + competitiveLashGap)) return;
    const reach = lashReach();
    const target = requested ? (distanceTo(requested) <= reach ? requested : null) : nearest(reach);
    lastLash = time;
    lashAim = facing;
    lashLength = reach;
    lashSide *= -1;
    playClips([{ clip: 'lash', voice: 'lash' }]);
    lashCookies();
    shooBats();
    if (!target || target.spec.guest) return;
    const { x, z } = target.spec;
    const p = player.root.position;
    lashAim = facing = Math.atan2(x - p.x, z - p.z);
    lashLength = distanceTo(target);
    player.root.rotation.y = lashAim;
    if (target.spec.immune) {
      pop('Immune!', x, 2.01, z, 'neutral');
      showPrompt('<b>CPO rule</b> · The lash bounces off. He just keeps typing.', 1.75);
      beep(460, 300, .12, .035, 'triangle');
      return;
    }
    const team = target.team;
    // Desks can be worked in any order. A finished desk still reacts and earns combo points.
    const canWork = nextRoundAt === Infinity && !deskDone(team);
    if (armored(target)) {
      target.armorHits--;
      const broken = target.armorHits === 0;
      if (broken) score += 15;
      hitStars.hit(x, 1.3, z + .4, time, .8, 0x8fe9f2);
      pop(broken ? 'Armor off! +15 pts' : 'Clang!', x, 2.18, z, 'neutral');
      confetti(x, 1.38, z, 0xb8ddf9, broken ? 11 : 5);
      beep(710, 270, .14, .052, 'triangle');
      return;
    }
    if (time < discoUntil && onBeat()) {
      score += 20;
      pop('On beat! +20 pts', x, 2.75, z);
    }
    scoreComboHit(target);
    punchAt = time;
    hitStars.hit(x + .12, target.spec.guest ? 1.1 : 1.36, z + .35, time, .72 + Math.min(comboHits, 8) * .045, comboHits >= 5 ? brand.coral : brand.saffron);
    target.laughUntil = 0;
    playClips([{ clip: 'developer', delay: .06, rate: target.pitch, voice: target.index }]);
    target.healAt = ambienceTime + recoveryTime;
    target.flinchUntil = time + .27;
    target.specialBlockedUntil = time + specialHitLockout;
    if (canWork) {
      target.focusUntil = time + rounds[sprint].focus;
      const power = time < weakUntil ? weakLash : 1;
      score += 10 * power;
      work(target, .40 * power);
    }
    if (ambienceTime - target.lastSpillAt >= .22) {
      target.lastSpillAt = ambienceTime;
      spillBlood(target);
      pop('Wah!', x + .27, 2.25, z, 'neutral');
      confetti(x, 1.42, z, 0x8ad7fa, 5);
    }
    if (!target.human && target === mahshid && comboHits % 5 === 0) {
      earthquakePending = true;
    }
  }

  function launchProp(person, prop, destination, playerThrow = false) {
    const { x, z } = person.spec;
    const object = makeProp(scene, prop.kind);
    const origin = new T.Vector3(x, 1.18, z + .33);
    object.position.copy(origin);
    const ring = worldRing(prop.radius, prop.warning ?? 0xff5a54, .05);
    ring.material.transparent = true;
    ring.material.depthWrite = false;
    ring.visible = true;
    addZone(ring, prop.radius, prop.warning ?? 0xff665d);
    ring.position.set(destination.x, .025, destination.z);
    const duration = prop.flight + Math.min(origin.distanceTo(destination) * .021, .18) - sprint * .036;
    flying.push({ object, origin, destination, ring, born: time, duration, prop, person, playerThrow });
    person.laughUntil = time + .67;
  }

  function aimedFloor(lead) {
    const p = player.root.position;
    return new T.Vector3(T.MathUtils.clamp(p.x + flatDir.x * lead, -7.9, 7.9), .17,
      T.MathUtils.clamp(p.z + flatDir.z * lead, -5.25, 5.5));
  }

  function addBug(spot, i) {
    const object = makeProp(scene, 'bug');
    object.position.set(spot.x, .035, spot.z);
    object.scale.setScalar(1.28);
    const danger = new T.Mesh(zoneDisc, bugWarning);
    danger.scale.setScalar(.36);
    danger.rotation.x = -Math.PI / 2;
    danger.position.y = -.012;
    object.add(danger);
    bugs.push({ object, expiresAt: time + 7.1, pace: 2.45 + i * .21, turn: i % 2 ? 1 : -1, phase: i * 2.17 });
  }

  function updateBugs(dt) {
    const playerPosition = player.root.position;
    for (let i = bugs.length - 1; i >= 0; i--) {
      const bug = bugs[i];
      const p = bug.object.position;
      const contact = Math.hypot(playerPosition.x - p.x, playerPosition.z - p.z) < .43;
      if (time >= bug.expiresAt || contact) {
        scene.remove(bug.object);
        bugs.splice(i, 1);
        if (contact && !blockIronHit() && time - lastDamage > .36) {
          pop('Bug bite! −5 HP', p.x, 2.08, p.z, 'hurt');
          damage(5, true);
          if (phase === 'end') return;
        }
        continue;
      }
      const heading = Math.atan2(playerPosition.x - p.x, playerPosition.z - p.z);
      for (const offset of [0, .89 * bug.turn, -.89 * bug.turn, 1.65 * bug.turn, -1.65 * bug.turn]) {
        const angle = heading + offset;
        const x = p.x + Math.sin(angle) * dt * bug.pace;
        const z = p.z + Math.cos(angle) * dt * bug.pace;
        if (!canWalk(x, z)) continue;
        p.set(x, .035 + Math.abs(Math.sin(time * 25 + bug.phase)) * .08, z);
        bug.object.rotation.y = angle;
        break;
      }
      bug.object.rotation.z = Math.sin(time * 24 + bug.phase) * .18;
    }
  }

  // Mahsa ordered it, so nobody knows what is inside.
  function openParcel(x, z) {
    const prizes = [
      ['Fourth keyboard! +40 pts', 40, 0], ['Desk cactus! +30 pts', 30, 0], ['Snacks! +10 HP', 10, 10], ['Mini fridge! +50 pts', 50, 0],
      ['Just bubble wrap. +5 pts', 5, 0], ['Wrong size. +5 pts', 5, 0], ['Rubber duck! +25 pts', 25, 0], ['It’s a bug!', 0, 0],
    ];
    const [text, points, hp] = pickPerson(prizes);
    score += points;
    health = Math.min(100, health + hp);
    if (text.startsWith('Rubber duck')) playClips([{ clip: 'quack' }]);
    if (points) {
      confetti(x, .5, z, 0xc98d4e, 12);
      beep(520, 980, .10, .034, 'triangle');
      beep(980, 1310, .12, .028, 'triangle', .08);
    } else {
      addBug(clearSpot(1.8), bugs.length);
      beep(420, 130, .28, .04, 'square');
    }
    pop(text, x, 1.9, z, points ? 'neutral' : 'hurt');
  }

  function updateParcels() {
    const p = player.root.position;
    for (let i = parcelDrops.length - 1; i >= 0; i--) {
      const { object, expiresAt } = parcelDrops[i];
      const { x, z } = object.position;
      const opened = Math.hypot(p.x - x, p.z - z) < .72;
      if (opened || time >= expiresAt) {
        scene.remove(object);
        parcelDrops.splice(i, 1);
        if (opened) openParcel(x, z);
        continue;
      }
      object.position.y = Math.abs(Math.sin(time * 4 + i)) * .10;
      object.scale.setScalar(1.15 * Math.min(1, (expiresAt - time) / .5));
    }
  }

  // Bills keep falling for a while after the piggy bank bursts.
  function updateMoneyRain() {
    if (time >= moneyRainUntil || time < nextBillAt) return;
    nextBillAt = time + .42;
    const spot = clearSpot(.8);
    printBill(spot, random() < fakeShare, 1.1);
  }

  function printBill(spot, fake, falling = 0) {
    dropCash(makeProp(scene, fake ? 'fake' : 'cash'), spot.x, spot.z, random() * 6, falling, fake);
  }

  function dropCash(object, x, z, turn, falling = 0, fake = false) {
    object.position.set(x, .12, z);
    object.rotation.set(0, turn, 0);
    object.scale.setScalar(1.35);
    cashDrops.push({ object, fake, beam: makeBeam(object, fake ? brand.coral : 0x43d18a, .34, 1.35, .6), expiresAt: time + falling + 8.5, landsAt: time + falling });
  }

  function launchMarket(protection) {
    goldUntil = time + protection;
    moneyRainUntil = time + moneyRainLength;
    for (let i = 0; i < 9; i++) {
      const spot = clearSpot(1);
      printBill(spot, i % 3 === 2);
    }
  }

  function updateCashDrops() {
    const p = player.root.position;
    for (let i = cashDrops.length - 1; i >= 0; i--) {
      const drop = cashDrops[i];
      const location = drop.object.position;
      const height = Math.max(0, drop.landsAt - time) * 7;
      const collected = height < 1.9 && Math.hypot(p.x - location.x, p.z - location.z) < .63;
      if (collected || time >= drop.expiresAt) {
        scene.remove(drop.object);
        drop.beam.material.dispose();
        cashDrops.splice(i, 1);
        if (collected && drop.fake) {
          score = Math.max(0, score - 20);
          pop('Fake! −20 pts', p.x, 2.19, p.z, 'hurt');
          confetti(location.x, .25, location.z, brand.rose, 9);
          beep(240, 150, .22, .036, 'sawtooth');
        } else if (collected) {
          score += 40;
          pop('Cash out! +40 pts', p.x, 2.19, p.z, 'neutral');
          confetti(location.x, .25, location.z, dollarBill.color, 9);
          beep(590, 880, .10, .033, 'triangle');
          beep(880, 1280, .13, .029, 'triangle', .075);
        }
      } else {
        location.y = height + .08 + (.5 + .5 * Math.sin(time * 6 + location.x)) * .085;
        drop.object.rotation.z = Math.sin(height * 2.4) * Math.min(1, height) * .7;
        drop.beam.visible = height === 0;
        drop.object.rotation.y = time * 1.45 + location.x;
        drop.beam.rotation.y = beamYaw - drop.object.rotation.y;
      }
    }
  }

  function requestMassage() {
    if (nextRoundAt !== Infinity || time < 4.72 || time < nextAutomaticFilmAt ||
        !aiSpecialReady(mahdi) || time < discoUntil || ironHits > 0) return;
    startCinematic(mahdi);
  }

  // In versus play the armor stops drops only. A special always lands.
  function blockIronHit(special = false) {
    if (!ironHits || special && competitive) return false;
    ironHits--;
    iron.root.visible = ironHits > 0;
    const p = player.root.position;
    if (!cinematic) pop(ironHits ? 'Blocked!' : 'Armor broken!', p.x, 2.4, p.z, 'neutral');
    beep(1250, 820, .12, .036, 'triangle');
    return true;
  }

  function regularProp(person) {
    return person === aidin && random() < .8 ? pizzaSlice : pickPerson(throwables);
  }

  // A random spot around the CTO. The circle drifts along his path, so walking alone is no escape.
  function randomDropSpot({ flight }) {
    const p = player.root.position;
    const lead = speed > .2 ? walkingSpeed() * flight * random() : 0;
    let nearby = null;
    for (let i = 0; i < 24; i++) {
      const angle = random() * Math.PI * 2;
      const distance = Math.sqrt(random()) * 2.7;
      const x = p.x + flatDir.x * lead + Math.sin(angle) * distance;
      const z = p.z + flatDir.z * lead + Math.cos(angle) * distance;
      if (!inRoom(x, z)) continue;
      if (canWalk(x, z)) return new T.Vector3(x, .17, z);
      nearby ??= new T.Vector3(x, .17, z);
    }
    return nearby;
  }

  function throwProp(person, prop, playerThrow = false) {
    const { x, z } = person.spec;
    const destination = randomDropSpot(prop);
    if (!destination) return;
    launchProp(person, prop, destination, playerThrow);
    dropReadyAt = time + cooldown.drop;
    person.throws++;
    if (!playerThrow && prop.heavy) person.aiHeavyAt = time + cooldown.aiHeavy;
    pop(prop.heavy ? `${prop.name}!` : prop.shout ?? (person.throws % 2 ? 'Catch!' : 'Heads up!'), x, 2.14, z, 'hurt');
    if (prop.heavy) beep(120, 420, .55, .045, 'sawtooth');
    else beep(420, 200, .19, .018, 'triangle');
  }

  function peelLanding() {
    const p = player.root.position;
    const angle = speed > .2 ? Math.atan2(flatDir.x, flatDir.z) : facing;
    for (const turn of [0, .75, -.75, 1.55, -1.55, Math.PI]) {
      const x = p.x + Math.sin(angle + turn) * 1.43;
      const z = p.z + Math.cos(angle + turn) * 1.43;
      if (canWalk(x, z) && peels.every(peel => Math.hypot(peel.object.position.x - x, peel.object.position.z - z) > .85)) {
        return new T.Vector3(x, .04, z);
      }
    }
    return null;
  }

  function castScream(person) {
    const { x, z } = person.spec;
    const range = 3.75;
    const warning = worldRing(range, 0xff5fa2, .06);
    addZone(warning, range, 0xff5fa2);
    const wave = worldRing(1, 0xffffff, .05);
    for (const ring of [warning, wave]) {
      ring.position.set(x, .031, z);
      ring.material.transparent = true;
      ring.material.depthWrite = false;
    }
    warning.visible = true;
    screamWaves.push({ x, z, range, warning, wave, born: time, radius: 0, resolved: false });
    person.screamUntil = time + 1.02;
    pop('Sonic scream!', x, 2.32, z, 'hurt');
    beep(352, 630, .26, .032, 'triangle');
    playClips([{ clip: 'developer', delay: .53, rate: .83, voice: person.index }]);
  }

  function pickPerson(choices) {
    return choices[Math.floor(random() * choices.length)];
  }

  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
  }

  function readyAt(until) {
    return time + 1e-6 >= until;
  }

  function canAct(person) {
    return readyAt(person.fearUntil) && readyAt(person.bonkedUntil);
  }

  function specialReadyAt(person) {
    // Being lashed only holds back AI specials. A player's cooldown never restarts.
    return person.human ? person.specialAt : Math.max(person.specialAt, person.specialBlockedUntil);
  }

  function aiSpecialReady(person) {
    return !person.human && canAct(person) && readyAt(specialReadyAt(person));
  }

  function bananaVictim() {
    if (competitive) {
      const { x, z } = player.root.position;
      return { ...player, spec: { ...ctoSpec, x, z } };
    }
    const design = pickPerson(designers);
    return random() < .70 ? design : pickPerson(adults.filter(person => person !== design));
  }

  function abilityAvailableAt(person, kind) {
    const special = specialNumber(kind) > 0;
    // A coworker's scream can interrupt drops, but multiplayer specials stay independent.
    if (special && competitive && person.human) return specialReadyAt(person);
    return Math.max(special ? specialReadyAt(person) : dropReadyAt, person.fearUntil, person.bonkedUntil, competitive ? 0 : discoUntil);
  }


  function queueAbility(ability, center, color, by = null) {
    const offsets = ability.offsets ?? [[0, 0]];
    const cast = { hit: false, remaining: offsets.length };
    const delay = ability.delay ?? .67;
    // Wi-Fi attacks stay locked on the CTO until they land. Solo play keeps its dodgeable zones.
    const tracked = lanEnabled && !!by && !center;
    center ??= lanEnabled ? player.root.position.clone() : aimedFloor(speed * .44);
    for (const [dx, dz, offset = 0] of offsets) {
      const spread = tracked ? .5 : 1;
      const shift = new T.Vector3(dx * spread, 0, dz * spread);
      const point = new T.Vector3(T.MathUtils.clamp(center.x + shift.x, -7.75, 7.77), 0,
        T.MathUtils.clamp(center.z + shift.z, -5.2, 5.38));
      const ring = worldRing(ability.radius, color, .05);
      ring.visible = true;
      ring.material.transparent = true;
      ring.material.depthWrite = false;
      ring.position.copy(point).setY(.03);
      addZone(ring, ability.radius, color);
      let falling = null;
      if (tracked && !ability.cloud) {
        falling = ability.prop ? makeProp(scene, ability.prop) : ball(scene, color, .26, .26, .26, 0, 0, 0);
        if (ability.prop) falling.scale.setScalar(1.7);
        falling.visible = false;
      }
      abilityZones.push({ ability, by, cast, point, shift, tracked, falling, ring, color, born: time, impact: time + delay + offset });
    }
    pop(ability.name, center.x, .7, center.z, 'neutral');
    beep(280, 560, .18, .036, 'triangle');
    return cast;
  }

  function useEmployeeExtra(person, ability) {
    const center = ability.effect === 'guard' ? person.spec : null;
    person.specialAt = time + cooldown.special;
    nextAutomaticFilmAt = time + (competitive ? 4.5 : 2);
    const color = roleColors[person.spec.role];
    return introduce(person, ability.name, { color }, () => queueAbility(ability, center, color, person.spec.name));
  }

  function useCtoExtra(kind) {
    if (phase !== 'play' || paused || cinematic || nextRoundAt !== Infinity ||
        time - slippedAt < slipLength || !readyAt(ctoSpecialAt)) return;
    castCtoExtra(kind);
  }

  function castCtoExtra(kind) {
    const p = player.root.position;
    const caster = { ...player, index: -1, spec: { ...ctoSpec, x: p.x, z: p.z } };
    const ability = extraAbilities.Farshad[specialNumber(kind) - 1];
    ctoSpecialAt = time + ctoSpecialCooldown;
    return introduce(caster, ability.name, { color: brand.turquoise }, () => releaseCtoExtra(ability));
  }

  function releaseCtoExtra(ability) {
    const p = player.root.position;
    if (ability.effect === 'recover') {
      const restored = Math.min(8, 100 - health);
      health += restored;
      secondWindUntil = time + 3;
      pop(restored ? `Second Wind · +${restored} HP` : ability.name, p.x, 2.45, p.z);
      confetti(p.x, .7, p.z, brand.turquoise, 15);
      beep(430, 780, .23, .048, 'triangle');
      return null;
    }
    return queueAbility(ability, p, brand.turquoise);
  }

  function resolveAbility({ ability, cast, point, tracked }) {
    const near = p => Math.hypot(p.x - point.x, p.z - point.z) <= ability.radius;
    if (ability.effect === 'guard') {
      for (const person of adults.filter(person => near(person.spec) && !armored(person))) {
        person.armorHits = 1;
        person.armorUntil = time + ability.guard;
      }
      return;
    }
    if (ability.effect === 'sweep') {
      const targets = adults.filter(person => near(person.spec)).sort((a, b) =>
        Number(deskDone(a.team)) - Number(deskDone(b.team)) || distanceTo(a) - distanceTo(b)).slice(0, 3);
      for (const person of targets) {
        const { x, z } = person.spec;
        if (armored(person)) {
          person.armorHits--;
          pop('Clang!', x, 2.18, z, 'neutral');
          continue;
        }
        person.specialBlockedUntil = time + specialHitLockout;
        person.focusUntil = Math.max(person.focusUntil, time + 1.3);
        person.flinchUntil = time + .22;
        hitStars.hit(x, 1.3, z, time, .75, brand.turquoise);
        work(person, time < weakUntil ? .275 : .55);
      }
      return;
    }
    if (ability.effect === 'bug') {
      addBug(canWalk(point.x, point.z) ? point : clearSpot(.8), 0);
      return;
    }
    if (ability.cloud) ash = { ability, cast, point, born: time, until: time + ability.cloud };
    if (!cast.hit && (tracked || near(player.root.position))) strikeCto(ability, cast);
  }

  function strikeCto(ability, cast) {
    const p = player.root.position;
    cast.hit = true;
    cast.blocked = blockIronHit(true);
    if (cast.blocked) return;
    if (ability.slow && time + ability.slow > slow.until) slow = { until: time + ability.slow, pace: .68 };
    if (ability.weak) weakUntil = Math.max(weakUntil, time + ability.weak);
    if (ability.daze) dazedUntil = Math.max(dazedUntil, time + ability.daze);
    if (ability.interrupt) {
      for (const person of adults.filter(isFocused).slice(0, ability.interrupt)) person.focusUntil = time;
    }
    // Each cast has its own hit check, even when a drop or another cast just landed.
    pop(`−${ability.damage} HP`, p.x, 2.2, p.z, 'hurt');
    damage(ability.damage, true);
  }

  // The cloud hits once on contact, then keeps the CTO slow for as long as they stay inside.
  function updateAsh() {
    if (!ash) return;
    const { ability, cast, point, born, until } = ash;
    if (time >= until) {
      clearAsh();
      return;
    }
    ashCloud.root.visible = true;
    ashCloud.root.position.copy(point);
    ashCloud.draw(ability.radius, T.MathUtils.smoothstep(time, born - .01, born + .3) * (1 - T.MathUtils.smoothstep(time, until - .6, until)), reducedMotion ? 0 : time);
    const p = player.root.position;
    if (Math.hypot(p.x - point.x, p.z - point.z) > ability.radius) return;
    if (!cast.hit) strikeCto(ability, cast);
    else if (!cast.blocked && slow.until < time + .5) slow = { until: time + .5, pace: .68 };
  }

  function clearAsh() {
    ash = null;
    ashCloud.root.visible = false;
  }

  function updateAbilityZones() {
    for (let i = abilityZones.length - 1; i >= 0; i--) {
      const zone = abilityZones[i];
      const fraction = Math.min(1, (time - zone.born) / (zone.impact - zone.born));
      fillZone(zone.ring, fraction);
      if (zone.tracked) {
        zone.point.copy(player.root.position).setY(0).add(zone.shift);
        zone.ring.position.copy(zone.point).setY(.03);
      }
      if (zone.falling) {
        const left = zone.impact - time;
        zone.falling.visible = left < .5;
        zone.falling.position.copy(zone.point).setY(.3 + Math.max(0, left) * 11);
        zone.falling.rotation.set(left * 5, left * 7, 0);
      }
      if (fraction < 1) continue;
      abilityZones.splice(i, 1);
      removeRing(zone.ring);
      if (zone.falling) scene.remove(zone.falling);
      confetti(zone.point.x, .23, zone.point.z, zone.color, 11);
      beep(175, 82, .18, .036, 'triangle');
      resolveAbility(zone);
      if (phase !== 'play') return;
      if (--zone.cast.remaining === 0 && zone.ability.damage && !zone.cast.hit && !zone.ability.cloud) {
        pop('Miss!', zone.point.x, .7, zone.point.z, 'neutral');
      }
    }
  }

  function clearAbilityZones() {
    queuedSpecials.clear();
    activePlayerCast = null;
    nextPlayerCastAt = 0;
    clearAsh();
    for (const zone of abilityZones) {
      removeRing(zone.ring);
      if (zone.falling) scene.remove(zone.falling);
    }
    abilityZones.length = 0;
  }

  function castEmployeeSpecial(person, kind) {
    const ability = abilitiesOf(person.spec.name)[specialNumber(kind) - 1];
    if (!ability.move) return useEmployeeExtra(person, ability);
    startCinematic(person, ability.move === 'banana-bonk' ? bananaVictim() : null, ability.move);
    return null;
  }

  function playerSpecialAt(slot) {
    return slot ? abilityAvailableAt(crew[slot - 1], 'special1') : Math.max(ctoSpecialAt, slippedAt + slipLength);
  }

  function playerSpecial(slot, kind) {
    if (!abilitiesOf(slot ? crew[slot - 1].spec.name : 'Farshad')[specialNumber(kind) - 1]) return;
    if (phase !== 'play' || paused || !readyAt(playerSpecialAt(slot) - specialBuffer)) return;
    // Pressing another special swaps the choice and keeps the player's place in line.
    queuedSpecials.set(slot, { kind });
    playQueuedSpecials();
  }

  function playQueuedSpecials() {
    if (cinematic || activePlayerCast?.remaining || nextRoundAt !== Infinity || !readyAt(nextPlayerCastAt)) return;
    // First pressed, first served. A move still cooling down lets ready ones go ahead.
    for (const [slot, { kind }] of queuedSpecials) {
      if (!readyAt(playerSpecialAt(slot))) continue;
      queuedSpecials.delete(slot);
      activePlayerCast = slot === 0 ? castCtoExtra(kind) : castEmployeeSpecial(crew[slot - 1], kind);
      if (cinematic || activePlayerCast) break;
    }
  }

  function updateSpecialMoves() {
    if (nextRoundAt !== Infinity || time < quietUntil) return;
    // Mahshid can retaliate after the CTO stops landing hits long enough.
    if (earthquakePending && readyAt(nextAutomaticFilmAt) && aiSpecialReady(mahshid)) {
      earthquakePending = false;
      startCinematic(mahshid);
      return;
    }
    if (time < nextSpecialAt) return;
    if (readyAt(nextAutomaticFilmAt) && random() < .22) {
      const caster = pickPerson(crew.filter(aiSpecialReady));
      if (caster) {
        useEmployeeExtra(caster, pickPerson(extraAbilities[caster.spec.name]));
        nextSpecialAt = time + 3.4 + Math.min(5, employeePlayers) * .46;
        return;
      }
    }
    if (!specialDeck.length) {
      specialDeck.push(...specialMoves);
      shuffle(specialDeck);
      // Every game shows the crowd-pleasers early. The deck is dealt from its end.
      if (firstDeck) {
        for (const move of ['delivery', 'cat', 'trader', 'bats', 'disco', 'cookies', 'pizza', 'plane']) {
          specialDeck.splice(specialDeck.indexOf(move), 1);
          specialDeck.splice(specialDeck.length - Math.floor(random() * 4), 0, move);
        }
        firstDeck = false;
      }
    }
    const move = specialDeck.pop();
    nextSpecialAt = time + 2.95 - sprint * .27 + random() * .62 + Math.min(5, employeePlayers) * .46;
    const [kind, artist] = move.split(':');
    if (['drag', 'stamp', 'delivery', 'disco', 'bats', 'plane', 'pizza'].includes(kind)) {
      if (time < nextAutomaticFilmAt) {
        specialDeck.push(move);
        nextSpecialAt = nextAutomaticFilmAt;
      } else {
        const candidates = artist ? designers.filter(person => person.spec.name === artist) : [{ disco: mahshid, bats: soheil, plane: aidin, pizza: aidin }[kind] ?? qa];
        const ready = candidates.filter(aiSpecialReady);
        if (ready.length) startCinematic(pickPerson(ready), null, kind);
        else if (candidates.some(person => !person.human)) specialDeck.unshift(move);
      }
      return;
    }
    const caster = specialCasters[move];
    if (caster) {
      if (time < nextAutomaticFilmAt) {
        specialDeck.push(move);
        nextSpecialAt = nextAutomaticFilmAt;
        return;
      }
      if (caster.human) return;
      if (!aiSpecialReady(caster)) specialDeck.unshift(move);
      else startCinematic(caster, move === 'banana-bonk' ? bananaVictim() : null, move);
      return;
    }
    if (move === 'scream') {
      const ready = adults.filter(person => !['yell', 'massage'].includes(person.spec.signature) && aiSpecialReady(person));
      const nearby = ready.filter(person => distanceTo(person) < 4.5);
      const candidates = nearby.length ? nearby : ready;
      const frontend = candidates.filter(person => person.spec.role === 'Frontend');
      const person = pickPerson(frontend.length ? frontend : candidates);
      if (person) {
        person.specialAt = time + cooldown.special;
        castScream(person);
      }
      return;
    }
    if (move === 'armor') {
      const open = adults.filter(person => !armored(person) && aiSpecialReady(person));
      const priority = open.filter(person => !bonusTeams.includes(person.team) && !deskDone(person.team));
      const person = pickPerson(priority.length && random() < .72 ? priority : open);
      if (!person) return;
      person.specialAt = time + cooldown.special;
      person.armorHits = 2;
      person.armorUntil = time + 7.5;
      pop('Armor up!', person.spec.x, 2.21, person.spec.z, 'neutral');
      beep(330, 660, .16, .035, 'triangle');
      return;
    }
    const role = move === 'tea' ? 'Backend' : 'QA';
    const person = pickPerson(adults.filter(candidate => candidate.spec.role === role && aiSpecialReady(candidate)));
    if (!person) return;
    const destination = move === 'tea' ? aimedFloor(speed * .56) : peelLanding();
    if (!destination) {
      specialDeck.unshift(move);
      return;
    }
    person.specialAt = time + cooldown.special;
    launchProp(person, move === 'tea' ? hotTea : bananaPeel, destination);
    pop(move === 'tea' ? 'Hot tea!' : 'Peel trap!', person.spec.x, 2.28, person.spec.z, 'hurt');
    beep(520, 265, .18, .028, 'triangle');
  }

  function updateScreamWaves() {
    const p = player.root.position;
    for (let i = screamWaves.length - 1; i >= 0; i--) {
      const scream = screamWaves[i];
      const age = time - scream.born;
      scream.warning.material.opacity = .47 + .24 * Math.sin(age * 31);
      fillZone(scream.warning, Math.min(1, age / .53));
      if (age < .53) continue;
      const progress = Math.min(1, (age - .53) / .49);
      const radius = Math.max(.04, scream.range * progress);
      scream.wave.visible = true;
      scream.wave.scale.setScalar(radius);
      scream.wave.material.opacity = 1 - progress * .57;
      const distance = Math.hypot(p.x - scream.x, p.z - scream.z);
      if (!scream.resolved && distance <= radius && distance >= scream.radius - .32) {
        scream.resolved = true;
        if (blockIronHit()) {
          removeRing(scream.warning);
          removeRing(scream.wave);
          screamWaves.splice(i, 1);
          continue;
        }
        slowedUntil = Math.max(slowedUntil, time + .85);
        const canHurt = time - lastDamage > .36;
        pop(canHurt ? 'Dazed! −7 HP' : 'Dazed!', p.x, 2.18, p.z, 'hurt');
        if (canHurt) {
          damage(7, true);
          if (phase === 'end') return;
        }
      }
      scream.radius = radius;
      if (progress >= 1) {
        removeRing(scream.warning);
        removeRing(scream.wave);
        screamWaves.splice(i, 1);
      }
    }
  }

  function updatePeels() {
    const p = player.root.position;
    for (let i = peels.length - 1; i >= 0; i--) {
      const peel = peels[i];
      const spot = peel.object.position;
      const triggered = time >= peel.armedAt && time - slippedAt >= slipLength && Math.hypot(p.x - spot.x, p.z - spot.z) < .48;
      if (!triggered && time < peel.expiresAt) continue;
      scene.remove(peel.object);
      peels.splice(i, 1);
      if (!triggered || blockIronHit()) continue;
      slippedAt = time;
      slipDir.set(Math.sin(facing), 0, Math.cos(facing));
      pop('Slip! −6 HP', p.x, 2.12, p.z, 'hurt');
      confetti(spot.x, .14, spot.z, bananaPeel.color, 8);
      beep(754, 147, .3, .044, 'triangle');
      damage(bananaPeel.hp, true);
      if (phase === 'end') return;
    }
  }

  function damage(amount, projectile = false, voice) {
    const wasAboveThreshold = health > tearThreshold;
    health = Math.max(0, health - amount);
    lastDamage = time;
    hitFlash = .75;
    if (projectile) playClips([{ clip: 'ctoHit', rate: .95 + random() * .12, voice }]);
    else beep(170, 66, .23, .061, 'triangle');
    if (wasAboveThreshold && health <= tearThreshold) nextSobAt = time + (projectile ? .55 : .18);
    if (health <= 0 && !cinematic) finish(false);
  }

  function updateCtoCrying() {
    if (health > tearThreshold) {
      stopVoice('cto-sob');
      nextSobAt = Infinity;
      return;
    }
    if (time >= nextTearAt) {
      const angle = player.root.rotation.y;
      tearSide *= -1;
      tearOrigin.set(tearSide * .19, -.061, .21);
      player.head.localToWorld(tearOrigin);
      const outward = tearSide * .33;
      particle(0x72cbfa, tearOrigin.x, tearOrigin.y, tearOrigin.z,
        Math.cos(angle) * outward + Math.sin(angle) * .12, -.36,
        -Math.sin(angle) * outward + Math.cos(angle) * .12, .61, .052);
      nextTearAt = time + .11 + random() * .12;
    }
    if (time >= nextSobAt) {
      playClips([{ clip: 'ctoSob', voice: 'cto-sob' }]);
      sobStartedAt = time;
      nextSobAt = time + 4.45 + random() * .65;
    }
  }

  function updateThrows() {
    for (let i = flying.length - 1; i >= 0; i--) {
      const shot = flying[i];
      const travel = Math.min(1, (time - shot.born) / shot.duration);
      const { x, z } = shot.destination;
      shot.object.position.lerpVectors(shot.origin, shot.destination, travel);
      shot.object.position.y += Math.sin(travel * Math.PI) * shot.prop.arc;
      const spin = shot.prop.heavy ? .6 : 1;
      shot.object.rotation.set(travel * 8.5 * spin, travel * 10.5 * spin, travel * 4 * spin);
      shot.ring.material.opacity = .7 + .3 * travel;
      fillZone(shot.ring, travel);
      if (travel < 1) continue;
      const p = player.root.position;
      const distance = Math.hypot(p.x - x, p.z - z);
      const hit = time >= paperUntil && distance <= shot.prop.radius * (time < resizeUntil ? resized.hitArea : 1);
      removeRing(shot.ring);
      flying.splice(i, 1);
      if (shot.prop.kind === 'banana') {
        shot.object.position.set(x, .026, z);
        shot.object.rotation.set(0, shot.origin.x, 0);
        shot.object.scale.setScalar(1.3);
        peels.push({ object: shot.object, armedAt: time + .27, expiresAt: time + 9 });
        continue;
      }
      if (shot.prop.kind === 'cash') {
        dropCash(shot.object, x, z, shot.origin.x);
        continue;
      }
      scene.remove(shot.object);
      if (hit && time < goldUntil) {
        score += 5;
        pop('Clink! +5 pts', p.x, 2.6, p.z, 'neutral');
        confetti(p.x, 1.2, p.z, 0xffd65f, 8);
        beep(1900, 1500, .16, .034, 'triangle');
        continue;
      }
      if (hit && blockIronHit()) continue;
      confetti(hit ? p.x : x, hit ? .9 : .14, hit ? p.z : z, shot.prop.color, shot.prop.heavy ? 20 : 8);
      if (shot.prop.heavy) {
        playClips([{ clip: 'bananaBonk', rate: .55 }]);
        beep(110, 40, .28, .060, 'triangle');
        if (!hit) pop('Crash!', x, .9, z, 'neutral');
      }
      if (shot.prop.kind === 'tea') {
        confetti(x, .2, z, 0xffe5bf, 10);
        if (hit) {
          slowedUntil = Math.max(slowedUntil, time + 1.25);
          if (time - lastDamage <= .36) pop('Hot splash!', p.x, 2.17, p.z, 'hurt');
        }
      }
      if (hit && time - lastDamage > .36) {
        let amount = shot.prop.hp;
        let crossfire = false;
        if (shot.playerThrow && competitive) {
          crossfire = lastEmployeeThrower && lastEmployeeThrower !== shot.person && time - lastEmployeeHit <= crossfireWindow;
          lastEmployeeThrower = shot.person;
          lastEmployeeHit = time;
          amount = Math.round(amount * (employeePlayers >= 4 ? .8 : .92)) + (crossfire ? crossfireDamage : 0);
        }
        const label = shot.prop.kind === 'tea' ? 'Hot splash! ' : shot.prop.heavy ? `${shot.prop.name}! ` : '';
        pop(`${crossfire ? 'Crossfire! ' : label}−${amount} HP`, p.x, 2.17, p.z, 'hurt');
        damage(amount, true);
        if (phase === 'end') return;
      } else if (!hit && distance < shot.prop.radius + .85 && time - lastDodge > .65) {
        lastDodge = time;
        score += 5;
        pop('Dodged!', p.x, 2.19, p.z, 'neutral');
        beep(520, 865, .11, .024, 'triangle');
      }
    }
  }

  function setActivity(person, activity = '', line = '') {
    person.activity = activity;
    person.speech.firstElementChild.textContent = line;
  }

  function banterSound(activity, pitch) {
    if (activity === 'eat') {
      beep(165 * pitch, 85, .045, .009, 'square');
      beep(220 * pitch, 97, .05, .008, 'square', .13);
      return;
    }
    const laugh = activity === 'laugh';
    for (let i = 0; i < 3; i++) {
      const start = (laugh ? 465 - i * 63 : [238, 355, 285][i]) * pitch;
      beep(start, start * (laugh ? .71 : 1.28), .09, laugh ? .022 : .016, 'triangle', i * .115);
    }
  }

  function deskBanter(desk) {
    const range = desk.attended ? deskRange + .14 : deskRange;
    const attended = desk.members.some(person => distanceTo(person) <= range);
    if (attended !== desk.attended) {
      if (attended && desk.beat >= 0) {
        const { x, z } = desk.members.at(-1).spec;
        pop('Shh!', x, 2.23, z, 'neutral');
      }
      desk.attended = attended;
      desk.beat = -1;
      desk.beatAt = time + .45;
      desk.members.forEach((person, i) => {
        person.throwAt = attended ? Infinity : time + visitDelay + i * .29;
        if (attended) person.laughUntil = 0;
        setActivity(person);
      });
    }
    if (attended || desk.members.some(isFocused)) {
      if (desk.beat >= 0) {
        desk.beat = -1;
        desk.beatAt = time + .45;
        desk.members.forEach(person => setActivity(person));
      }
      return;
    }
    if (time < desk.beatAt) return;
    if (desk.beat === banterBeats.length - 1) desk.joke = (desk.joke + 1) % desk.jokes.length;
    desk.beat = (desk.beat + 1) % banterBeats.length;
    const beat = banterBeats[desk.beat];
    const speaker = beat.speaker === undefined ? desk.members.length - 1 : beat.speaker % desk.members.length;
    desk.beatAt = time + beat.duration;
    desk.members.forEach((person, i) => {
      if (beat.activity === 'chat') {
        setActivity(person, i === speaker ? 'chat' : 'listen', i === speaker ? desk.jokes[desk.joke][beat.speaker] : '');
      } else {
        setActivity(person, beat.activity, i === speaker ? (beat.activity === 'laugh' ? 'Ha ha ha!' : 'Nom nom!') : '');
      }
    });
    if (time >= desk.members[speaker].fearUntil) banterSound(beat.activity, desk.members[speaker].pitch);
  }

  function updateCrew(dt) {
    for (const desk of desks) deskBanter(desk);
    for (const person of adults) {
      if (time < person.fearUntil || time < person.bonkedUntil) continue;
      const focused = isFocused(person);
      if (focused) work(person, dt * 1.43);
      if (!person.human && person !== mahdi && !focused && readyAt(person.throwAt) &&
          readyAt(dropReadyAt) && (competitive || time >= discoUntil) && flying.length < Math.max(4, 7 - employeePlayers)) {
        const prop = readyAt(person.aiHeavyAt) && random() < heavyChance ? pickPerson(heavyThrows) : regularProp(person);
        throwProp(person, prop);
        const rearDelay = person.spec.bench === 'rear' ? .7 : 0;
        person.throwAt = time + rounds[sprint].throwGap + rearDelay + random() * .26 + Math.min(5, employeePlayers) * .22;
      }
      if (time < person.nextDrop) continue;
      if (focused) {
        const { x, z } = person.spec;
        const side = random() < .5 ? -1 : 1;
        particle(0x86d6fa, x + side * .22, 1.54, z + .23, side * .8, .05, .25, .41, .052);
        person.nextDrop = time + .18 + random() * .15;
      } else if (person.activity === 'eat' && time >= person.laughUntil) {
        const { x, z } = person.spec;
        for (let i = 0; i < 3; i++) particle(0xe9ba7a, x + .15, 1.35, z + .25, random() - .5, .2, .39, .38, .024);
        person.nextDrop = time + .48;
      }
    }
  }

  function animatePeople(dt, sample) {
    const active = phase === 'play';
    const crying = health <= tearThreshold;
    const sobAge = time - sobStartedAt;
    const breath = crying && sobAge < 1.06 ? Math.sin(sobAge * 14) * Math.sin(sobAge / 1.06 * Math.PI) : 0;
    const slipAge = time - slippedAt;
    const fall = T.MathUtils.clamp(Math.min(slipAge / .15, (slipLength - slipAge) / .24), 0, 1);
    player.root.rotation.z = -1.48 * fall;
    player.root.position.y = .15 * fall;
    const lashAge = time - lastLash;
    const swinging = active && fall === 0 && lastLash >= 0 && lashAge < lashDuration;
    const desiredAngle = swinging ? lashAim : facing;
    const angleDiff = Math.atan2(Math.sin(desiredAngle - player.root.rotation.y), Math.cos(desiredAngle - player.root.rotation.y));
    player.root.rotation.y += angleDiff * Math.min(1, dt * (swinging ? 26 : 14));
    player.torso.position.y = 1.02 + Math.sin(walkTime * 2) * .043 * speed + breath * .022;
    player.head.position.y = 1.74 + Math.sin(walkTime * 2) * .046 * speed + breath * .014;
    player.head.rotation.x = crying ? .09 + breath * .085 : 0;
    player.torso.rotation.x = .17 * speed;
    player.torso.rotation.y = Math.sin(walkTime) * .13 * speed;
    player.root.position.y += Math.abs(Math.sin(walkTime)) * .075 * speed;
    playerSize = T.MathUtils.damp(playerSize, active && time < resizeUntil ? resized.size : 1, 9, dt);
    const flat = active && time < paperUntil;
    // A wobbly spring back to full thickness.
    paper = T.MathUtils.damp(paper, flat ? 1 : 0, 11, dt);
    if (!flat && paper < .002) paper = 0;
    if (paper > .02) {
      const face = Math.atan2(down.x, down.z) + Math.sin(sample * 5) * .22 + Math.sin(walkTime) * .2 * speed;
      player.root.rotation.y = T.MathUtils.lerp(player.root.rotation.y, face, paper);
      player.root.rotation.z += Math.sin(sample * 7) * .09 * paper;
    }
    player.root.scale.set(playerSize * (1 + .38 * paper), playerSize, playerSize * (1 - .92 * paper));
    stamp.mark.visible = active && paperUntil > 0 && time < paperUntil + 1;
    stamp.mark.material.opacity = .92 * T.MathUtils.clamp(paperUntil + 1 - time, 0, 1);
    player.root.scale.y *= 1 + Math.sin(walkTime * 2) * .025 * speed;
    const playerBlink = sample % 3.4 < .11 ? .12 : 1;
    for (const eye of player.eyes) eye.scale.y = playerBlink;
    for (let i = 0; i < 2; i++) {
      const swing = Math.sin(walkTime) * speed * (i ? 1 : -1);
      player.legs[i].rotation.x = swing * .92;
      player.arms[i].rotation.x = swinging && i === 1 ? -1.68 + .86 * lashAge / lashDuration : -swing * .82;
      player.arms[i].rotation.z = (i ? 1 : -1) * .68 * fall;
    }
    const hurt = time - lastDamage < .25;
    player.mouth.scale.y = hurt ? .062 : .02;
    player.mouth.visible = hurt || !crying;
    player.frown.visible = crying && !hurt;
    player.tearMarks.visible = crying;
    player.brows[0].rotation.z = crying ? .38 : -.11;
    player.brows[1].rotation.z = crying ? -.38 : .11;
    for (const person of crew) {
      const offset = person.index * 2.1;
      const scared = active && time < person.fearUntil;
      const dizzy = active && time < person.bonkedUntil;
      const throwing = active && !scared && !dizzy && time < person.laughUntil;
      const shouting = active && !scared && !dizzy && time < person.screamUntil;
      const startled = active && time < person.flinchUntil;
      const focused = active && !scared && !dizzy && isFocused(person);
      const activity = active && !scared && !dizzy && !focused && !startled && !throwing && !shouting ? person.activity : '';
      const laughing = throwing || activity === 'laugh';
      const chatting = activity === 'chat' || activity === 'listen';
      const eating = activity === 'eat';
      const bite = .5 + .5 * Math.sin(sample * 12 + offset);
      const tilt = scared ? .20 + Math.sin(sample * 25 + offset) * .06 : shouting || startled ? -.24 : laughing ? -.15 + Math.sin(sample * 25) * .1 : eating ? .19 - .2 * bite : .046;
      person.head.rotation.x = dizzy ? .17 + Math.sin(sample * 13 + offset) * .13 : tilt;
      person.head.rotation.z = dizzy ? Math.sin(sample * 14 + offset) * .22 : 0;
      person.torso.position.y = dizzy ? .72 : .81;
      if (throwing || shouting) {
        person.head.rotation.y = Math.atan2(player.root.position.x - person.spec.x, player.root.position.z - person.spec.z) * .36;
      } else if (chatting || laughing) {
        person.head.rotation.y = (person.index % 2 ? -1 : 1) * (laughing ? .52 : .83);
      } else {
        person.head.rotation.y = Math.sin(sample * 1.3 + offset) * .055;
      }
      person.head.position.y = 1.50 + Math.sin(sample * (laughing ? 23 : 5) + offset) * (laughing ? .052 : .014);
      const injury = T.MathUtils.clamp((person.healAt - sample) / 1.1, 0, 1);
      person.mouth.scale.y = laughing ? .052 : startled ? .069 : .017 + .007 * injury;
      if (shouting || scared || dizzy) person.mouth.scale.y = shouting ? .108 : .058;
      if (activity === 'chat' || eating) person.mouth.scale.y = .015 + .043 * bite;
      person.mouth.rotation.z = -.26 * injury;
      if (person.bruise) {
        person.bruise.visible = injury > 0;
        person.bruise.material.opacity = injury;
      }
      if (person.armor) person.armor.visible = armored(person);
      const blink = !startled && (sample + offset * 1.7) % (3.1 + person.index * .23) < .12;
      const openness = laughing ? .38 : blink ? .1 : startled || scared ? 1.2 : 1;
      person.eyes[0].scale.y = openness;
      person.eyes[1].scale.y = openness * (1 - .58 * injury);
      // Squash and stretch sells the hit; the root returns to its own scale straight after.
      const squash = startled ? Math.sin((person.flinchUntil - time) / .27 * Math.PI * 2) * .13 : 0;
      const size = person.spec.guest ? .76 : 1;
      person.root.scale.set(size * (1 + squash * .7), size * (1 - squash), size * (1 + squash * .7));
      for (let i = 0; i < 2; i++) {
        const typing = focused ? 51 : person.spec.immune ? 15 : 3;
        person.arms[i].rotation.x = Math.sin(sample * typing + offset + i * 2.4) * (typing > 9 ? .13 : .018);
        person.arms[i].rotation.y = 0;
      }
      if (person.snack) person.snack.visible = eating;
      if (dizzy) {
        person.arms[0].rotation.x = -.71 + Math.sin(sample * 16) * .26;
        person.arms[1].rotation.x = -.86 - Math.sin(sample * 16) * .29;
      } else if (scared) {
        person.arms[0].rotation.x = -1.22;
        person.arms[1].rotation.x = -1.11 + Math.sin(sample * 24) * .08;
      } else if (eating) {
        person.arms[1].rotation.x = -.82 - .49 * bite;
        person.arms[1].rotation.y = -.26 - .31 * bite;
      } else if (activity === 'chat') {
        person.arms[1].rotation.x = -.23 - bite * .27;
        person.arms[1].rotation.y = .28 * Math.sin(sample * 9 + offset);
      } else if (shouting) {
        person.arms[0].rotation.x = -.58;
        person.arms[1].rotation.x = -.77;
      } else if (laughing) {
        person.arms[1].rotation.x = throwing ? -1.04 * Math.max(0, (person.laughUntil - time) / .67) : -.23 - .12 * bite;
      }
      if (person.spec.pointing) person.arms[0].rotation.set(-.83, -.56, -.12);
    }
    const statue = active && time < goldUntil;
    if (gilded && !statue && active) {
      pop('Free at last!', player.root.position.x, 2.6, player.root.position.z, 'neutral');
      confetti(player.root.position.x, 1.1, player.root.position.z, 0xffcf3f, 16);
    }
    gild(statue);
    const dazed = active && time < dazedUntil;
    dazeStars.forEach((star, i) => {
      const angle = time * 5.5 + i * Math.PI * 2 / dazeStars.length, p = player.root.position;
      star.visible = dazed;
      star.position.set(p.x + Math.cos(angle) * .48, p.y + 2.2 * playerSize + Math.sin(angle * 2) * .06, p.z + Math.sin(angle) * .48);
      star.rotation.set(angle, angle * 1.3, 0);
    });
    if (dazed) player.head.rotation.z = Math.sin(time * 7) * .24;
    else if (discoLight === 0) player.head.rotation.z = 0;
    wornPizza.visible = active && time < pizzaUntil;
    if (wornPizza.visible) wornPizza.scale.setScalar(pizzaHat);
    updateDisco(dt, active && time < discoUntil);
    drawSwoosh(player.root.position, lashAim, lashSide, lashLength, active && fall === 0 && lastLash >= 0 ? lashAge : -1);
    hitStars.update(time);
    lashCord.visible = swinging;
    let beads = 0;
    const drawCord = (p, aim, length) => {
      for (let i = 0; i < lashBeads; i++) {
        const t = (i + 1) / lashBeads;
        const progress = lashAge / lashDuration;
        const angle = aim + lashSide * (progress * 1.35 - (1 - t) * .72);
        const radius = .36 + t * (length - .36) * (1 - .58 * progress * progress);
        const y = 1.04 * playerSize + t * (.38 + 1.04 * (1 - playerSize)) + Math.sin(t * Math.PI) * .28 + Math.sin(t * 10 - progress * 5) * progress * .11;
        const thickness = t < .14 ? .105 : .085 - t * .045;
        lashMatrix.makeScale(thickness, thickness, thickness).setPosition(p.x + Math.sin(angle) * radius, y, p.z + Math.cos(angle) * radius);
        lashCord.setMatrixAt(beads++, lashMatrix);
      }
    };
    if (swinging) {
      drawCord(player.root.position, lashAim, lashLength);
      lashCord.count = beads;
    }
    if (swinging) lashCord.instanceMatrix.needsUpdate = true;
  }

  function updateEffects(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const effect = particles[i];
      const age = (time - effect.born) / effect.life;
      if (age >= 1) {
        scene.remove(effect.object);
        particles.splice(i, 1);
        continue;
      }
      effect.vy -= 7 * dt;
      effect.object.position.x += effect.vx * dt;
      effect.object.position.y = Math.max(.034, effect.object.position.y + effect.vy * dt);
      effect.object.position.z += effect.vz * dt;
      effect.object.scale.setScalar(effect.size * (1 - age * .7));
    }
  }

  function drawLabels() {
    for (const person of crew) {
      const { x, z, role, immune } = person.spec;
      placeLabel(person.tag, x, (person.spec.guest ? 1.80 : 2.02) + person.lift, z);
      person.tag.classList.toggle('aimed', aimRing.visible && person === aimed);
      const scared = phase === 'play' && time < person.fearUntil;
      const dizzy = phase === 'play' && time < person.bonkedUntil;
      person.tag.classList.toggle('scared', scared);
      person.tag.classList.toggle('dizzy', dizzy);
      if (immune) {
        const immuneLabel = width < 1000 && !(aimRing.visible && person === aimed) ? person.spec.name : person.spec.label;
        if (person.tag.firstElementChild.textContent !== immuneLabel) person.tag.firstElementChild.textContent = immuneLabel;
        continue;
      }
      const team = person.team;
      const focused = phase === 'play' && !scared && !dizzy && isFocused(person);
      const throwing = phase === 'play' && (time < person.laughUntil || time < person.screamUntil);
      const wearingArmor = armored(person);
      person.tag.classList.toggle('bonus', bonusTeams.includes(team));
      person.tag.classList.toggle('focused', focused);
      person.tag.classList.toggle('angry', throwing);
      person.tag.classList.toggle('done', !throwing && deskDone(team));
      person.tag.classList.toggle('armored', wearingArmor);
      if (focused) person.tag.style.setProperty('--focus-left', Math.min(1, (person.focusUntil - time) / rounds[sprint].focus));
      const showTickets = phase !== 'intro' && (focused || team.tickets >= 1);
      let ticketText = showTickets ? ` · ${Math.floor(team.tickets + 1e-6)}/${ticketGoal(team)}` : bonusTeams.includes(team) ? ' · Bonus' : '';
      if (wearingArmor) ticketText = ` · Armor ×${person.armorHits}`;
      if (dizzy) ticketText = ' · Dizzy';
      const compact = width < 1000 && !(aimRing.visible && person === aimed);
      if (compact && ticketText === ' · Bonus') ticketText = '';
      const currentLabel = (compact ? person.spec.name : person.spec.label ?? role) + ticketText;
      if (person.tag.firstElementChild.textContent !== currentLabel) person.tag.firstElementChild.textContent = currentLabel;
      person.speech.hidden = phase !== 'play' || scared || dizzy || focused || throwing || !person.speech.firstElementChild.textContent;
      if (!person.speech.hidden) placeLabel(person.speech, x, 2.46, z);
    }
    const p = player.root.position;
    const guarded = phase === 'play' && ironHits > 0;
    const playerTitle = guarded ? 'Farshad · Iron armor' : 'Farshad · CTO';
    playerTag.classList.toggle('armored-cto', guarded);
    if (playerTag.firstElementChild.textContent !== playerTitle) playerTag.firstElementChild.textContent = playerTitle;
    placeLabel(playerTag, p.x, 2.26 * playerSize + .22 * (1 - playerSize) - Math.abs(player.root.rotation.z) * .62, p.z);
    for (let i = captions.length - 1; i >= 0; i--) {
      const item = captions[i];
      const age = (time - item.born) / .92;
      if (age >= 1) {
        item.item.remove();
        captions.splice(i, 1);
      } else {
        placeLabel(item.item, item.x, item.y + age * .55, item.z, Math.min(1, (1 - age) * 3.1));
      }
    }
  }

  const statusChips = Object.fromEntries([
    ['second-wind', 'Second Wind', 3, 'good'],
    ['silent-film', 'Silent film', silentFilmLength, 'bad'],
    ['iron', 'Iron armor', ironCapacity, 'good'], ['cookies', 'Tracking cookies', cookieLength, 'bad'], ['disco', 'Karaoke', discoLength, 'good'], ['bats', 'Bats', batLength, 'bad'], ['pizza', 'Pizza slices', pizzaLength, 'good'], ['cash', 'Cash drop', 8.5, 'good'], ['parcels', 'Parcels', parcelLength, 'good'],
    ['slow', 'Slowed', 1.3, 'bad'], ['heavy', 'Slower steps', 8, 'bad'], ['dazed', 'Dazed', 5, 'bad'], ['weak', 'Half lash power', 7, 'bad'], ['gold', 'Solid gold', goldLength, 'good'], ['tiny', 'Tiny CTO', resizeLength, 'bad'], ['bugs', 'Bug on the loose', 7.1, 'bad'], ['paper', 'Paper CTO', paperLength, 'good'],
  ].map(([key, title, span, mood]) => {
    const chip = document.createElement('div');
    chip.className = `chip ${mood}`;
    chip.hidden = true;
    const text = document.createElement('span');
    const bar = document.createElement('i');
    text.textContent = title;
    chip.append(text, bar);
    byId('status').append(chip);
    return [key, { chip, text, bar, title, span }];
  }));

  function showStatus(key, until, count = 0) {
    const { chip, text, bar, title, span } = statusChips[key];
    const left = phase === 'play' ? until - time : 0;
    chip.hidden = left <= 0;
    if (chip.hidden) return;
    const label = typeof count === 'string' ? `${title} · ${count}` : count ? `${title} ×${count}` : title;
    if (text.textContent !== label) text.textContent = label;
    bar.style.transform = `scaleX(${Math.min(1, left / span)})`;
  }

  // Every lasting special effect gets a named timer, so its state never depends on spotting it in the room.
  function updateStatus() {
    showStatus('second-wind', secondWindUntil);
    showStatus('silent-film', silentFilmUntil);
    const latest = list => list.reduce((end, item) => Math.max(end, item.expiresAt), 0);
    const armor = statusChips.iron;
    armor.chip.hidden = phase !== 'play' || !ironHits;
    if (!armor.chip.hidden) {
      const label = `Iron armor · ${ironHits} ${ironHits === 1 ? 'hit' : 'hits'}`;
      if (armor.text.textContent !== label) armor.text.textContent = label;
      armor.bar.style.transform = `scaleX(${ironHits / ironCapacity})`;
    }
    // Cracks close again after a while.
    if (cracksUntil && !cinematic) {
      const left = cracksUntil - time;
      if (left > 0) quake.draw(20 - left, Math.min(1, left / 1.5));
      else { quake.clear(); cracksUntil = 0; }
    }
    showStatus('cookies', latest(cookies), cookies.length);
    const slices = crumbs.filter(crumb => crumb.pizza);
    showStatus('pizza', latest(slices), slices.length);
    showStatus('heavy', slow.until);
    showStatus('dazed', dazedUntil);
    showStatus('weak', weakUntil);
    showStatus('gold', goldUntil);
    showStatus('disco', discoUntil);
    showStatus('bats', batsUntil, byId('bats').children.length);
    aimTorch();
    showStatus('cash', latest(cashDrops), cashDrops.length);
    showStatus('parcels', latest(parcelDrops), parcelDrops.length);
    showStatus('slow', slowedUntil);
    showStatus('tiny', resized?.size < 1 ? resizeUntil : 0);
    showStatus('bugs', latest(bugs), bugs.length);
    showStatus('paper', paperUntil);
  }

  function updateHud() {
    const quota = rounds[sprint].goal;
    const seconds = Math.max(0, Math.ceil(deadline - time));
    byId('wave').textContent = sprint + 1;
    byId('score').textContent = score.toLocaleString('en-US');
    byId('score-line').hidden = competitive;
    byId('match-line').hidden = !competitive;
    byId('cto-sprints').textContent = sprintsMet;
    byId('employee-sprints').textContent = sprintsBlocked;
    byId('bonus-badge').hidden = !bonusTime || phase !== 'play';
    const comboRemaining = 1 - (time - lastComboHit) / comboWindow;
    const showCombo = phase === 'play' && comboHits > 1 && comboRemaining > 0;
    byId('combo-line').hidden = !showCombo;
    if (showCombo) {
      byId('combo-count').textContent = `×${comboHits} combo`;
      byId('combo-points').textContent = `+${comboAward} pts`;
      byId('combo-fill').style.transform = `scaleX(${comboRemaining})`;
    }
    byId('health-text').textContent = `${health} / 100`;
    byId('health-bar').style.transform = `scaleX(${health / 100})`;
    byId('health-meter').setAttribute('aria-valuenow', health);
    byId('health-panel').classList.toggle('low-health', health < 50);
    byId('goal-text').textContent = `${tickets} / ${quota}`;
    byId('goal-bar').style.transform = `scaleX(${tickets / quota})`;
    byId('goal-meter').setAttribute('aria-valuemax', quota);
    byId('goal-meter').setAttribute('aria-valuenow', tickets);
    byId('clock').textContent = `0:${String(seconds).padStart(2, '0')}`;
    byId('clock').classList.toggle('urgent', seconds <= 5 && nextRoundAt === Infinity);
  }

  function closeSprint() {
    if (nextRoundAt !== Infinity || phase !== 'play') return;
    nextRoundAt = time + 1.0;
    if (bonusTime) {
      showPrompt(sprint + 1 === rounds.length ? '<b>Shift complete.</b> Counting your score.' : '<b>Bonus time over.</b> Get ready for the next sprint.', 1.0);
    } else {
      sprintsBlocked++;
      const deficit = rounds[sprint].goal - tickets;
      const penalty = competitive ? Math.min(18, deficit * 4) : deficit * 13;
      showPrompt(`<b>Missed ${deficit} ${deficit === 1 ? 'ticket' : 'tickets'}</b> · −${penalty} HP`, 1.0);
      damage(penalty);
    }
    updateHud();
  }

  function advanceSprint() {
    if (sprint + 1 >= rounds.length || competitive && (sprintsMet >= sprintsToWin || sprintsBlocked >= sprintsToWin)) {
      finish(true);
      return;
    }
    sprint++;
    tickets = 0;
    bonusTime = false;
    deadline = time + rounds[sprint].time;
    nextRoundAt = Infinity;
    nextSpecialAt = Math.max(nextSpecialAt, time + 1.45);
    for (const team of teams) team.tickets = 0;
    for (const person of crew) {
      person.focusUntil = 0;
      person.ticketCaption = null;
    }
    showPrompt(`<b>Sprint ${sprint + 1}</b> · ${rounds[sprint].goal} tickets.`, 1.35);
  }

  function showCard(kicker, headline, brief, button, centered = true) {
    const splash = byId('splash');
    splash.classList.toggle('end', centered);
    splash.hidden = false;
    byId('kicker').textContent = kicker;
    byId('headline').innerHTML = headline;
    byId('brief').innerHTML = brief;
    byId('start').firstChild.textContent = `${button} `;
    byId('splash-keys').hidden = centered;
    byId('splash-touch').hidden = centered;
  }

  function finish(survived) {
    closeCinematic();
    setSilentFilm(0);
    clearAbilityZones();
    clearBats();
    clearCookies();
    ironHits = 0;
    iron.root.visible = false;
    phase = 'end';
    speed = 0;
    keys.clear();
    releaseJoystick();
    byId('play-controls').hidden = true;
    byId('pause').hidden = true;
    showPrompt('');
    updateHud();
    const nextButton = lanEnabled ? 'Back to lobby' : 'Play again';
    if (competitive) {
      const ctoWon = survived && sprintsMet >= sprintsToWin;
      const headline = ctoWon ? 'CTO <em>wins!</em>' : 'Employees <em>win!</em>';
      const reason = !survived ? 'The CTO ran out of health.' : ctoWon ? 'The CTO shipped two sprints.' : 'Employees blocked two sprints.';
      showCard('Match result', headline, `${reason}<br>CTO <strong>${sprintsMet}</strong> · Employees <strong>${sprintsBlocked}</strong><br>CTO health <strong>${health} / 100</strong>`, nextButton);
    } else {
      const headline = !survived ? 'CTO <em>down!</em>' : sprintsMet === rounds.length ? 'Sprint <em>shipped!</em>' : 'Shift <em>survived!</em>';
      showCard('Shift report', headline, `Score <strong>${score.toLocaleString('en-US')}</strong><br>Sprint goals met <strong>${sprintsMet} / ${rounds.length}</strong><br>CTO health <strong>${health} / 100</strong>`, nextButton);
    }
  }

  function resetGame() {
    if (!lanEnabled) wakeAudio();
    closeCinematic();
    setSilentFilm(0);
    soundGeneration++;
    for (const source of activeSounds) source.stop();
    activeSounds.clear();
    voices.clear();
    clearAbilityZones();
    phase = 'play';
    paused = false;
    time = 0;
    health = 100;
    sprint = 0;
    tickets = 0;
    score = 0;
    comboTarget = null;
    comboHits = comboAward = 0;
    lastComboHit = -Infinity;
    bonusTime = false;
    nextSpecialAt = 3.65 + random() * .55;
    nextAutomaticFilmAt = 0;
    ctoSpecialAt = secondWindUntil = 0;
    earthquakePending = false;
    cracksUntil = pizzaUntil = discoUntil = discoLight = quietUntil = 0;
    clearBats();
    clearCookies();
    player.head.rotation.z = 0;
    disco.draw(0, 0, 0, 0, 0);
    setGloom(0);
    quake.clear();
    poseOffice(restPose);
    ironHits = 0;
    iron.root.visible = false;
    moneyRainUntil = nextBillAt = goldUntil = slow.until = dazedUntil = weakUntil = 0;
    gild(false);
    sprintsMet = sprintsBlocked = 0;
    competitive = false;
    employeePlayers = 0;
    lastEmployeeHit = -Infinity;
    lastEmployeeThrower = null;
    dropReadyAt = 0;
    deadline = rounds[0].time;
    nextRoundAt = Infinity;
    lastLash = lastDamage = -1;
    nextDustAt = 0;
    punchAt = -Infinity;
    hitStars.clear();
    lastDodge = -1;
    slowedUntil = resizeUntil = paperUntil = paper = 0;
    firstDeck = true;
    playerSize = 1;
    slippedAt = -Infinity;
    nextTearAt = 0;
    nextSobAt = Infinity;
    sobStartedAt = -Infinity;
    tearSide = 1;
    speed = hitFlash = walkTime = 0;
    facing = Math.PI;
    player.root.position.set(ctoSpec.x, 0, ctoSpec.z);
    player.root.rotation.set(0, facing, 0);
    for (const team of teams) team.tickets = 0;
    for (const person of crew) {
      Object.assign(person, { throwAt: person.spec.immune ? Infinity : 2.95 + person.index * .39, focusUntil: 0,
        flinchUntil: 0, nextDrop: 0, laughUntil: 0, throws: 0, lastSpillAt: -Infinity, healAt: 0, ticketCaption: null, armorHits: 0, armorUntil: 0, screamUntil: 0, fearUntil: 0, bonkedUntil: 0,
        human: false, aiHeavyAt: 0, specialAt: 0, specialBlockedUntil: 0 });
      if (person.speech) setActivity(person);
    }
    desks.forEach(desk => Object.assign(desk, { attended: false, beat: -1, beatAt: .62 + desk.index * .63, joke: 0 }));
    for (const shot of flying) {
      scene.remove(shot.object);
      removeRing(shot.ring);
    }
    for (const peel of peels) scene.remove(peel.object);
    for (const drop of cashDrops) { scene.remove(drop.object); drop.beam.material.dispose(); }
    for (const parcel of parcelDrops) scene.remove(parcel.object);
    parcelDrops.length = 0;
    for (const bug of bugs) scene.remove(bug.object);
    bugs.length = 0;
    for (const scream of screamWaves) {
      removeRing(scream.warning);
      removeRing(scream.wave);
    }
    for (const effect of particles) scene.remove(effect.object);
    for (const spill of bloodSpills) removeBloodSpill(spill);
    for (const caption of captions) caption.item.remove();
    flying.length = peels.length = cashDrops.length = screamWaves.length = specialDeck.length = particles.length = bloodSpills.length = captions.length = 0;
    keys.clear();
    releaseJoystick();
    byId('banana-splash').replaceChildren();
    byId('splash').hidden = true;
    byId('play-controls').hidden = lanEnabled;
    byId('pause').hidden = lanEnabled;
    if (!lanEnabled) canvas.focus({ preventScroll: true });
    showPrompt('<b>Pick any desk.</b> Chain hits to finish tickets faster.', 1.65);
    updateHud();
  }

  function togglePause(force = false) {
    if (lanEnabled || phase !== 'play' || paused && force) return;
    paused = !paused;
    keys.clear();
    releaseJoystick();
    byId('play-controls').hidden = paused;
    byId('pause').hidden = paused;
    if (paused) {
      showPrompt('');
      showCard('Shift paused', 'Coffee <em>break.</em>', 'Your sprint clock is paused.', 'Resume shift');
    } else {
      byId('splash').hidden = true;
      canvas.focus({ preventScroll: true });
      wakeAudio();
    }
  }

  function releaseJoystick() {
    joyPointer = null;
    joyX = joyY = 0;
    byId('knob').style.transform = '';
  }

  function dragJoystick(event) {
    if (event.pointerId !== joyPointer) return;
    const rect = byId('stick').getBoundingClientRect();
    const travel = rect.width * .31;
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    const magnitude = Math.max(travel, Math.hypot(x, y));
    joyX = x / magnitude;
    joyY = y / magnitude;
    byId('knob').style.transform = `translate(${joyX * travel}px,${joyY * travel}px)`;
  }

  function inputLash(event) {
    if (phase !== 'play' || cinematic || paused || lanEnabled && lan?.slot !== 0) return;
    wakeAudio();
    const target = event ? clickTarget(event) : null;
    if (lanEnabled) lan.send('lash', { target: target ? target.index + 1 : null });
    else lash(target);
  }

  function inputAbility(kind) {
    const special = specialNumber(kind);
    const cto = !lanEnabled || lan?.slot === 0;
    const button = special ? byId(cto ? 'cto-specials' : 'employee-specials').children[special - 1] : byId(`${kind}-action`);
    if (!button || lan?.watchingRoom || button.disabled) return;
    wakeAudio();
    if (lan && special && !readyAt(playerSpecialAt(lan.slot) - specialBuffer)) {
      if (!reducedMotion) button.animate([0, -4, 4, -2, 0].map(x => ({ transform: `translateX(${x}px)` })), 180);
      return;
    }
    if (lan) lan.send(kind, undefined, special > 0);
    else if (special) useCtoExtra(kind);
  }


  function releaseControls() {
    keys.clear();
    releaseJoystick();
    if (lan?.slot === 0 && phase === 'play') lan.move(0, 0, true);
  }

  function resetLanRound(seed) {
    if (seed === null && phase === 'intro') return;
    random = seededRandom(seed ?? 0);
    ctoHuman = false;
    networkX = networkY = nextAiLash = nextAiPath = ambienceTime = 0;
    aiPath = [];
    flatDir.set(0, 0, 0);
    resetGame();
    if (seed === null) {
      phase = 'intro';
      aimRing.visible = false;
      showPrompt('');
      animatePeople(0, 0);
    }
  }

  function applyNetworkInput([, slot, kind, first, second]) {
    if (kind === 'joined' || kind === 'left') {
      const joined = kind === 'joined';
      if (!joined) queuedSpecials.delete(slot);
      if (slot === 0) {
        ctoHuman = joined;
        networkX = networkY = 0;
        nextAiPath = 0;
        aiPath = [];
      } else {
        const person = crew[slot - 1];
        employeePlayers += Number(joined) - Number(person.human);
        if (joined && !competitive && phase === 'play') {
          competitive = true;
          goldUntil = Math.min(goldUntil, time + 2.5);
          paperUntil = Math.min(paperUntil, time + 2.5);
        }
        person.human = joined;
        if (joined && person === mahshid) earthquakePending = false;
        if (!joined && Number.isFinite(person.throwAt)) person.throwAt = Math.max(person.throwAt, time + .55);
      }
      return;
    }
    if (slot === 0 && ctoHuman) {
      if (kind === 'move') {
        networkX = first;
        networkY = second;
      } else if (kind === 'lash') {
        lash(first === null ? null : crew[first - 1]);
      } else if (specialNumber(kind)) {
        playerSpecial(slot, kind);
      }
    } else if (slot > 0 && crew[slot - 1].human) {
      if (specialNumber(kind)) playerSpecial(slot, kind);
      else if (phase === 'play' && !cinematic && nextRoundAt === Infinity) {
        const person = crew[slot - 1];
        if (readyAt(abilityAvailableAt(person, kind))) {
          throwProp(person, kind === 'heavy' ? pickPerson(heavyThrows) : regularProp(person), true);
        }
      }
    }
  }

  function drawLanControls(catchingUp) {
    const slot = lan.slot;
    const visible = phase === 'play' && !catchingUp && !lan.watchingRoom;
    const person = slot > 0 ? crew[slot - 1] : null;
    byId('play-controls').hidden = !(visible && slot === 0);
    byId('coworker-controls').hidden = !(visible && person);
    playerTag.classList.toggle('local', slot === 0);
    for (const coworker of crew) coworker.tag.classList.toggle('local', coworker === person);
    if (lan.connected && slot === 0 && phase === 'play') lan.move(...(visible ? localMovement() : [0, 0]));
    if (visible && slot === 0) drawSpecials('cto', 'Farshad', playerSpecialAt(0));
    if (!visible || !person) return;
    for (const kind of ['small', 'heavy']) {
      drawAbilityButton(byId(`${kind}-action`), kind, abilityAvailableAt(person, kind), !person.human || !!cinematic);
    }
    drawSpecials('employee', person.spec.name, abilityAvailableAt(person, 'special1'), !person.human);
  }

  function drawAbilityButton(button, kind, until, unavailable, queued) {
    const blocked = !readyAt(until);
    // Wi-Fi specials stay pressable while they cool down, because a press can be held for later.
    const holdable = lanEnabled && specialNumber(kind) > 0;
    button.disabled = unavailable || paused || phase !== 'play' || !holdable && (blocked || nextRoundAt !== Infinity);
    const chosen = queued?.kind === kind;
    button.classList.toggle('cooling', holdable && blocked && !chosen);
    button.classList.toggle('queued', chosen);
    const place = chosen ? [...queuedSpecials.values()].indexOf(queued) : 0;
    const hint = chosen ? (place ? `Queued · #${place + 1}` : 'Up next') :
      blocked ? `${Math.ceil((until - time) * 10) / 10} s` : 'Ready';
    if (button.lastElementChild.textContent !== hint) button.lastElementChild.textContent = hint;
  }

  function drawSpecials(side, name, until, unavailable = false) {
    const list = byId(`${side}-specials`);
    if (list.dataset.name !== name) {
      list.dataset.name = name;
      list.replaceChildren(...abilitiesOf(name).map((ability, index) => {
        const button = document.createElement('button');
        button.className = 'action';
        button.innerHTML = `<span><kbd>${index + 1}</kbd> ${ability.name}</span><small class="ability-info"></small>`;
        if (ability.description) button.title = ability.description;
        button.addEventListener('click', () => inputAbility(`special${index + 1}`));
        return button;
      }));
      list.style.setProperty('--count', list.children.length);
    }
    const queued = queuedSpecials.get(lan?.slot);
    [...list.children].forEach((button, index) => {
      drawAbilityButton(button, `special${index + 1}`, until, unavailable || !lanEnabled && !!cinematic, queued);
    });
  }

  byId('banana-splash').addEventListener('animationend', event => {
    if (event.animationName === 'pulp-slide') byId('banana-splash').replaceChildren();
  });
  const stick = byId('stick');
  stick.addEventListener('pointerdown', event => {
    if (joyPointer !== null) return;
    joyPointer = event.pointerId;
    stick.setPointerCapture(event.pointerId);
    dragJoystick(event);
  });
  stick.addEventListener('pointermove', dragJoystick);
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stick.addEventListener(event, pointer => { if (pointer.pointerId === joyPointer) releaseJoystick(); });
  }
  byId('start').addEventListener('click', () => { if (lan) lan.end(); else if (paused) togglePause(); else resetGame(); });
  byId('reset').addEventListener('click', () => { if (lan) lan.end(); else resetGame(); });
  byId('pause').addEventListener('click', () => togglePause());
  byId('sound').addEventListener('click', () => {
    muted = !muted;
    byId('sound').setAttribute('aria-pressed', String(muted));
    byId('sound').setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
    syncGameAudio();
    if (!muted) { wakeAudio(); beep(430, 570, .1, .025); }
  });
  byId('lash-action').addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    inputLash();
  });
  byId('lash-action').addEventListener('click', event => { if (event.detail === 0) inputLash(); });
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    if (!(lan?.slot > 0)) inputLash(event);
  });
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  for (const kind of ['small', 'heavy']) {
    byId(`${kind}-action`).addEventListener('click', () => inputAbility(kind));
  }
  const moveKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']);
  addEventListener('keydown', event => {
    if (event.code === 'Escape' && !event.repeat) togglePause();
    if (phase !== 'play' || paused || lan?.watchingRoom) return;
    const special = specialKey(event.code);
    if (special && !event.repeat && (!lanEnabled || lan?.slot != null)) {
      event.preventDefault();
      inputAbility(special);
      return;
    }
    if (lan?.slot > 0) {
      const kind = dropKeys[event.code];
      if (kind && !event.repeat && !(event.code === 'Space' && event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        inputAbility(kind);
      }
      return;
    }
    if (lanEnabled && lan?.slot !== 0) return;
    if (moveKeys.has(event.code)) {
      event.preventDefault();
      keys.add(event.code);
    }
    if (event.code === 'Space' && !event.repeat && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault();
      inputLash();
    }
  });
  addEventListener('keyup', event => keys.delete(event.code));
  addEventListener('blur', releaseControls);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      releaseControls();
      togglePause(true);
    }
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    togglePause(true);
    byId('error').hidden = false;
  });
  canvas.addEventListener('webglcontextrestored', () => { byId('error').hidden = true; });
  new ResizeObserver(resize).observe(stage);
  resize();
  player.root.rotation.y = facing;
  let previous = performance.now();

  function simulate(dt, commands = [], historical = false) {
    replaying = historical;
    for (const command of commands) applyNetworkInput(command);
    ambienceTime += paused || cinematic ? 0 : dt;
    if (dt && phase === 'play' && !paused && !cinematic) {
      time += dt;
      if (silentFilmUntil && time >= silentFilmUntil) setSilentFilm(0);
      const movement = !lanEnabled ? localMovement() : ctoHuman ? [networkX, networkY] : aiMovement();
      if (!cinematic) move(dt, ...movement);
      if (!cinematic) updateCrew(dt);
      if (phase === 'play' && !cinematic && !activePlayerCast?.remaining && !queuedSpecials.size) {
        requestMassage();
        if (!cinematic) updateSpecialMoves();
      }
      if (!cinematic) {
        if (phase === 'play') updateThrows();
        if (phase === 'play') updateAbilityZones();
        if (phase === 'play') updateAsh();
        if (phase === 'play') updateScreamWaves();
        if (phase === 'play') updatePeels();
        if (phase === 'play') updateMoneyRain();
        if (phase === 'play') updateCashDrops();
        if (phase === 'play') updateParcels();
        if (phase === 'play') updateCookies(dt);
        if (phase === 'play') updateBats();
        if (phase === 'play') updateBugs(dt);
        if (phase === 'play') updateCtoCrying();
        updateEffects(dt);
        if (phase === 'play' && nextRoundAt === Infinity && time >= deadline) closeSprint();
        if (phase === 'play' && time >= nextRoundAt) advanceSprint();
      }
      if (phase === 'play' && !cinematic) {
        const selected = nearest(lashReach());
        aimRing.visible = !!selected;
        aimed = selected;
        if (selected) aimRing.position.set(selected.spec.x, .025, selected.spec.z);
        if (time >= noticeUntil) {
          if (time - slippedAt < slipLength) showPrompt('<b>Banana slip!</b> · Get up and watch for peels.');
          else if (screamWaves.length) showPrompt('<b>Sonic scream!</b> · Get outside the pink circle.');
          else if (abilityZones.some(zone => zone.by)) {
            const { by, ability } = abilityZones.find(zone => zone.by);
            showPrompt(`<b>${by} · ${ability.name}</b>${lanEnabled ? ` · ${ability.description}` : ability.damage ? ' · Step out of the marked floor zones.' : ''}`);
          }
          else if (flying.some(shot => shot.prop.heavy)) showPrompt('<b>That’s furniture!</b> Get out of the big orange ring.');
          else if (flying.some(shot => shot.prop.kind === 'tea')) showPrompt('<b>Hot tea!</b> · Dodge the amber landing ring.');
          else if (flying.some(shot => shot.prop.kind === 'banana')) showPrompt('<b>Peel incoming!</b> · Avoid the yellow trap when it lands.');
          else if (flying.length) showPrompt('<b>Incoming!</b> · Step out of the red landing rings.');
          else if (cookies.length) showPrompt('<b>Tracking cookies!</b> Lash each one twice, then eat the crumbs.');
          else if (time < discoUntil) showPrompt('<b>Karaoke!</b> Lash on the beat for +20 pts.');
          else if (time < batsUntil) showPrompt('<b>Bats!</b> Every lash scares two away.');
          else if (crumbs.some(crumb => crumb.pizza)) showPrompt('<b>Pizza on the floor.</b> Walk over a slice for +4 HP.');
          else if (parcelDrops.length) showPrompt('<b>Unopened parcels.</b> Walk into one to see what Mahsa ordered.');
          else if (cashDrops.length) showPrompt('<b>Cash on the floor.</b> Green bills are 40 points. Pink ones are fake.');
          else if (bugs.length) showPrompt('<b>Bug swarm!</b> Keep moving.');
          else if (selected?.spec.role === 'CPO') showPrompt('<b>Naser · CPO</b> · Immune to the lash and office drama.');
          else if (selected && armored(selected)) showPrompt('<b>Armor up.</b> Two hits break a fresh shield.');
          else if (selected?.team === designTeam && !deskDone(designTeam)) showPrompt('<b>Design bonus</b> · Finish one ticket to recover up to 8 HP.');
          else if (selected?.team === productTeam && !deskDone(productTeam)) showPrompt(`<b>Product bonus</b> · Finish Aidin’s ticket to ${bonusTime ? 'earn 40 points' : `add ${scopeCut} seconds`}.`);
          else if (selected && isFocused(selected)) showPrompt(`<b>${selected.spec.role} is typing.</b> Chain hits to finish their tickets.`);
          else showPrompt('');
        }
      }
      if (!lanEnabled) updateHud();
    }
    if (phase !== 'play' || paused || cinematic) aimRing.visible = false;
    if (!paused) {
      if (cinematic) {
        updateCinematic(dt);
        if (!lanEnabled) updateHud();
      } else {
        updateInjuries(dt);
        animatePeople(dt, ambienceTime);
      }
      hitFlash = Math.max(0, hitFlash - dt * 2.8);
      if (phase === 'play' && queuedSpecials.size) playQueuedSpecials();
    }
    replaying = false;
    return phase !== 'end';
  }

  function frame(now) {
    const dt = Math.min(.1, Math.max(0, (now - previous) / 1000));
    previous = now;
    if (lan) {
      const catchingUp = lan.advance();
      drawLanControls(catchingUp);
      if (catchingUp) return;
      updateHud();
    } else {
      simulate(dt);
      if (phase === 'play' && !paused) drawSpecials('cto', 'Farshad', ctoSpecialAt, time - slippedAt < slipLength);
    }
    byId('flash').style.opacity = hitFlash;
    playerRing.visible = !cinematic;
    playerRing.position.x = player.root.position.x;
    playerRing.position.z = player.root.position.z;
    playerShadow.position.x = player.root.position.x;
    playerShadow.position.z = player.root.position.z;
    targetArrow.visible = aimRing.visible && !!aimed;
    if (targetArrow.visible) {
      const bounce = reducedMotion ? 0 : Math.abs(Math.sin(time * 6)) * .16;
      targetArrow.position.set(aimed.spec.x, (aimed.spec.guest ? 2.42 : 2.72) + bounce + aimed.lift, aimed.spec.z);
      targetArrow.rotation.y = time * 2.4;
      aimRing.scale.setScalar(reducedMotion ? 1 : 1 + Math.sin(time * 9) * .06);
    }
    updateSky(reducedMotion ? 0 : ambienceTime);
    updateStatus();
    updateCamera(dt);
    if (!cinematic) drawLabels();
    renderer.render(scene, camera);
  }

  if (lanEnabled) {
    stage.classList.add('lan');
    lan = createLanRoom([{ name: 'Farshad', role: 'CTO' }, ...crewSpecs].map(({ name, role }) => ({ name, role, abilities: abilitiesOf(name).map(ability => ability.name) })), {
      reset: resetLanRound, simulate, showing: () => cinematic ? (cinematic.kind === 'intro' ? 'brief' : 'film') : abilityZones.length ? 'brief' : 'live', wakeAudio, onOpen: releaseControls,
      onClose: () => canvas.focus({ preventScroll: true }),
    });
  }
  // Prepare every special's materials now, so the first use of each one doesn't stall the picture.
  renderer.compile(scene, camera);
  renderer.setAnimationLoop(frame);
}

function launch() {
  try {
    startGame();
  } catch (error) {
    console.error(error);
    byId('error').hidden = false;
  }
}

// The board and the welcome mat are painted onto canvas, so the embedded font has to be ready first.
Promise.race([
  document.fonts.load('800 40px Vazirmatn').catch(() => {}),
  new Promise(resolve => setTimeout(resolve, 1500)),
]).then(launch);
