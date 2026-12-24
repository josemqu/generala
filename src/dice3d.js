// Dados 3D del inicio. Este módulo se carga aparte para no demorar el resto de la app.
import {
  AmbientLight, BufferGeometry, CanvasTexture, DirectionalLight, Float32BufferAttribute, Group, LatheGeometry, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, Path, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Euler,
  Scene, Shape, ShapeGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Medidas de un dado de arista 1.
const EDGE_RADIUS = 0.17;
const FLAT = 0.5 - EDGE_RADIUS;
const PIP_OFFSET = 0.215;
const PIP_RADIUS = 0.082;
const PIP_DEPTH = 0.05;
const BEVEL = 0.014;

// Como en un dado real: las caras opuestas suman 7 y 1, 2 y 3 giran en sentido antihorario.
const FACES = {
  1: [0, 1, 0], 2: [0, 0, 1], 3: [1, 0, 0],
  4: [-1, 0, 0], 5: [0, 0, -1], 6: [0, -1, 0]
};
const FRONT = new Vector3(0, 0, 1);

// Lugares fijos, para que los dados no se pisen ni tapen las estrellas. x: posición horizontal (0 a 1).
// y: altura respecto del centro. size: arista. Ambas, en proporción al alto de la escena.
const SLOTS = [
  { x: 0.2, y: 0.01, size: 0.53, phase: 0 },
  { x: 0.51, y: 0.13, size: 0.43, phase: 2.1 },
  { x: 0.81, y: -0.02, size: 0.48, phase: 4.2 }
];
const COLORS = [
  { color: "#fff8ec", pip: "#33244d" },
  { color: "#ffc235", pip: "#4a2c0a" },
  { color: "#ff749c", pip: "#ffffff" }
];

const between = (min, max) => min + Math.random() * (max - min);
const randomSign = () => (Math.random() < 0.5 ? -1 : 1);

function shuffled(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Una cara al frente (distinta de la anterior) y una inclinación que siempre deja ver tres caras.
function randomPose(previousFace) {
  const faces = [1, 2, 3, 4, 5, 6].filter((face) => face !== previousFace);
  return {
    face: faces[Math.floor(Math.random() * faces.length)],
    quarterTurn: Math.floor(Math.random() * 4) * (Math.PI / 2),
    tilt: [between(0.4, 0.62), randomSign() * between(0.35, 0.72), between(-0.24, 0.24)]
  };
}

function poseQuaternion({ face, quarterTurn, tilt }) {
  return new Quaternion().setFromEuler(new Euler(...tilt))
    .multiply(new Quaternion().setFromAxisAngle(FRONT, quarterTurn))
    .multiply(new Quaternion().setFromUnitVectors(new Vector3(...FACES[face]), FRONT));
}

// Una tirada nueva por cada carga de la app: cambian el color de cada lugar, la cara, la inclinación y el giro.
// Al navegar entre pestañas se conserva.
function rollDice() {
  const colors = shuffled(COLORS);
  return SLOTS.map((slot, index) => ({
    ...slot,
    ...colors[index],
    y: slot.y + between(-0.03, 0.03),
    ...randomPose(),
    tumble: [-between(5, 8), randomSign() * between(3.5, 6.5), randomSign() * between(2, 4)]
  }));
}

const DICE = rollDice();

const FOV = 24;
const INTRO_MS = 1150;
const STAGGER_MS = 110;
const ROLL_MS = 750;
const ROLL_HOP = 0.17;
const MAX_CONTEXT_LOSSES = 3;

const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
let stage = null;
let host = null;
let frame = 0;
let introStart = null;
let hovered = -1;
let contextLosses = 0;

function pipPositions(number) {
  const p = PIP_OFFSET;
  const diagonal = [[-p, p], [p, -p]];
  const corners = [...diagonal, [p, p], [-p, -p]];
  return {
    1: [[0, 0]], 2: diagonal, 3: [...diagonal, [0, 0]], 4: corners,
    5: [...corners, [0, 0]], 6: [...corners, [-p, 0], [p, 0]]
  }[number];
}

function plain(geometry) {
  const result = geometry.index ? geometry.toNonIndexed() : geometry;
  result.deleteAttribute("uv");
  return result;
}

// Aristas y esquinas redondeadas, sin el cuadrado plano de cada cara (ahí van los huecos).
function shellGeometry() {
  const box = new RoundedBoxGeometry(1, 1, 1, 7, EDGE_RADIUS);
  const { position, normal } = box.attributes;
  const positions = [];
  const normals = [];
  for (let i = 0; i < position.count; i += 3) {
    const isFlat = [0, 1, 2].every((k) => Math.max(Math.abs(normal.getX(i + k)), Math.abs(normal.getY(i + k)), Math.abs(normal.getZ(i + k))) > 0.99999);
    const sameSide = [1, 2].every((k) => normal.getX(i) * normal.getX(i + k) + normal.getY(i) * normal.getY(i + k) + normal.getZ(i) * normal.getZ(i + k) > 0.999);
    if (isFlat && sameSide) continue;
    for (let k = 0; k < 3; k += 1) {
      positions.push(position.getX(i + k), position.getY(i + k), position.getZ(i + k));
      normals.push(normal.getX(i + k), normal.getY(i + k), normal.getZ(i + k));
    }
  }
  const shell = new BufferGeometry();
  shell.setAttribute("position", new Float32BufferAttribute(positions, 3));
  shell.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  return shell;
}

function dieGeometries() {
  const body = [shellGeometry()];
  const pips = [];
  const outer = PIP_RADIUS + BEVEL;
  const rimProfile = Array.from({ length: 6 }, (_, i) => {
    const angle = (i / 5) * (Math.PI / 2);
    return new Vector2(outer - Math.sin(angle) * BEVEL, -(1 - Math.cos(angle)) * BEVEL);
  });
  const bowlProfile = Array.from({ length: 10 }, (_, i) => {
    const angle = (i / 9) * (Math.PI / 2);
    return new Vector2(Math.cos(angle) * PIP_RADIUS, -BEVEL - Math.sin(angle) * (PIP_DEPTH - BEVEL));
  });
  const rim = plain(new LatheGeometry(rimProfile, 32).rotateX(Math.PI / 2));
  const bowl = plain(new LatheGeometry(bowlProfile, 32).rotateX(Math.PI / 2));

  for (const [number, normal] of Object.entries(FACES)) {
    const turn = new Quaternion().setFromUnitVectors(FRONT, new Vector3(...normal));
    const place = (geometry, x, y) => geometry.clone().translate(x, y, 0.5).applyQuaternion(turn);
    const shape = new Shape([new Vector2(-FLAT, -FLAT), new Vector2(FLAT, -FLAT), new Vector2(FLAT, FLAT), new Vector2(-FLAT, FLAT)]);
    for (const [x, y] of pipPositions(number)) {
      shape.holes.push(new Path().absarc(x, y, outer, 0, Math.PI * 2, true));
      body.push(place(rim, x, y));
      pips.push(place(bowl, x, y));
    }
    body.push(place(plain(new ShapeGeometry(shape, 32)), 0, 0));
  }
  return { body: mergeGeometries(body), pips: mergeGeometries(pips) };
}

function shadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(20, 8, 44, 1)");
  gradient.addColorStop(0.45, "rgba(20, 8, 44, .62)");
  gradient.addColorStop(1, "rgba(20, 8, 44, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function createStage() {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  canvas.className = "dice-canvas";

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.42;
  room.dispose();
  pmrem.dispose();

  const key = new DirectionalLight("#fff6e6", 1.75);
  key.position.set(-2.5, 5, 4.5);
  const bounce = new DirectionalLight("#b69aff", 0.9);
  bounce.position.set(3, -3, 2.5);
  scene.add(key, bounce, new AmbientLight("#ffffff", 0.62));

  const geometries = dieGeometries();
  const shadowMap = shadowTexture();
  const dice = DICE.map((spec) => {
    const group = new Group();
    group.add(
      new Mesh(geometries.body, new MeshPhysicalMaterial({ color: spec.color, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.16 })),
      new Mesh(geometries.pips, new MeshPhysicalMaterial({ color: spec.pip, roughness: 0.45, clearcoat: 0.3 }))
    );
    const shadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false, depthTest: false }));
    shadow.renderOrder = -1;
    scene.add(shadow, group);
    return { spec, group, rest: poseQuaternion(spec), shadow, roll: null };
  });

  canvas.addEventListener("webglcontextlost", () => {
    contextLosses += 1;
    const lastHost = host;
    unmountDice();
    stage = null;
    canvas.remove();
    lastHost?.classList.remove("is-3d");
    if (contextLosses < MAX_CONTEXT_LOSSES && lastHost?.isConnected) window.setTimeout(() => { if (lastHost.isConnected && !host) mountDice(lastHost); }, 300);
  });

  return { renderer, canvas, scene, camera: new PerspectiveCamera(FOV, 1, 0.1, 50), dice, width: 0, height: 0 };
}

const observer = new ResizeObserver(() => { if (host && resize()) draw(performance.now()); });

function resize() {
  const width = host.clientWidth;
  const height = host.clientHeight;
  if (!width || !height || (width === stage.width && height === stage.height)) return false;
  Object.assign(stage, { width, height });
  // El lienzo sobresale de la escena para que los giros y rebotes no se corten.
  const bleed = parseFloat(getComputedStyle(stage.canvas).getPropertyValue("--bleed")) || 0;
  const canvasHeight = height + bleed * 2;
  stage.renderer.setSize(width + bleed * 2, canvasHeight, false);
  // Una unidad del mundo equivale al alto de la escena.
  const worldHeight = canvasHeight / height;
  stage.camera.aspect = (width + bleed * 2) / canvasHeight;
  stage.camera.position.z = worldHeight / 2 / Math.tan((FOV * Math.PI) / 360);
  stage.camera.updateProjectionMatrix();
  return true;
}

const spin = new Quaternion();
const spinEuler = new Euler();
const pose = new Quaternion();
const rollTurn = new Quaternion();

function draw(now) {
  const still = motionQuery.matches;
  const seconds = now / 1000;
  stage.dice.forEach((die, index) => {
    const { spec, group, rest, shadow } = die;
    if (die.roll && now - die.roll.start >= ROLL_MS) die.roll = null;
    const rolled = die.roll ? Math.max(0, now - die.roll.start) / ROLL_MS : 0;
    const progress = still ? 1 : Math.min(1, Math.max(0, (now - introStart - index * STAGGER_MS) / INTRO_MS));
    const left = (1 - progress) ** 3;
    const swing = still ? 0 : Math.sin(seconds * 1.35 + spec.phase);
    const drift = still ? 0 : Math.sin(seconds * 0.8 + spec.phase * 1.7);
    const fall = still ? 0 : Math.abs(Math.cos(progress * Math.PI * 2.5)) * (1 - progress) ** 1.6;
    const lift = swing * 0.028 + fall * 0.75 + Math.sin(rolled * Math.PI) * ROLL_HOP;
    const x = (spec.x - 0.5) * (stage.width / stage.height);

    group.position.set(x, spec.y + lift, 0);
    group.scale.setScalar(spec.size * Math.min(1, progress * 5));
    spinEuler.set(left * spec.tumble[0] + swing * 0.05, left * spec.tumble[1] + drift * 0.13, left * spec.tumble[2]);
    pose.copy(rest);
    if (die.roll) {
      // Una vuelta completa mientras pasa de la posición anterior a la nueva.
      const eased = 1 - (1 - rolled) ** 3;
      pose.slerpQuaternions(die.roll.from, rest, eased).premultiply(rollTurn.setFromAxisAngle(die.roll.axis, eased * Math.PI * 2));
    }
    group.quaternion.copy(spin.setFromEuler(spinEuler)).multiply(pose);

    const spread = spec.size * (1.35 - Math.min(lift, 0.5) * 0.7);
    shadow.position.set(x, -0.455, -0.5);
    shadow.scale.set(spread, spread * 0.17, 1);
    shadow.material.opacity = Math.min(1, progress * 5) * (0.5 - Math.min(lift, 0.4));
  });
  stage.renderer.render(stage.scene, stage.camera);
}

function dieAt(event) {
  const box = host.getBoundingClientRect();
  const x = (event.clientX - box.left - box.width / 2) / box.height;
  const y = 0.5 - (event.clientY - box.top) / box.height;
  return stage.dice.findIndex(({ spec }) => Math.hypot(x - (spec.x - 0.5) * (box.width / box.height), y - spec.y) < spec.size * 0.72);
}

function rollDie(index) {
  const die = stage.dice[index];
  const now = performance.now();
  if (!die || die.roll || now < introStart + index * STAGGER_MS + INTRO_MS) return;
  const from = die.rest;
  Object.assign(die.spec, randomPose(die.spec.face));
  die.rest = poseQuaternion(die.spec);
  if (motionQuery.matches) { draw(now); return; }
  die.roll = { start: now, from, axis: new Vector3(-1, randomSign() * between(0.3, 1), between(-0.4, 0.4)).normalize() };
}

// Con el mouse, cada dado rueda al entrar el cursor. En pantallas táctiles, al tocarlo (no al desplazar la página).
function onPointerMove(event) {
  if (event.pointerType !== "mouse" || !host) return;
  const index = dieAt(event);
  if (index === hovered) return;
  hovered = index;
  host.style.cursor = index < 0 ? "" : "pointer";
  if (!motionQuery.matches) rollDie(index);
}

function onPointerLeave() { hovered = -1; }

function onClick(event) { if (host) rollDie(dieAt(event)); }

function loop(now) {
  if (!host?.isConnected) { unmountDice(); return; }
  draw(now);
  frame = requestAnimationFrame(loop);
}

function play() {
  cancelAnimationFrame(frame);
  introStart ??= performance.now();
  draw(performance.now());
  if (!motionQuery.matches) frame = requestAnimationFrame(loop);
}

motionQuery.addEventListener("change", () => { if (host) play(); });

/** Muestra los dados en `element`. Reutiliza el mismo lienzo en cada llamada. Lanza un error si no hay WebGL. */
export function mountDice(element) {
  stage ??= createStage();
  if (host !== element) {
    hovered = -1;
    element.addEventListener("pointermove", onPointerMove);
    element.addEventListener("pointerleave", onPointerLeave);
    element.addEventListener("click", onClick);
  }
  host = element;
  host.prepend(stage.canvas);
  host.classList.add("is-3d");
  observer.disconnect();
  observer.observe(host);
  resize();
  play();
}

/** Detiene la animación cuando el inicio no está a la vista. */
export function unmountDice() {
  cancelAnimationFrame(frame);
  observer.disconnect();
  host = null;
}
