import * as THREE from './vendor/three.module.min.js';
import {
  createStoneFloorTextures,
  createWoodFloorTextures,
  createManorWallTextures,
  createRoundTableTexture,
  createDoorTexture,
  createPixelPlaqueTexture,
  createHallRugTexture,
  createBeddingTexture,
  createParchmentScrollTexture,
  createHD2DPostPass,
} from './pixel-textures.js?v=pixel-hd2d-10';

const PIXEL_CANARY = 'king-game:pixel-hd2d:1.0.0';
const EMBEDDED = window.__KING_GAME_3D_EMBEDDED__ === true || new URLSearchParams(location.search).get('embedded') === '1';

const root = document.querySelector('#kg-game');
root.dataset.runtimeCanary = PIXEL_CANARY;
root.dataset.embedded = EMBEDDED ? 'true' : 'false';

const viewport = document.querySelector('#viewport');
const miniMap = document.querySelector('#miniMap');
const mapCtx = miniMap.getContext('2d');
const loadingState = document.querySelector('#loadingState');
const zoneLabel = document.querySelector('#zoneLabel');
const locationTag = document.querySelector('#locationTag');
const roomPromptKicker = document.querySelector('#roomPromptKicker');
const roomPromptName = document.querySelector('#roomPromptName');
const roomCrest = document.querySelector('#roomCrest');
const roomOccupants = document.querySelector('#roomOccupants');
const roomActionText = document.querySelector('#roomActionText');
const orbitBar = document.querySelector('#orbitBar');
const roomPipsEl = document.querySelector('#roomPips');
const hoverLabel = document.querySelector('#hoverLabel');
const hoverLabelText = document.querySelector('#hoverLabelText');
const transitionVeil = document.querySelector('#transitionVeil');
const leftDrawer = document.querySelector('#leftDrawer');
const leftDrawerTitle = document.querySelector('#leftDrawerTitle');
const leftDrawerBody = document.querySelector('#leftDrawerBody');
const dialogLayer = document.querySelector('#dialogLayer');
const dialogKicker = document.querySelector('#dialogKicker');
const dialogTitle = document.querySelector('#dialogTitle');
const dialogBody = document.querySelector('#dialogBody');
const dialogPrimary = document.querySelector('#dialogPrimary');
const partyList = document.querySelector('#partyList');
const drawerScrim = document.querySelector('#drawerScrim');
const toastEl = document.querySelector('#toast');

// ---------------------------------------------------------------------------
// World Constants (aligned with src/frontend-game-demo/game.js room & character contract)
// ---------------------------------------------------------------------------
const ROOM_NAMES = ['穆裳希', '林安', '许知夏', '你的房间', '王可可', '张曲溪'];
const ROOM_LABELS = ['穆裳希的房间', '林安的房间', '许知夏的房间', '你的房间', '王可可的房间', '张曲溪的房间'];
const ROOM_COLORS = [0x8b4450, 0x9c7848, 0x3b807d, 0x6c6b88, 0x4f74a0, 0x677a4a];
const SLOT_STEP = Math.PI / 3; // 60 deg per room
const HALL_RADIUS = 6.7;
const TABLE_RADIUS = 1.92;
const PLAYER_ORBIT_RADIUS = 4.35; // Between round table chairs & far doors
const WALL_HEIGHT = 2.9;
const ROOM_W = 6.4;
const ROOM_D = 5.6;

const CHARACTER_SPECS = [
  {
    id: 'lin',
    name: '林安',
    height: 169,
    bust: '../assets/oil/lin-an.webp',
    sprite: './assets/runtime/sprites/lin-an-pixel.png',
    idleSprite: './assets/runtime/sprites/lin-an-pixel-idle.png',
    color: '#65c7b7',
    hallAngle: 1 * SLOT_STEP - 0.14,
    hallRadius: 3.65,
    note: '她戴着棕色格子侦探帽，轻扶帽檐，神情轻快却在暗自观察每个人。',
  },
  {
    id: 'mu',
    name: '穆裳希',
    height: 172,
    bust: '../assets/oil/mu-shangxi.webp',
    sprite: './assets/runtime/sprites/mu-shangxi-pixel.png',
    idleSprite: './assets/runtime/sprites/mu-shangxi-pixel-idle.png',
    color: '#8da6e8',
    hallAngle: 0 * SLOT_STEP + 0.12,
    hallRadius: 3.65,
    note: '银白色长发束在侧肩，酒红宽裤与深色针织上衣让她始终保持着冷静距离。',
  },
  {
    id: 'zhang',
    name: '张曲溪',
    height: 175,
    bust: '../assets/oil/zhang-quxi.webp',
    sprite: './assets/runtime/sprites/zhang-quxi-pixel.png',
    idleSprite: './assets/runtime/sprites/zhang-quxi-pixel-idle.png',
    color: '#e17897',
    hallAngle: 5 * SLOT_STEP + 0.14,
    hallRadius: 3.65,
    note: '高马尾配黑色露腰背心与系在腰间的军绿外套，站姿利落警觉。',
  },
  {
    id: 'wang',
    name: '王可可',
    height: 168,
    bust: '../assets/oil/wang-keke.webp',
    sprite: './assets/runtime/sprites/wang-keke-pixel.png',
    idleSprite: './assets/runtime/sprites/wang-keke-pixel-idle.png',
    color: '#c697ed',
    hallAngle: 4 * SLOT_STEP - 0.12,
    hallRadius: 3.65,
    note: '雾蓝色针织开衫与深色百褶裙，语气温和克制，指尖轻拢在衣襟前。',
  },
  {
    id: 'zhixia',
    name: '许知夏',
    role: '住校大学生',
    height: 162,
    bust: '../assets/oil/xu-zhixia.webp',
    sprite: './assets/runtime/sprites/xu-zhixia-pixel.png',
    idleSprite: './assets/runtime/sprites/xu-zhixia-pixel-idle.png',
    color: '#f0b36a',
    hallAngle: 2 * SLOT_STEP + 0.08,
    hallRadius: 3.65,
    note: '灰青色 Polo 衫与深蓝短裤，青橘双色发圈绑着低双马尾，目光信赖地望着你。',
  },
];

// Special Archive Effigy: Han Xuan Scarecrow (appears in central hall between Mu Shangxi & Lin An when unlocked)
const SCARECROW_SPEC = {
  id: 'han-xuan-scarecrow',
  name: '韩璇',
  displayName: '韩璇 · 稻草人',
  height: 174,
  bust: '../assets/han-xuan-scarecrow.webp',
  sprite: './assets/runtime/sprites/han-xuan-scarecrow-pixel.png',
  color: '#c9a964',
  hallAngle: 0.52, // 圆桌旁，穆裳希与林安之间
  hallRadius: 3.85,
  note: '众人离开房间后才发现它立在圆桌旁。稻草扎成的人形没有机关反应，脸上贴着一张只写有“韩璇”的纸。',
};
const FORCE_PREVIEW_SCARECROW = new URLSearchParams(location.search).get('scarecrow') === '1';

// 5-person bedroom lineup matching 3D parity (clear of bed, toilet & front exit)
const ROOM_LINEUP_X = [-1.92, -0.96, 0, 0.96, 1.92];
const ROOM_LINEUP_Z = -0.35;

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
let hostSnapshot = null;
let hostOverlayBlocked = false;
let hostActive = true;
let lastHostPlace = null;
let tableFocus = false;
let tableFocusMix = 0;
let paperProgress = 0;
let lastTableProjection = '';
let lastPose = '';
let lastPoseAt = 0;
let entryPoseApplied = false;
let toastTimer = null;
let transitioning = false;
let demoRoomSpread = false;

const state = {
  zone: 'hall',          // 'hall' | 'room'
  activeRoom: 3,         // 0..5 (defaults facing 你的房间 on hall or current room)
  worldAngle: 3 * SLOT_STEP,       // current rotation of circular hall (radians)
  targetAngle: 3 * SLOT_STEP,      // target rotation for smooth snapping/orbit
  orbitSpeed: 1.55,                // radians/sec when holding A/D
  roomMoveSpeed: 3.1,              // m/s inside individual room
  roomPlayerPos: new THREE.Vector3(0, 0, 1.45),
  roomPlayerTarget: new THREE.Vector3(0, 0, 1.45),
  playerFacing: 1,       // +1 right, -1 left (mirrors pixel sprite subtly on walk)
  isMoving: false,
  walkClock: 0,
  mapVisible: true,
  dialogAction: null,
  characterLocations: CHARACTER_SPECS.map(() => '中央大厅'),
  scarecrowUnlocked: FORCE_PREVIEW_SCARECROW,
};

// Tap vs Hold tracking (轻按切 6 档位，长按连续环绕)
const HOLD_THRESHOLD_MS = 185;
const holdInput = {
  left: { down: false, downAt: 0, continuous: false },
  right: { down: false, downAt: 0, continuous: false },
  up: false,
  down: false,
};

function clearSceneInput() {
  holdInput.left.down = holdInput.left.continuous = false;
  holdInput.right.down = holdInput.right.continuous = false;
  holdInput.up = holdInput.down = false;
}

function postHostIntent(action, extra = {}) {
  if (!EMBEDDED || window.parent === window) return false;
  window.parent.postMessage({ type: 'king-game-3d:intent', action, ...extra }, '*');
  return true;
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 1750);
}

// ---------------------------------------------------------------------------
// Three.js Renderer + Octopath HD-2D RenderTarget & Post-Processing
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x090b10, 1);
viewport.prepend(renderer.domElement);

renderer.domElement.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  if (EMBEDDED) postHostIntent('3d-error');
  else loadingState.textContent = 'WebGL 渲染暂不可用，请刷新重试。';
});

const renderTarget = new THREE.WebGLRenderTarget(1280, 720, {
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
  format: THREE.RGBAFormat,
});
const postPass = createHD2DPostPass();

// Main scene & Octopath fixed diorama camera
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x161924);
scene.fog = new THREE.FogExp2(0x1a1e2c, 0.011);

// Classic Octopath Traveler telephoto-ish FOV (~34 deg) for miniature HD-2D diorama look
const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.2, 65);
const HALL_CAM_POS = new THREE.Vector3(0, 7.25, 11.45);
const HALL_CAM_LOOK = new THREE.Vector3(0, 0.72, -0.55);
const ROOM_CAM_POS = new THREE.Vector3(0, 5.15, 7.65);
const ROOM_CAM_LOOK = new THREE.Vector3(0, 0.75, -0.45);
const TABLE_CAM_POS = new THREE.Vector3(0, 4.9, 0.01);
const TABLE_CAM_LOOK = new THREE.Vector3(0, 0.85, 0);

camera.position.copy(HALL_CAM_POS);
camera.lookAt(HALL_CAM_LOOK);

// ---------------------------------------------------------------------------
// Octopath Balanced & Crisp Indoor HD-2D Lighting
// ---------------------------------------------------------------------------
// Even warm-neutral indoor ambient base without blowing out highlights
scene.add(new THREE.AmbientLight(0xfff1de, 0.52));

const hemiLight = new THREE.HemisphereLight(0xd4e2f5, 0x6b5849, 1.12);
scene.add(hemiLight);

// Soft front-elevated fill light so camera-facing pixel sprites stay crisp & vivid
const frontKeyLight = new THREE.DirectionalLight(0xffeed6, 0.94);
frontKeyLight.position.set(2.2, 8.2, 9.8);
scene.add(frontKeyLight);

// Opposite soft fill to even out both sides of the circular hall & bedrooms
const sideFillLight = new THREE.DirectionalLight(0xd2dff4, 0.52);
sideFillLight.position.set(-7.0, 7.5, 4.5);
scene.add(sideFillLight);

// Primary warm overhead chandelier light casting crisp soft 3D shadows from pixel sprites
const mainSpot = new THREE.SpotLight(0xffd79b, 22, 30, Math.PI / 2.1, 0.72, 1.05);
mainSpot.position.set(0.2, 6.8, 0.6);
mainSpot.castShadow = true;
mainSpot.shadow.mapSize.set(2048, 2048);
mainSpot.shadow.camera.near = 1.2;
mainSpot.shadow.camera.far = 22;
mainSpot.shadow.bias = -0.0005;
mainSpot.shadow.radius = 2.6;
scene.add(mainSpot, mainSpot.target);

// Warm table hearth pool light
const tableWarmLight = new THREE.PointLight(0xffc77c, 6.2, 15, 1.3);
tableWarmLight.position.set(0, 2.55, 0);
scene.add(tableWarmLight);

// Cool twilight rim from upper-left back (subtle Octopath highlight separation)
const coolRimLight = new THREE.DirectionalLight(0x94b2e2, 0.5);
coolRimLight.position.set(-5, 8, -6);
scene.add(coolRimLight);

// Warm focus lamp highlighting the active far-side doorway in hall mode
const activeDoorLight = new THREE.PointLight(0xffd28c, 6.4, 11.5, 1.35);
activeDoorLight.position.set(0, 2.45, -HALL_RADIUS + 1.55);
scene.add(activeDoorLight);

// ---------------------------------------------------------------------------
// Shared Pixel-Art Materials
// ---------------------------------------------------------------------------
const stoneTex = createStoneFloorTextures(8, 8);
const woodTex = createWoodFloorTextures(4, 4);
const wallTex = createManorWallTextures(2, 1);
const tableTex = createRoundTableTexture();
const rugTex = createHallRugTexture();

const sharedMat = {
  stoneFloor: new THREE.MeshStandardMaterial({
    map: stoneTex.map, bumpMap: stoneTex.bumpMap, bumpScale: 0.045, roughness: 0.86, metalness: 0.06,
  }),
  woodFloor: new THREE.MeshStandardMaterial({
    map: woodTex.map, bumpMap: woodTex.bumpMap, bumpScale: 0.035, roughness: 0.82, metalness: 0.04,
  }),
  tableTop: new THREE.MeshStandardMaterial({
    map: tableTex, roughness: 0.64, metalness: 0.14,
  }),
  darkWood: new THREE.MeshStandardMaterial({ color: 0x2b1e16, roughness: 0.74, metalness: 0.1 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xc9a354, roughness: 0.36, metalness: 0.72 }),
  iron: new THREE.MeshStandardMaterial({ color: 0x2e3139, roughness: 0.52, metalness: 0.55 }),
  lanternGlow: new THREE.MeshBasicMaterial({ color: 0xffdf99 }),
  porcelain: new THREE.MeshStandardMaterial({ color: 0xdadcd8, roughness: 0.28, metalness: 0.05 }),
  water: new THREE.MeshStandardMaterial({ color: 0x5c8089, roughness: 0.15, metalness: 0.1 }),
  pillow: new THREE.MeshStandardMaterial({ color: 0xe2d9c6, roughness: 0.92 }),
  hatchPanel: new THREE.MeshStandardMaterial({ color: 0x5d534a, roughness: 0.88 }),
  hatchSeam: new THREE.MeshStandardMaterial({ color: 0x1e1a18, roughness: 0.92 }),
  rug: new THREE.MeshStandardMaterial({ map: rugTex, transparent: true, alphaTest: 0.2, roughness: 0.92 }),
};

// ---------------------------------------------------------------------------
// Scene Root Groups
// ---------------------------------------------------------------------------
const hallGroup = new THREE.Group();
const hallPivot = new THREE.Group(); // Rotates around Y while camera stays fixed!
hallGroup.add(hallPivot);
scene.add(hallGroup);

const roomGroup = new THREE.Group();
roomGroup.visible = false;
scene.add(roomGroup);

// Clickable objects registry per zone
const hallInteractives = [];
const roomInteractives = [];
const cutawayWallModules = []; // Circular wall/door bays that dynamically fade on near side
const characterSprites = [];   // 5 female HD-2D billboard sprites

// ---------------------------------------------------------------------------
// Pixel Texture Loader Helper
// ---------------------------------------------------------------------------
const textureLoader = new THREE.TextureLoader();

function loadPixelTexture(url) {
  return new Promise((resolve, reject) => {
    textureLoader.load(
      url,
      tex => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject,
    );
  });
}

// ---------------------------------------------------------------------------
// 1. Build Central Hall (Round Table + 6 Chairs + 6 Cutaway Door Wall Bays)
// ---------------------------------------------------------------------------
const hallFloor = new THREE.Mesh(new THREE.CircleGeometry(HALL_RADIUS + 0.15, 48), sharedMat.stoneFloor);
hallFloor.rotation.x = -Math.PI / 2;
hallFloor.receiveShadow = true;
hallPivot.add(hallFloor);

// Outer brass floor inlay ring
const floorRing = new THREE.Mesh(new THREE.RingGeometry(PLAYER_ORBIT_RADIUS - 0.55, PLAYER_ORBIT_RADIUS + 0.55, 48), new THREE.MeshStandardMaterial({
  color: 0x3b3538, roughness: 0.88, metalness: 0.08,
}));
floorRing.rotation.x = -Math.PI / 2;
floorRing.position.y = 0.004;
floorRing.receiveShadow = true;
hallPivot.add(floorRing);

// Circular rug beneath round table
const hallRug = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.8), sharedMat.rug);
hallRug.rotation.x = -Math.PI / 2;
hallRug.position.y = 0.008;
hallRug.receiveShadow = true;
hallPivot.add(hallRug);

// Round table (interactive: click to open roundtable chat!)
const tableGroup = new THREE.Group();
const tableTop = new THREE.Mesh(
  new THREE.CylinderGeometry(TABLE_RADIUS, TABLE_RADIUS, 0.14, 36),
  [sharedMat.darkWood, sharedMat.tableTop, sharedMat.darkWood],
);
tableTop.position.y = 0.76;
tableTop.castShadow = true;
tableTop.receiveShadow = true;
tableTop.userData = { kind: 'table', title: '六人圆桌（展开聊天）' };
hallInteractives.push(tableTop);
tableGroup.add(tableTop);

const tableBrassRim = new THREE.Mesh(new THREE.TorusGeometry(TABLE_RADIUS - 0.03, 0.025, 8, 48), sharedMat.brass);
tableBrassRim.rotation.x = Math.PI / 2;
tableBrassRim.position.y = 0.83;
tableGroup.add(tableBrassRim);

const tablePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.68, 0.7, 16), sharedMat.darkWood);
tablePedestal.position.y = 0.35;
tablePedestal.castShadow = true;
tablePedestal.receiveShadow = true;
tableGroup.add(tablePedestal);

// Center brass candelabrum / orb lantern on the table (hides when chat scroll unrolls)
const centerpieceGroup = new THREE.Group();
const centerpieceBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.12, 12), sharedMat.brass);
centerpieceBase.position.y = 0.88;
centerpieceGroup.add(centerpieceBase);
const centerpieceGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), sharedMat.lanternGlow);
centerpieceGlow.position.y = 1.04;
centerpieceGroup.add(centerpieceGlow);
tableGroup.add(centerpieceGroup);

hallPivot.add(tableGroup);

// Unrolling Antique Parchment Scroll for Roundtable Chat (world-aligned so text stays crisp & legible!)
const PAPER_WIDTH = 3.04;
const PAPER_DEPTH = 2.34;
const PAPER_Y = 0.87;
const tableScroll = new THREE.Group();
const parchmentTex = createParchmentScrollTexture();
const parchmentMat = new THREE.MeshBasicMaterial({ map: parchmentTex, toneMapped: false });
const parchmentMesh = new THREE.Mesh(new THREE.PlaneGeometry(PAPER_WIDTH, PAPER_DEPTH), parchmentMat);
parchmentMesh.rotation.x = -Math.PI / 2;
parchmentMesh.position.y = PAPER_Y;
tableScroll.add(parchmentMesh);

const scrollRollers = [-1, 1].map(() => {
  const axle = new THREE.Group();
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, PAPER_DEPTH + 0.14, 18), sharedMat.darkWood);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, PAPER_DEPTH, 18), parchmentMat);
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.06, 14), sharedMat.brass);
  const capBot = capTop.clone();
  core.rotation.x = roll.rotation.x = capTop.rotation.x = capBot.rotation.x = Math.PI / 2;
  capTop.position.z = -(PAPER_DEPTH / 2 + 0.06);
  capBot.position.z = PAPER_DEPTH / 2 + 0.06;
  axle.add(core, roll, capTop, capBot);
  axle.position.y = PAPER_Y + 0.062;
  tableScroll.add(axle);
  return axle;
});
tableScroll.visible = false;
scene.add(tableScroll);

function easeScroll(t) { return t * t * (3 - 2 * t); }

function updateTableScroll(delta) {
  const atTable = tableFocus && tableFocusMix >= 0.92;
  if (reduceMotion.matches) {
    paperProgress = atTable ? 1 : 0;
  } else {
    paperProgress = THREE.MathUtils.clamp(paperProgress + (atTable ? delta / 0.42 : -delta / 0.26), 0, 1);
  }
  const showScrollScene = tableFocusMix > 0.35 || paperProgress > 0;
  hallGroup.visible = state.zone === 'hall' || showScrollScene;
  roomGroup.visible = state.zone === 'room' && !showScrollScene;
  if (typeof playerSprite !== 'undefined' && playerSprite?.holder) {
    playerSprite.holder.visible = !showScrollScene;
  }
  tableScroll.visible = paperProgress > 0;
  centerpieceGroup.visible = !tableFocus && tableFocusMix < 0.05 && paperProgress <= 0;
  godRayGroup.visible = state.zone === 'hall' && !tableFocus && tableFocusMix < 0.08 && paperProgress <= 0;
  dustMotes.visible = !tableFocus && tableFocusMix < 0.08 && paperProgress <= 0;
  if (!tableScroll.visible) return;
  const reveal = easeScroll(paperProgress);
  const right = PAPER_WIDTH / 2;
  parchmentMesh.scale.x = Math.max(0.001, reveal);
  parchmentMesh.position.x = right * (1 - reveal);
  scrollRollers[0].position.x = right - PAPER_WIDTH * reveal;
  scrollRollers[1].position.x = right;
  scrollRollers[0].rotation.z = -reveal * Math.PI * 2;
}

// 6 Color-Coded Chairs around Round Table (matching 6 room slots!)
for (let i = 0; i < 6; i++) {
  const theta = i * SLOT_STEP;
  const chair = new THREE.Group();
  const r = 2.52;
  chair.position.set(Math.sin(theta) * r, 0, -Math.cos(theta) * r);
  chair.rotation.y = -theta; // faces inward toward center (0,0)

  const cushionMat = new THREE.MeshStandardMaterial({ color: ROOM_COLORS[i], roughness: 0.8, metalness: 0.04 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.54), cushionMat);
  seat.position.y = 0.44;
  seat.castShadow = true;
  seat.receiveShadow = true;
  chair.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.44, 0.08), cushionMat);
  back.position.set(0, 0.72, -0.23);
  back.castShadow = true;
  chair.add(back);

  const backTrim = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.09), sharedMat.brass);
  backTrim.position.set(0, 0.95, -0.23);
  chair.add(backTrim);

  for (const lx of [-0.23, 0.23]) {
    for (const lz of [-0.22, 0.22]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.055), sharedMat.darkWood);
      leg.position.set(lx, 0.22, lz);
      leg.castShadow = true;
      chair.add(leg);
    }
  }
  hallPivot.add(chair);
}

// 12-sided perimeter walls (6 Door Bays + 6 Solid Pillar Bays) with per-bay cutaway opacity!
// Near hemisphere walls/doors smoothly fade invisible; far hemisphere walls/doors stay crisp & visible!
function makeCutawayWallMaterial() {
  return new THREE.MeshStandardMaterial({
    map: wallTex.map,
    bumpMap: wallTex.bumpMap,
    bumpScale: 0.032,
    roughness: 0.88,
    metalness: 0.05,
    transparent: true,
    opacity: 1,
  });
}

const BAY_COUNT = 12;
const BAY_SPAN = (Math.PI * 2) / BAY_COUNT;
const BAY_WIDTH = 2 * HALL_RADIUS * Math.tan(BAY_SPAN / 2) + 0.14;

for (let b = 0; b < BAY_COUNT; b++) {
  const theta = b * BAY_SPAN;
  const isDoorBay = b % 2 === 0;
  const roomIndex = b / 2;

  const bayGroup = new THREE.Group();
  bayGroup.position.set(Math.sin(theta) * HALL_RADIUS, 0, -Math.cos(theta) * HALL_RADIUS);
  bayGroup.rotation.y = -theta; // Local +Z points INWARD toward center!

  const fadeMaterials = [];
  const wallMat = makeCutawayWallMaterial();
  fadeMaterials.push(wallMat);

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x382a22, roughness: 0.78, metalness: 0.12, transparent: true, opacity: 1,
  });
  fadeMaterials.push(pillarMat);

  // Corner pilaster column on left edge of bay
  const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.28, WALL_HEIGHT + 0.06, 0.34), pillarMat);
  pilaster.position.set(-BAY_WIDTH / 2, WALL_HEIGHT / 2, 0.06);
  pilaster.castShadow = true;
  pilaster.receiveShadow = true;
  bayGroup.add(pilaster);

  let doorHitMesh = null;

  if (isDoorBay) {
    const doorW = 1.24;
    const doorH = 2.18;
    const sideW = (BAY_WIDTH - doorW) / 2;

    // Left wall flanking door
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(sideW, WALL_HEIGHT, 0.24), wallMat);
    leftWall.position.set(-(doorW / 2 + sideW / 2), WALL_HEIGHT / 2, 0);
    leftWall.receiveShadow = true;
    bayGroup.add(leftWall);

    // Right wall flanking door
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(sideW, WALL_HEIGHT, 0.24), wallMat);
    rightWall.position.set(doorW / 2 + sideW / 2, WALL_HEIGHT / 2, 0);
    rightWall.receiveShadow = true;
    bayGroup.add(rightWall);

    // Top lintel above door
    const topWall = new THREE.Mesh(new THREE.BoxGeometry(doorW, WALL_HEIGHT - doorH, 0.24), wallMat);
    topWall.position.set(0, doorH + (WALL_HEIGHT - doorH) / 2, 0);
    bayGroup.add(topWall);

    // Door frame
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x261c17, roughness: 0.65, metalness: 0.24, transparent: true, opacity: 1,
    });
    fadeMaterials.push(frameMat);
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.12, doorH + 0.08, 0.3), frameMat);
    frameL.position.set(-doorW / 2, (doorH + 0.08) / 2, 0.04);
    const frameR = frameL.clone();
    frameR.position.x = doorW / 2;
    const frameT = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.22, 0.14, 0.32), frameMat);
    frameT.position.set(0, doorH + 0.04, 0.05);
    bayGroup.add(frameL, frameR, frameT);

    // Studded pixel-art oak door panel
    const doorTex = createDoorTexture(ROOM_COLORS[roomIndex]);
    const doorMat = new THREE.MeshStandardMaterial({
      map: doorTex, roughness: 0.72, metalness: 0.14, transparent: true, opacity: 1,
    });
    fadeMaterials.push(doorMat);
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.08, doorH - 0.04, 0.1), doorMat);
    doorPanel.position.set(0, doorH / 2, 0.02);
    doorPanel.userData = { kind: 'door', roomIndex, title: ROOM_LABELS[roomIndex] };
    hallInteractives.push(doorPanel);
    doorHitMesh = doorPanel;
    bayGroup.add(doorPanel);

    // Crisp pixel plaque above door
    const plaqueMat = new THREE.MeshBasicMaterial({
      map: createPixelPlaqueTexture(ROOM_NAMES[roomIndex], ROOM_COLORS[roomIndex]),
      transparent: true,
      opacity: 1,
    });
    fadeMaterials.push(plaqueMat);
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.3), plaqueMat);
    plaque.position.set(0, doorH + 0.34, 0.16);
    bayGroup.add(plaque);

    // Warm Octopath glowing wall lantern sconces beside door
    const sconceMat = new THREE.MeshBasicMaterial({ color: 0xffd788, transparent: true, opacity: 1 });
    fadeMaterials.push(sconceMat);
    for (const sx of [-0.94, 0.94]) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.16), frameMat);
      bracket.position.set(sx, 1.88, 0.16);
      const flame = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.11), sconceMat);
      flame.position.set(sx, 2.02, 0.21);
      bayGroup.add(bracket, flame);
    }

    // Floor threshold crest rug in front of each door (stays on floor even when wall fades!)
    const matColor = new THREE.Color(ROOM_COLORS[roomIndex]);
    const doorMatFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(1.36, 0.76),
      new THREE.MeshStandardMaterial({ color: matColor, roughness: 0.92 }),
    );
    doorMatFloor.rotation.x = -Math.PI / 2;
    doorMatFloor.position.set(0, 0.012, 0.62);
    doorMatFloor.receiveShadow = true;
    bayGroup.add(doorMatFloor);
  } else {
    // Solid masonry wall segment between doors
    const solidWall = new THREE.Mesh(new THREE.BoxGeometry(BAY_WIDTH, WALL_HEIGHT, 0.24), wallMat);
    solidWall.position.set(0, WALL_HEIGHT / 2, 0);
    solidWall.receiveShadow = true;
    bayGroup.add(solidWall);
  }

  hallPivot.add(bayGroup);
  cutawayWallModules.push({
    bayGroup,
    theta,
    fadeMaterials,
    doorHitMesh,
    isDoorBay,
    roomIndex: isDoorBay ? roomIndex : -1,
    currentOpacity: 1,
  });
}

// Subtle Octopath Volumetric Light Shafts
const godRayGroup = new THREE.Group();
const rayMat = new THREE.MeshBasicMaterial({
  color: 0xffdda0,
  transparent: true,
  opacity: 0.026,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
});
for (const [rx, rz, rTop, rBot, tilt] of [
  [0, 0, 1.15, 2.95, 0.08],
  [-0.9, -0.5, 0.65, 1.85, 0.14],
  [0.85, -0.4, 0.55, 1.65, -0.11],
]) {
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 6.2, 24, 1, true), rayMat);
  cone.position.set(rx, 3.1, rz);
  cone.rotation.z = tilt;
  godRayGroup.add(cone);
}
scene.add(godRayGroup);

// Delicate, understated Octopath Dust Motes
const MOTE_COUNT = 34;
const motePositions = new Float32Array(MOTE_COUNT * 3);
const motePhases = new Float32Array(MOTE_COUNT);
for (let i = 0; i < MOTE_COUNT; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = Math.random() * 5.6;
  motePositions[i * 3] = Math.cos(a) * r;
  motePositions[i * 3 + 1] = 0.4 + Math.random() * 4.2;
  motePositions[i * 3 + 2] = Math.sin(a) * r;
  motePhases[i] = Math.random() * Math.PI * 2;
}
const moteGeo = new THREE.BufferGeometry();
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
const moteMat = new THREE.PointsMaterial({
  color: 0xffe4a6,
  size: 0.048,
  transparent: true,
  opacity: 0.30,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const dustMotes = new THREE.Points(moteGeo, moteMat);
scene.add(dustMotes);

// ---------------------------------------------------------------------------
// 2. Build Unified Cutaway Bedroom Diorama (All 6 Rooms Share Same Layout!)
// Near wall (+Z, entrance door side) is COMPLETELY cutaway so player looks cleanly inward!
// ---------------------------------------------------------------------------
const roomFloor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), sharedMat.woodFloor);
roomFloor.rotation.x = -Math.PI / 2;
roomFloor.receiveShadow = true;
roomGroup.add(roomFloor);

// Subtle dark outer void plinth edge so the cutaway room reads as a crisp Octopath diorama
const roomPlinth = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.36, 0.24, ROOM_D + 0.36), sharedMat.darkWood);
roomPlinth.position.y = -0.13;
roomGroup.add(roomPlinth);

const roomWallMat = new THREE.MeshStandardMaterial({
  map: wallTex.map, bumpMap: wallTex.bumpMap, bumpScale: 0.032, roughness: 0.88, metalness: 0.05,
});

// Far back wall (-Z)
const rBackWall = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.28, WALL_HEIGHT, 0.22), roomWallMat);
rBackWall.position.set(0, WALL_HEIGHT / 2, -ROOM_D / 2 - 0.06);
rBackWall.receiveShadow = true;
roomGroup.add(rBackWall);

// Left side wall (-X) & Right side wall (+X)
const rLeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, WALL_HEIGHT, ROOM_D + 0.16), roomWallMat);
rLeftWall.position.set(-ROOM_W / 2 - 0.06, WALL_HEIGHT / 2, 0);
rLeftWall.receiveShadow = true;
roomGroup.add(rLeftWall);

const rRightWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, WALL_HEIGHT, ROOM_D + 0.16), roomWallMat);
rRightWall.position.set(ROOM_W / 2 + 0.06, WALL_HEIGHT / 2, 0);
rRightWall.receiveShadow = true;
roomGroup.add(rRightWall);

// Warm room sconces on far back wall
for (const sx of [-1.45, 1.45]) {
  const sFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.12), sharedMat.iron);
  sFrame.position.set(sx, 1.9, -ROOM_D / 2 + 0.09);
  const sGlow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.1), sharedMat.lanternGlow);
  sGlow.position.set(sx, 2.04, -ROOM_D / 2 + 0.13);
  roomGroup.add(sFrame, sGlow);
}

// Flush Food Supply Hatch on back wall (matching 3D!)
const hatchGroup = new THREE.Group();
hatchGroup.position.set(0.35, 1.24, -ROOM_D / 2 + 0.06);
const hatchPlate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 0.04), sharedMat.hatchPanel);
hatchPlate.userData = {
  kind: 'hatch',
  title: '食物补给口 · 领取今日饮食',
  body: '每日点击补给口领取当日基础饮水与食物，将附带至你的下一次行动。',
};
roomInteractives.push(hatchPlate);
hatchGroup.add(hatchPlate);
for (const [sx, sy, sw, sh] of [
  [0, 0.32, 0.8, 0.03], [0, -0.32, 0.8, 0.03], [-0.39, 0, 0.03, 0.66], [0.39, 0, 0.03, 0.66],
]) {
  const seam = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, 0.05), sharedMat.hatchSeam);
  seam.position.set(sx, sy, 0.01);
  hatchGroup.add(seam);
}
roomGroup.add(hatchGroup);

// Pixel Bed (right-back corner, accented dynamically with current room owner's duvet color!)
const bedGroup = new THREE.Group();
bedGroup.position.set(1.92, 0, -1.72);
const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.34, 1.1), sharedMat.darkWood);
bedFrame.position.y = 0.17;
bedFrame.castShadow = true;
bedFrame.receiveShadow = true;
const bedHeadboard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.86, 1.14), sharedMat.darkWood);
bedHeadboard.position.set(0.95, 0.43, 0);
bedHeadboard.castShadow = true;
const bedDuvetMat = new THREE.MeshStandardMaterial({ map: createBeddingTexture(ROOM_COLORS[3]), roughness: 0.9 });
const bedMattress = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.2, 1.02), bedDuvetMat);
bedMattress.position.y = 0.43;
bedMattress.castShadow = true;
bedMattress.receiveShadow = true;
bedMattress.userData = { kind: 'bed', title: '单人床 · 点击过夜' };
roomInteractives.push(bedMattress);
const bedPillow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.68), sharedMat.pillow);
bedPillow.position.set(0.62, 0.56, 0);
bedPillow.castShadow = true;
bedGroup.add(bedFrame, bedHeadboard, bedMattress, bedPillow);
roomGroup.add(bedGroup);

// Wall-mounted ceramic toilet (left-back corner, decorative only — no separate panel)
const toiletGroup = new THREE.Group();
toiletGroup.position.set(-2.15, 0, -ROOM_D / 2 + 0.52);
const toiletBase = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.15, 0.4, 12), sharedMat.porcelain);
toiletBase.position.set(0, 0.2, 0.06);
toiletBase.castShadow = true;
const toiletTank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.2), sharedMat.porcelain);
toiletTank.position.set(0, 0.58, -0.22);
toiletTank.castShadow = true;
const toiletWater = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), sharedMat.water);
toiletWater.rotation.x = -Math.PI / 2;
toiletWater.position.set(0, 0.405, 0.06);
toiletGroup.add(toiletBase, toiletTank, toiletWater);
roomGroup.add(toiletGroup);

// Cutaway Front Doorway Threshold Marker (+Z front edge, no blocking wall!)
const roomExitMat = new THREE.Mesh(
  new THREE.PlaneGeometry(1.56, 0.72),
  new THREE.MeshStandardMaterial({ color: 0x6c6b88, roughness: 0.88 }),
);
roomExitMat.rotation.x = -Math.PI / 2;
roomExitMat.position.set(0, 0.012, ROOM_D / 2 - 0.42);
roomExitMat.receiveShadow = true;
roomExitMat.userData = { kind: 'exit-room', title: '返回中央大厅' };
roomInteractives.push(roomExitMat);
roomGroup.add(roomExitMat);

const exitGlowBar = new THREE.Mesh(
  new THREE.PlaneGeometry(1.42, 0.1),
  new THREE.MeshBasicMaterial({ color: 0xf0cf80, transparent: true, opacity: 0.78 }),
);
exitGlowBar.rotation.x = -Math.PI / 2;
exitGlowBar.position.set(0, 0.016, ROOM_D / 2 - 0.06);
roomGroup.add(exitGlowBar);

// ---------------------------------------------------------------------------
// 3. Build 5 Female Pixel Billboards + Pure-Gray Translucent Player Sprite
// ---------------------------------------------------------------------------
const SPRITE_VER = '?v=pixel-hd2d-14';

function makePixelBillboard(spriteHeightMeters, isTranslucentGray = false) {
  const aspect = 144 / 192; // Crisp 144x192 pixel grid
  const geo = new THREE.PlaneGeometry(spriteHeightMeters * aspect, spriteHeightMeters);
  const mat = new THREE.MeshStandardMaterial({
    transparent: true,
    opacity: isTranslucentGray ? 0.76 : 1.0,
    alphaTest: isTranslucentGray ? 0.04 : 0.35,
    roughness: 0.80,
    metalness: 0.0,
    emissive: isTranslucentGray ? new THREE.Color(0xc2c6ce) : new THREE.Color(0xfff4e4),
    emissiveIntensity: isTranslucentGray ? 0.46 : 0.22,
    side: THREE.DoubleSide,
    depthWrite: !isTranslucentGray,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = !isTranslucentGray;
  mesh.receiveShadow = false;
  mesh.position.y = spriteHeightMeters / 2;

  // Soft Octopath foot contact shadow disc beneath every sprite
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.38, 16),
    new THREE.MeshBasicMaterial({
      color: 0x05060a,
      transparent: true,
      opacity: isTranslucentGray ? 0.28 : 0.46,
      depthWrite: false,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.018;

  const holder = new THREE.Group();
  holder.add(mesh, shadowDisc);
  return { holder, mesh, mat, shadowDisc, height: spriteHeightMeters };
}

// Create pure-gray translucent player avatar (visible in BOTH hall & room!)
const playerSprite = makePixelBillboard(1.68, true);
const playerTextures = { idle: null, stepL: null, stepR: null };

// Subtle translucent silver floor ring under the player so current position pops clearly
const playerRing = new THREE.Mesh(
  new THREE.RingGeometry(0.36, 0.45, 24),
  new THREE.MeshBasicMaterial({
    color: 0xd8dce4,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    depthWrite: false,
  }),
);
playerRing.rotation.x = -Math.PI / 2;
playerRing.position.y = 0.022;
playerSprite.holder.add(playerRing);
playerSprite.holder.position.set(0, 0, -PLAYER_ORBIT_RADIUS);
scene.add(playerSprite.holder);

Promise.all([
  loadPixelTexture('./assets/runtime/sprites/player-pixel.png' + SPRITE_VER),
  loadPixelTexture('./assets/runtime/sprites/player-pixel-step-l.png' + SPRITE_VER),
  loadPixelTexture('./assets/runtime/sprites/player-pixel-step-r.png' + SPRITE_VER),
]).then(([idle, stepL, stepR]) => {
  playerTextures.idle = idle;
  playerTextures.stepL = stepL;
  playerTextures.stepR = stepR;
  playerSprite.mat.map = idle;
  playerSprite.mat.emissiveMap = idle;
  playerSprite.mat.needsUpdate = true;
}).catch(err => console.warn('[KingGame Pixel] 玩家像素立绘加载失败', err));

// Create the 5 female character HD-2D pixel sprites
CHARACTER_SPECS.forEach((spec, idx) => {
  const hMeters = (spec.height / 170) * 1.66;
  const spriteObj = makePixelBillboard(hMeters, false);
  spriteObj.mesh.userData = { kind: 'character', characterIndex: idx, title: spec.name, spec };

  // Subtle colored base glow halo on hover
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.5, 24),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(spec.color),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.024;
  spriteObj.holder.add(halo);

  const entry = {
    spec,
    idx,
    ...spriteObj,
    halo,
    textures: [null, null],
    inHall: true,
    roomIndex: -1,
  };
  characterSprites.push(entry);
  hallPivot.add(entry.holder);
  hallInteractives.push(entry.mesh);
  roomInteractives.push(entry.mesh);

  Promise.all([
    loadPixelTexture(spec.sprite + SPRITE_VER),
    loadPixelTexture(spec.idleSprite + SPRITE_VER).catch(() => null),
  ]).then(([tex0, tex1]) => {
    entry.textures[0] = tex0;
    entry.textures[1] = tex1 || tex0;
    entry.mat.map = tex0;
    entry.mat.emissiveMap = tex0;
    entry.mat.needsUpdate = true;
    // Pixel-accurate shadow silhouette matching alphaTest
    entry.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: tex0,
      alphaTest: 0.35,
    });
  }).catch(err => console.warn('[KingGame Pixel] 角色像素立绘加载失败', spec.name, err));
});

// Create static eerie Han Xuan Scarecrow pixel sprite (no living breathing animation)
const scarecrowSpriteObj = makePixelBillboard((SCARECROW_SPEC.height / 170) * 1.66, false);
scarecrowSpriteObj.mat.emissiveIntensity = 0.14;
scarecrowSpriteObj.mesh.userData = {
  kind: 'character',
  title: SCARECROW_SPEC.name,
  displayTitle: SCARECROW_SPEC.displayName,
  spec: SCARECROW_SPEC,
  isScarecrow: true,
};
const scarecrowHalo = new THREE.Mesh(
  new THREE.RingGeometry(0.4, 0.5, 24),
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(SCARECROW_SPEC.color),
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  }),
);
scarecrowHalo.rotation.x = -Math.PI / 2;
scarecrowHalo.position.y = 0.024;
scarecrowSpriteObj.holder.add(scarecrowHalo);
scarecrowSpriteObj.holder.position.set(
  Math.sin(SCARECROW_SPEC.hallAngle) * SCARECROW_SPEC.hallRadius,
  0,
  -Math.cos(SCARECROW_SPEC.hallAngle) * SCARECROW_SPEC.hallRadius,
);
scarecrowSpriteObj.holder.visible = false;
hallPivot.add(scarecrowSpriteObj.holder);
hallInteractives.push(scarecrowSpriteObj.mesh);

const scarecrowEntry = {
  spec: SCARECROW_SPEC,
  ...scarecrowSpriteObj,
  halo: scarecrowHalo,
  loaded: false,
};
function syncScarecrowVisibility() {
  scarecrowEntry.holder.visible = state.scarecrowUnlocked && scarecrowEntry.loaded;
}
loadPixelTexture(SCARECROW_SPEC.sprite + SPRITE_VER).then(tex => {
  scarecrowEntry.mat.map = tex;
  scarecrowEntry.mat.emissiveMap = tex;
  scarecrowEntry.mat.needsUpdate = true;
  scarecrowEntry.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: tex,
    alphaTest: 0.35,
  });
  scarecrowEntry.loaded = true;
  syncScarecrowVisibility();
}).catch(err => console.warn('[KingGame Pixel] 韩璇稻草人像素立绘加载失败', err));

// ---------------------------------------------------------------------------
// 4. Spatial Placement Parity with 3D Frontend (Hall Seats + 5-Slot Bedrooms)
// ---------------------------------------------------------------------------
function roomForLocation(location, fallback = 3) {
  if (!location) return fallback;
  if (/玩家|你的/.test(location)) return 3;
  const i = ROOM_NAMES.findIndex(name => location.includes(name));
  return i < 0 ? fallback : i;
}

function updateCharacterPlacements() {
  characterSprites.forEach((entry, idx) => {
    const loc = state.characterLocations[idx] || '中央大厅';
    const isHall = !loc || loc.includes('大厅');
    if (isHall) {
      entry.inHall = true;
      entry.roomIndex = -1;
      if (entry.holder.parent !== hallPivot) hallPivot.add(entry.holder);
      const a = entry.spec.hallAngle;
      const r = entry.spec.hallRadius;
      entry.holder.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
      entry.holder.visible = state.zone === 'hall';
    } else {
      const rIdx = roomForLocation(loc, ROOM_NAMES.indexOf(entry.spec.name));
      entry.inHall = false;
      entry.roomIndex = rIdx;
      if (entry.holder.parent !== roomGroup) roomGroup.add(entry.holder);
      // 5-person bedroom lineup matching 3D parity!
      entry.holder.position.set(ROOM_LINEUP_X[idx], 0, ROOM_LINEUP_Z);
      entry.holder.visible = state.zone === 'room' && state.activeRoom === rIdx;
    }
  });
  updateRoomProximityUI();
}

// ---------------------------------------------------------------------------
// 5. Cutaway Wall & Door Visibility + Active Room Detection
// ---------------------------------------------------------------------------
function normalizeAngle(rad) {
  const twoPi = Math.PI * 2;
  return ((rad % twoPi) + twoPi) % twoPi;
}

function nearestRoomIndexForAngle(angle) {
  // When hallPivot.rotation.y === -theta_i, door i sits straight ahead at (0, -HALL_RADIUS)!
  // We store worldAngle as the logical room angle: hallPivot.rotation.y = -worldAngle
  const norm = normalizeAngle(angle);
  return Math.round(norm / SLOT_STEP) % 6;
}

const tmpWallWorldPos = new THREE.Vector3();
function updateCutawayWalls() {
  // Always read Three.js's actual world-space Z so near/far cutaway stays 100% synced!
  // -Z is FAR (visible!), +Z is NEAR camera (cutaway/invisible!).
  hallPivot.updateMatrixWorld(true);
  for (const mod of cutawayWallModules) {
    mod.bayGroup.getWorldPosition(tmpWallWorldPos);
    const worldZ = tmpWallWorldPos.z;

    // Far hemisphere (worldZ <= -0.6): fully opaque (1.0)
    // Near hemisphere (worldZ >= +1.85): completely invisible (0.0) so camera view is unobstructed!
    let targetOpacity = 1.0;
    if (worldZ > -0.6) {
      targetOpacity = 1.0 - THREE.MathUtils.smoothstep(worldZ, -0.6, 1.85);
    }
    mod.currentOpacity = targetOpacity;
    const visible = targetOpacity > 0.03;
    mod.bayGroup.visible = visible;
    for (const mat of mod.fadeMaterials) {
      mat.opacity = targetOpacity;
      mat.depthWrite = targetOpacity > 0.65;
    }
    if (mod.doorHitMesh) {
      mod.doorHitMesh.userData.clickable = targetOpacity > 0.45;
    }
  }
}

// ---------------------------------------------------------------------------
// 6. Octopath UI: Room Proximity Banner, 6-Position Compass Pips & MiniMap
// ---------------------------------------------------------------------------
function buildRoomPips() {
  roomPipsEl.replaceChildren();
  ROOM_NAMES.forEach((name, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'octo-pip';
    btn.dataset.roomIndex = String(idx);
    btn.style.setProperty('--pip-color', '#' + new THREE.Color(ROOM_COLORS[idx]).getHexString());
    btn.innerHTML = `<i class="octo-pip-dot" aria-hidden="true"></i><span>${name === '你的房间' ? '你的房' : name}</span>`;
    btn.addEventListener('click', () => {
      if (sceneInputBlocked()) return;
      if (state.zone === 'room') return;
      rotateToRoomSlot(idx);
    });
    roomPipsEl.append(btn);
  });
}

function occupantsInRoom(roomIdx) {
  return characterSprites.filter(c => !c.inHall && c.roomIndex === roomIdx).map(c => c.spec.name);
}

function isRoomUnlocked(roomIdx) {
  if (!EMBEDDED) return true;
  const name = ROOM_NAMES[roomIdx];
  if (!name || name === '你的房间') return true;
  const access = hostSnapshot?.系统?._可进房间;
  if (!access || typeof access !== 'object') return true;
  return access[name] === true;
}

let lastProximityKey = '';
function updateRoomProximityUI() {
  const idx = state.zone === 'hall' ? nearestRoomIndexForAngle(state.worldAngle) : state.activeRoom;
  if (state.zone === 'hall') state.activeRoom = idx;

  const occ = occupantsInRoom(idx);
  const locked = state.zone === 'hall' && !isRoomUnlocked(idx);
  const key = `${state.zone}:${idx}:${locked ? 1 : 0}:${occ.join(',')}`;
  if (key === lastProximityKey) return;
  lastProximityKey = key;

  const accent = '#' + new THREE.Color(ROOM_COLORS[idx]).getHexString();
  roomCrest.style.setProperty('--crest-color', accent);

  if (state.zone === 'hall') {
    zoneLabel.textContent = '中央大厅';
    locationTag.textContent = `圆桌回廊 · 靠近 ${ROOM_LABELS[idx]}`;
    roomPromptKicker.textContent = locked ? '房门反锁' : '靠近房门';
    roomPromptName.textContent = ROOM_LABELS[idx];
    roomActionText.textContent = locked ? '🔒 无法进入' : '进入房间';
    orbitBar.hidden = false;
  } else {
    zoneLabel.textContent = ROOM_LABELS[idx];
    locationTag.textContent = '个人房间';
    roomPromptKicker.textContent = '室内出口';
    roomPromptName.textContent = '中央大厅 · 圆桌';
    roomActionText.textContent = '返回大厅';
    orbitBar.hidden = true;
  }

  if (occ.length > 0) {
    roomOccupants.textContent = `房内：${occ.join('、')}`;
    roomOccupants.hidden = false;
  } else {
    roomOccupants.hidden = true;
  }

  roomPipsEl.querySelectorAll('.octo-pip').forEach((pip, i) => {
    pip.classList.toggle('is-active', i === idx);
  });
}

function drawMiniMap() {
  if (!state.mapVisible) return;
  const w = miniMap.width;
  const h = miniMap.height;
  const cx = w / 2;
  const cy = h / 2;
  mapCtx.clearRect(0, 0, w, h);

  // Dark slate backdrop
  mapCtx.fillStyle = '#0d1018';
  mapCtx.fillRect(0, 0, w, h);

  if (state.zone === 'hall') {
    const scale = (w * 0.42) / HALL_RADIUS;
    // Circular hall floor
    mapCtx.beginPath();
    mapCtx.arc(cx, cy, HALL_RADIUS * scale, 0, Math.PI * 2);
    mapCtx.fillStyle = '#1d202b';
    mapCtx.fill();
    mapCtx.lineWidth = 2;
    mapCtx.strokeStyle = 'rgba(217,182,107,0.55)';
    mapCtx.stroke();

    // Round table center
    mapCtx.beginPath();
    mapCtx.arc(cx, cy, TABLE_RADIUS * scale, 0, Math.PI * 2);
    mapCtx.fillStyle = '#4f3524';
    mapCtx.fill();
    mapCtx.strokeStyle = '#d9b66b';
    mapCtx.lineWidth = 1.5;
    mapCtx.stroke();

    // 6 Doors rotated with current hall angle so UP on minimap matches FAR wall on screen!
    for (let i = 0; i < 6; i++) {
      const a = i * SLOT_STEP - state.worldAngle;
      const dx = cx + Math.sin(a) * (HALL_RADIUS * scale);
      const dy = cy - Math.cos(a) * (HALL_RADIUS * scale);
      const active = i === state.activeRoom;
      mapCtx.fillStyle = '#' + new THREE.Color(ROOM_COLORS[i]).getHexString();
      mapCtx.fillRect(dx - (active ? 6 : 4), dy - (active ? 6 : 4), active ? 12 : 8, active ? 12 : 8);
      if (active) {
        mapCtx.strokeStyle = '#fff2cb';
        mapCtx.lineWidth = 1.5;
        mapCtx.strokeRect(dx - 7, dy - 7, 14, 14);
      }
    }

    // Characters in hall
    characterSprites.forEach(c => {
      if (!c.inHall) return;
      const a = c.spec.hallAngle - state.worldAngle;
      const px = cx + Math.sin(a) * (c.spec.hallRadius * scale);
      const py = cy - Math.cos(a) * (c.spec.hallRadius * scale);
      mapCtx.beginPath();
      mapCtx.arc(px, py, 4.5, 0, Math.PI * 2);
      mapCtx.fillStyle = c.spec.color;
      mapCtx.fill();
      mapCtx.strokeStyle = '#11131a';
      mapCtx.lineWidth = 1.5;
      mapCtx.stroke();
    });

    // Han Xuan Scarecrow diamond marker when unlocked
    if (scarecrowEntry.holder.visible) {
      const a = SCARECROW_SPEC.hallAngle - state.worldAngle;
      const sx = cx + Math.sin(a) * (SCARECROW_SPEC.hallRadius * scale);
      const sy = cy - Math.cos(a) * (SCARECROW_SPEC.hallRadius * scale);
      mapCtx.save();
      mapCtx.translate(sx, sy);
      mapCtx.rotate(Math.PI / 4);
      mapCtx.fillStyle = SCARECROW_SPEC.color;
      mapCtx.fillRect(-4, -4, 8, 8);
      mapCtx.strokeStyle = '#11131a';
      mapCtx.lineWidth = 1.5;
      mapCtx.strokeRect(-4, -4, 8, 8);
      mapCtx.restore();
    }

    // Pure-gray player marker at top-center orbit ring (facing far door!)
    const py = cy - PLAYER_ORBIT_RADIUS * scale;
    mapCtx.beginPath();
    mapCtx.arc(cx, py, 5.5, 0, Math.PI * 2);
    mapCtx.fillStyle = 'rgba(210, 214, 222, 0.88)';
    mapCtx.fill();
    mapCtx.strokeStyle = '#ffffff';
    mapCtx.lineWidth = 1.5;
    mapCtx.stroke();
  } else {
    // Bedroom top-down minimap
    const rw = w * 0.68;
    const rh = h * 0.6;
    const rx = (w - rw) / 2;
    const ry = (h - rh) / 2;
    mapCtx.fillStyle = '#2a221d';
    mapCtx.fillRect(rx, ry, rw, rh);
    mapCtx.strokeStyle = '#d9b66b';
    mapCtx.lineWidth = 2;
    mapCtx.strokeRect(rx, ry, rw, rh);

    // Bed (right-back) & Toilet (left-back)
    mapCtx.fillStyle = '#' + new THREE.Color(ROOM_COLORS[state.activeRoom]).getHexString();
    mapCtx.fillRect(rx + rw - 46, ry + 10, 38, 22);
    mapCtx.fillStyle = '#cfd4d2';
    mapCtx.fillRect(rx + 12, ry + 10, 14, 14);

    // Cutaway exit marker at bottom center
    mapCtx.fillStyle = '#f0cf80';
    mapCtx.fillRect(cx - 18, ry + rh - 4, 36, 5);

    const sx = rw / ROOM_W;
    const sz = rh / ROOM_D;
    characterSprites.forEach(c => {
      if (c.inHall || c.roomIndex !== state.activeRoom) return;
      const px = cx + c.holder.position.x * sx;
      const py = cy + c.holder.position.z * sz;
      mapCtx.beginPath();
      mapCtx.arc(px, py, 4.5, 0, Math.PI * 2);
      mapCtx.fillStyle = c.spec.color;
      mapCtx.fill();
    });

    // Player marker in room
    const px = cx + state.roomPlayerPos.x * sx;
    const py = cy + state.roomPlayerPos.z * sz;
    mapCtx.beginPath();
    mapCtx.arc(px, py, 5.5, 0, Math.PI * 2);
    mapCtx.fillStyle = 'rgba(210, 214, 222, 0.88)';
    mapCtx.fill();
    mapCtx.strokeStyle = '#ffffff';
    mapCtx.lineWidth = 1.5;
    mapCtx.stroke();
  }
}

// ---------------------------------------------------------------------------
// 7. Zone Transitions & Orbit Movement (Tap = 60 deg Snap, Hold = Continuous!)
// ---------------------------------------------------------------------------
function shortestAngleDelta(from, to) {
  let d = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function rotateToRoomSlot(roomIdx) {
  const targetSlotAngle = ((roomIdx % 6) + 6) % 6 * SLOT_STEP;
  const delta = shortestAngleDelta(state.worldAngle, targetSlotAngle);
  state.targetAngle = state.worldAngle + delta;
  state.playerFacing = delta >= 0 ? 1 : -1;
}

function stepSlot(dir) {
  // dir = +1 (right/next room), -1 (left/prev room)
  const currentSlot = nearestRoomIndexForAngle(state.targetAngle);
  const nextSlot = (currentSlot + dir + 6) % 6;
  const desired = nextSlot * SLOT_STEP;
  let delta = shortestAngleDelta(state.targetAngle, desired);
  // Ensure tap always steps in requested direction
  if (dir > 0 && delta < 0.05) delta += Math.PI * 2;
  if (dir < 0 && delta > -0.05) delta -= Math.PI * 2;
  state.targetAngle += delta;
  state.playerFacing = dir;
}

function enterRoom(roomIdx, instant = false) {
  if (transitioning) return;
  const normalizedIdx = ((roomIdx % 6) + 6) % 6;
  if (!instant && !isRoomUnlocked(normalizedIdx)) {
    showToast(`${ROOM_NAMES[normalizedIdx]}的房门反锁着，她现在还不打算放你进去。`);
    return;
  }
  const apply = () => {
    state.zone = 'room';
    state.activeRoom = normalizedIdx;
    state.worldAngle = state.targetAngle = state.activeRoom * SLOT_STEP;
    state.roomPlayerPos.set(0, 0, 1.48);
    state.roomPlayerTarget.set(0, 0, 1.48);

    // Update room accent bed duvet & threshold mat
    bedDuvetMat.map?.dispose?.();
    bedDuvetMat.map = createBeddingTexture(ROOM_COLORS[state.activeRoom]);
    bedDuvetMat.needsUpdate = true;
    roomExitMat.material.color.setHex(ROOM_COLORS[state.activeRoom]);

    hallGroup.visible = false;
    roomGroup.visible = true;
    godRayGroup.visible = false;
    activeDoorLight.visible = false;

    playerSprite.holder.position.copy(state.roomPlayerPos);
    camera.position.copy(ROOM_CAM_POS);
    camera.lookAt(ROOM_CAM_LOOK);
    updateCharacterPlacements();
    lastProximityKey = '';
    updateRoomProximityUI();
  };

  if (instant) {
    apply();
    return;
  }
  transitioning = true;
  clearSceneInput();
  transitionVeil.classList.add('is-active');
  setTimeout(() => {
    apply();
    setTimeout(() => {
      transitionVeil.classList.remove('is-active');
      transitioning = false;
    }, 60);
  }, 210);
}

function leaveRoom(instant = false) {
  if (transitioning) return;
  const apply = () => {
    state.zone = 'hall';
    state.worldAngle = state.targetAngle = state.activeRoom * SLOT_STEP;
    hallGroup.visible = true;
    roomGroup.visible = false;
    godRayGroup.visible = true;
    activeDoorLight.visible = true;

    playerSprite.holder.position.set(0, 0, -PLAYER_ORBIT_RADIUS);
    camera.position.copy(HALL_CAM_POS);
    camera.lookAt(HALL_CAM_LOOK);
    updateCutawayWalls();
    updateCharacterPlacements();
    lastProximityKey = '';
    updateRoomProximityUI();
  };

  if (instant) {
    apply();
    return;
  }
  transitioning = true;
  clearSceneInput();
  transitionVeil.classList.add('is-active');
  setTimeout(() => {
    apply();
    setTimeout(() => {
      transitionVeil.classList.remove('is-active');
      transitioning = false;
    }, 60);
  }, 210);
}

function toggleRoomPortal() {
  if (sceneInputBlocked() || transitioning) return;
  if (state.zone === 'hall') {
    enterRoom(nearestRoomIndexForAngle(state.worldAngle));
  } else {
    leaveRoom();
  }
}

// ---------------------------------------------------------------------------
// 8. Input Handling: Keyboard (Tap/Hold), Pointer Drag, Raycast Hover/Click
// ---------------------------------------------------------------------------
function sceneInputBlocked() {
  const active = document.activeElement;
  return hostOverlayBlocked || !hostActive || tableFocus || root.dataset.storyLocked === 'true'
    || dialogLayer.getAttribute('aria-hidden') === 'false'
    || leftDrawer.getAttribute('aria-hidden') === 'false'
    || active?.matches?.('input,textarea,select,[contenteditable="true"]');
}

function handleDirectionPress(side, down) {
  const slot = holdInput[side];
  if (down) {
    if (sceneInputBlocked() || slot.down) return;
    slot.down = true;
    slot.downAt = performance.now();
    slot.continuous = false;
  } else {
    if (!slot.down) return;
    const elapsed = performance.now() - slot.downAt;
    const wasContinuous = slot.continuous;
    slot.down = false;
    slot.continuous = false;
    // Short tap in hall -> crisp 60-degree room-slot step!
    if (state.zone === 'hall' && !wasContinuous && elapsed < HOLD_THRESHOLD_MS) {
      stepSlot(side === 'right' ? 1 : -1);
    }
  }
}

function setControlKey(key, down) {
  if (key === 'a' || key === 'arrowleft' || key === 'q') {
    handleDirectionPress('left', down);
    return true;
  }
  if (key === 'd' || key === 'arrowright' || key === 'e') {
    if (key === 'e') {
      if (down && !sceneInputBlocked()) toggleRoomPortal();
      return true;
    }
    handleDirectionPress('right', down);
    return true;
  }
  if (key === 'w' || key === 'arrowup') {
    holdInput.up = down && !sceneInputBlocked();
    return true;
  }
  if (key === 's' || key === 'arrowdown') {
    holdInput.down = down && !sceneInputBlocked();
    return true;
  }
  if (key === 'enter' || key === ' ') {
    if (down && !sceneInputBlocked()) toggleRoomPortal();
    return true;
  }
  return false;
}

window.addEventListener('keydown', event => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === 'escape') {
    closeDrawers();
    return;
  }
  if (sceneInputBlocked()) return;
  if (setControlKey(key, true)) event.preventDefault();
});

window.addEventListener('keyup', event => {
  setControlKey(event.key.toLowerCase(), false);
});

window.addEventListener('blur', clearSceneInput);

// Hold buttons (< A / D >) in bottom orbit bar support BOTH tap and continuous hold!
root.querySelectorAll('[data-kg-hold]').forEach(btn => {
  const side = btn.dataset.kgHold;
  btn.addEventListener('pointerdown', e => {
    e.preventDefault();
    btn.setPointerCapture?.(e.pointerId);
    handleDirectionPress(side, true);
  });
  const release = () => handleDirectionPress(side, false);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
});

// Pointer drag orbit + crisp click raycasting on characters, doors & round table
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let dragState = { active: false, startX: 0, lastX: 0, moved: false };
let hoveredTarget = null;

function raycastScene(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const pool = state.zone === 'hall' ? hallInteractives : roomInteractives;
  const hits = raycaster.intersectObjects(pool, false);
  for (const hit of hits) {
    const obj = hit.object;
    if (!obj.visible || !obj.parent?.visible) continue;
    if (obj.userData.kind === 'door' && obj.userData.clickable === false) continue;
    return obj;
  }
  return null;
}

renderer.domElement.addEventListener('pointerdown', event => {
  if (sceneInputBlocked() || event.button !== 0) return;
  dragState = { active: true, startX: event.clientX, lastX: event.clientX, moved: false };
  viewport.focus({ preventScroll: true });
});

window.addEventListener('pointermove', event => {
  if (dragState.active && state.zone === 'hall' && !sceneInputBlocked()) {
    const dx = event.clientX - dragState.lastX;
    dragState.lastX = event.clientX;
    if (Math.abs(event.clientX - dragState.startX) > 6) dragState.moved = true;
    if (dragState.moved) {
      state.targetAngle -= dx * 0.0055;
      state.playerFacing = dx > 0 ? -1 : 1;
    }
    hoverLabel.hidden = true;
    return;
  }
  if (sceneInputBlocked()) {
    hoverLabel.hidden = true;
    return;
  }
  const hit = raycastScene(event.clientX, event.clientY);
  hoveredTarget = hit;
  viewport.classList.toggle('is-pointer', Boolean(hit));
  characterSprites.forEach(c => {
    c.halo.material.opacity = hit === c.mesh ? 0.85 : 0;
  });
  scarecrowEntry.halo.material.opacity = hit === scarecrowEntry.mesh ? 0.8 : 0;
  if (hit) {
    hoverLabelText.textContent = hit.userData.displayTitle || hit.userData.title || '查看';
    const rect = viewport.getBoundingClientRect();
    hoverLabel.style.left = (event.clientX - rect.left) + 'px';
    hoverLabel.style.top = (event.clientY - rect.top) + 'px';
    hoverLabel.hidden = false;
  } else {
    hoverLabel.hidden = true;
  }
});

window.addEventListener('pointerup', event => {
  if (!dragState.active) return;
  const wasDrag = dragState.moved;
  dragState.active = false;
  if (wasDrag || sceneInputBlocked()) return;

  const hit = raycastScene(event.clientX, event.clientY);
  if (!hit) return;
  const data = hit.userData;
  if (data.kind === 'character') {
    if (EMBEDDED) postHostIntent('character', { name: data.title, nearby: true });
    else openStandaloneCharacter(data.spec);
  } else if (data.kind === 'door') {
    const current = nearestRoomIndexForAngle(state.worldAngle);
    if (data.roomIndex === current) enterRoom(data.roomIndex);
    else rotateToRoomSlot(data.roomIndex);
  } else if (data.kind === 'exit-room') {
    leaveRoom();
  } else if (data.kind === 'table') {
    if (EMBEDDED) postHostIntent('table-chat');
    else showToast('请通过角色卡前端打开圆桌聊天。');
  } else if (data.kind === 'bed') {
    if (EMBEDDED) {
      const sys = hostSnapshot?.系统 || {};
      if (sys._每日阶段 === '自由互动' && sys._可过夜 === true) {
        postHostIntent('bed-overnight');
      } else if (sys._每日阶段 === '待颁布法令') {
        showToast('请先完成今日法令广播。');
      } else {
        showToast('今天还未与五名女性全部互动，暂时无法过夜。');
      }
    } else {
      showToast('单人床 · 完成每日互动后点击即可过夜。');
    }
  } else if (data.kind === 'hatch') {
    if (EMBEDDED) postHostIntent('supply-hatch');
    else showToast('已从补给口取出今日份饮水与食物（将附带至下一次发送）。');
  } else if (data.kind === 'prop') {
    if (EMBEDDED) postHostIntent('inspect', { title: data.title, body: data.body });
    else openStandaloneInfo(data.title, data.body);
  }
});

// ---------------------------------------------------------------------------
// 9. Standalone Drawers & Action Dispatch (Host + Standalone Parity)
// ---------------------------------------------------------------------------
function closeDrawers() {
  leftDrawer.setAttribute('aria-hidden', 'true');
  dialogLayer.setAttribute('aria-hidden', 'true');
  drawerScrim.classList.remove('is-open');
}

function openStandaloneInfo(title, body) {
  closeDrawers();
  partyList.hidden = true;
  dialogBody.hidden = false;
  dialogPrimary.parentElement.hidden = true;
  dialogKicker.textContent = '物品查看';
  dialogTitle.textContent = title;
  dialogBody.replaceChildren();
  const p = document.createElement('p');
  p.textContent = body;
  dialogBody.append(p);
  dialogLayer.setAttribute('aria-hidden', 'false');
  drawerScrim.classList.add('is-open');
}

function openStandaloneCharacter(spec) {
  closeDrawers();
  partyList.hidden = true;
  dialogBody.hidden = false;
  dialogPrimary.parentElement.hidden = true;
  dialogKicker.textContent = '人物档案';
  dialogTitle.textContent = spec.name;
  dialogBody.innerHTML = `<p style="display:flex;gap:14px;align-items:flex-start"><img src="${spec.bust}" alt="${spec.name}" style="width:92px;height:122px;object-fit:cover;object-position:center top;background:#161a24;border:1px solid rgba(217,182,107,0.45)"><span><strong>${spec.name}</strong><br><br>${spec.note}</span></p>`;
  dialogLayer.setAttribute('aria-hidden', 'false');
  drawerScrim.classList.add('is-open');
}

function openStandalonePartyList() {
  closeDrawers();
  partyList.hidden = false;
  dialogBody.hidden = true;
  dialogPrimary.parentElement.hidden = true;
  dialogKicker.textContent = '在场人物';
  dialogTitle.textContent = '密室人物';
  partyList.replaceChildren();
  CHARACTER_SPECS.forEach((spec, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'party-card';
    btn.innerHTML = `<img src="${spec.bust}" alt="${spec.name}" style="object-fit:cover;object-position:center top;image-rendering:auto"><span><strong>${spec.name}</strong><small>${state.characterLocations[idx]}</small></span>`;
    btn.addEventListener('click', () => openStandaloneCharacter(spec));
    partyList.append(btn);
  });
  dialogLayer.setAttribute('aria-hidden', 'false');
  drawerScrim.classList.add('is-open');
}

const HOST_INTENT_MAP = {
  'open-character-list': 'party',
  'open-rules': 'rules',
  'open-items': 'items',
  'open-decree': 'decree',
  'open-actions': 'actions',
  'table-chat': 'table-chat',
  'forced-compliance': 'forced-compliance',
  overnight: 'overnight',
  settings: 'settings',
};

function dispatch(action) {
  if (action === 'room-portal') return toggleRoomPortal();
  if (action === 'close-drawers' || action === 'close-left-drawer' || action === 'close-dialog') return closeDrawers();
  if (action === 'dialog-primary') return state.dialogAction?.();
  if (action === 'toggle-hints') {
    const hidden = root.dataset.hintsHidden === 'true';
    root.dataset.hintsHidden = String(!hidden);
    return;
  }
  if (action === 'toggle-map') {
    state.mapVisible = !state.mapVisible;
    miniMap.classList.toggle('is-hidden', !state.mapVisible);
    return;
  }
  if (EMBEDDED) {
    const mapped = HOST_INTENT_MAP[action];
    if (mapped) {
      postHostIntent(mapped);
      return;
    }
  } else {
    if (action === 'open-character-list') return openStandalonePartyList();
    if (action === 'open-rules' || action === 'open-items' || action === 'open-decree') {
      leftDrawerTitle.textContent = action === 'open-rules' ? '已有法令' : action === 'open-items' ? '法令物品' : '颁布法令';
      leftDrawerBody.innerHTML = '<p style="color:#b3a792">当前暂无记录。</p>';
      closeDrawers();
      leftDrawer.setAttribute('aria-hidden', 'false');
      drawerScrim.classList.add('is-open');
    }
  }
}

root.addEventListener('click', event => {
  const btn = event.target.closest('[data-kg-action]');
  if (btn) dispatch(btn.dataset.kgAction);
});

// ---------------------------------------------------------------------------
// 10. Host Bridge Integration (100% compatible with king-game-3d:* protocol)
// ---------------------------------------------------------------------------
function applyHostSnapshot(snapshot) {
  if (!EMBEDDED || !snapshot || typeof snapshot !== 'object') return;
  hostSnapshot = snapshot;
  const system = snapshot.系统 || {};
  const place = String(snapshot.玩家?.地点 || system.当前地点 || '');
  if (place && lastHostPlace !== place) {
    lastHostPlace = place;
    if (place.includes('大厅')) {
      if (state.zone !== 'hall') leaveRoom(true);
    } else {
      enterRoom(roomForLocation(place, 3), true);
    }
  }

  state.characterLocations = CHARACTER_SPECS.map(spec => String(snapshot.角色?.[spec.name]?.地点 || '中央大厅'));
  state.scarecrowUnlocked = FORCE_PREVIEW_SCARECROW || system._特殊档案已解锁 === true;
  syncScarecrowVisibility();
  lastProximityKey = '';
  updateCharacterPlacements();

  root.querySelector('.scene-clock span').textContent = '第 ' + Number(system._当前天数 || 1) + ' 日';
  root.querySelector('.scene-clock b').textContent = String(system.当前时间 || '').replace(/^第\d+日\s*/, '') || '—';

  const menu = {
    decree: system._每日阶段 === '待颁布法令',
    compliance: system._每日阶段 === '自由互动' && Number(system._生效法令数量) > 0,
    overnight: system._每日阶段 === '自由互动' && system._可过夜 === true,
  };
  root.querySelectorAll('[data-kg-action="open-decree"]').forEach(el => {
    if (el.id !== 'storyGateBtn') el.hidden = !menu.decree;
  });
  const compBtn = root.querySelector('[data-kg-action="forced-compliance"]');
  const nightBtn = root.querySelector('[data-kg-action="overnight"]');
  if (compBtn) compBtn.hidden = !menu.compliance;
  if (nightBtn) nightBtn.hidden = !menu.overnight;
  const phasePill = root.querySelector('#phasePill');
  if (phasePill) {
    const doneCount = Array.isArray(system._玩家已互动角色) ? system._玩家已互动角色.length : 0;
    if (menu.decree) {
      phasePill.textContent = '待颁布法令 · 点击处理';
      phasePill.dataset.kgAction = 'open-decree';
      phasePill.hidden = false;
    } else if (menu.overnight) {
      phasePill.textContent = '今日已满 · 点击过夜 →';
      phasePill.dataset.kgAction = 'overnight';
      phasePill.hidden = false;
    } else if (system._每日阶段 === '自由互动') {
      phasePill.textContent = `今日互动 ${doneCount} / 5`;
      phasePill.dataset.kgAction = 'open-character-list';
      phasePill.hidden = false;
    } else {
      phasePill.hidden = true;
    }
  }
  const storyGate = root.querySelector('#storyGate');
  if (storyGate) {
    const day = Number(system._当前天数 || 1);
    const king = String(system._当前国王 || '');
    const doneCount = Array.isArray(system._玩家已互动角色) ? system._玩家已互动角色.length : 0;
    const kicker = root.querySelector('#storyGateKicker');
    const title = root.querySelector('#storyGateTitle');
    const desc = root.querySelector('#storyGateDesc');
    const btn = root.querySelector('#storyGateBtn');
    if (menu.decree) {
      root.dataset.storyLocked = 'true';
      storyGate.dataset.mode = 'decree';
      storyGate.hidden = false;
      kicker.textContent = `第 ${day} 日 · 房门锁闭`;
      if (king === '玩家') {
        title.textContent = '你是今日国王，请颁布法令';
        desc.textContent = '房间平板已解锁操作界面。提交并广播今日法令后，六扇房门将同时开启。';
        btn.textContent = '▶ 颁布今日法令';
      } else if (system._许知夏可接管 === true) {
        title.textContent = '许知夏担任今日国王';
        desc.textContent = '她愿意将本次决定权交给你，你也可以选择由她自行决定。';
        btn.textContent = '▶ 处理今日法令（可代提交）';
      } else {
        title.textContent = king ? `等待 ${king} 颁布今日法令` : '等待今日法令广播';
        desc.textContent = '法令正式广播前六扇房门保持锁闭，请先推进今日法令广播。';
        btn.textContent = '▶ 启动今日法令广播';
      }
      btn.hidden = false;
      btn.dataset.kgAction = 'open-decree';
    } else if (menu.overnight) {
      delete root.dataset.storyLocked;
      storyGate.dataset.mode = 'overnight';
      storyGate.hidden = false;
      btn.textContent = `☾ 今日互动已满（${doneCount}/5）· 过夜并进入第 ${Math.min(15, day + 1)} 日 →`;
      btn.dataset.kgAction = 'overnight';
    } else {
      delete root.dataset.storyLocked;
      storyGate.hidden = true;
    }
  }
  window.parent.postMessage({ type: 'king-game-3d:menu-state', ...menu }, '*');
}

function applyScenePreferences(p) {
  if (!p || typeof p !== 'object') return;
  if (Number.isFinite(p.moveSpeed)) {
    state.orbitSpeed = THREE.MathUtils.clamp(p.moveSpeed * 0.45, 0.7, 2.8);
    state.roomMoveSpeed = THREE.MathUtils.clamp(p.moveSpeed * 0.85, 1.2, 5.0);
  }
  root.dataset.hintsHidden = String(p.hideHints === true);
  state.mapVisible = p.hideMap !== true;
  miniMap.classList.toggle('is-hidden', !state.mapVisible);
}

function setTableFocus(active) {
  tableFocus = active;
  root.dataset.tableFocus = String(active);
  if (active) clearSceneInput();
}

function publishTableProjection() {
  if (!EMBEDDED) return;
  const rect = tableFocus && paperProgress >= 1 ? { left: 0, top: 0, width: 1, height: 1 } : null;
  const key = JSON.stringify(rect);
  if (key === lastTableProjection) return;
  lastTableProjection = key;
  window.parent.postMessage({ type: 'king-game-3d:table-projection', rect }, '*');
}

function publishScenePose(time) {
  if (!EMBEDDED || tableFocusMix > 0 || time - lastPoseAt < 180) return;
  const pose = {
    zone: state.zone,
    room: state.zone === 'room' ? state.activeRoom : -1,
    worldAngle: Number(state.worldAngle.toFixed(4)),
  };
  const key = JSON.stringify(pose);
  if (key === lastPose) return;
  lastPose = key;
  lastPoseAt = time;
  window.parent.postMessage({ type: 'king-game-3d:scene-pose', pose }, '*');
}

function applyEntryPose(pose) {
  if (entryPoseApplied || !pose) return;
  entryPoseApplied = true;
  if (Number.isFinite(pose.worldAngle)) {
    state.worldAngle = state.targetAngle = pose.worldAngle;
  }
  if (pose.zone === 'room' && Number.isInteger(pose.room) && pose.room >= 0 && pose.room < ROOM_NAMES.length) {
    enterRoom(pose.room, true);
  } else if (pose.zone === 'hall' && state.zone !== 'hall') {
    leaveRoom(true);
  }
}

if (EMBEDDED) {
  window.addEventListener('message', event => {
    if (event.source !== window.parent) return;
    const msg = event.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'king-game-3d:snapshot') {
      applyHostSnapshot(msg.state);
      applyEntryPose(msg.entryPose);
    } else if (msg.type === 'king-game-3d:overlay') {
      hostOverlayBlocked = msg.blocked === true;
      if (hostOverlayBlocked) clearSceneInput();
    } else if (msg.type === 'king-game-3d:table-focus') {
      setTableFocus(msg.active === true);
    } else if (msg.type === 'king-game-3d:key') {
      setControlKey(msg.key, msg.down === true);
    } else if (msg.type === 'king-game-3d:focus-viewport') {
      viewport.focus({ preventScroll: true });
    } else if (msg.type === 'king-game-3d:menu-action') {
      const action = msg.action;
      if (hostActive && !hostOverlayBlocked) dispatch(action);
    } else if (msg.type === 'king-game-3d:preferences') {
      applyScenePreferences(msg.preferences);
    } else if (msg.type === 'king-game-3d:menu-failed') {
      root.dataset.petMenuFailed = 'true';
    } else if (msg.type === 'king-game-3d:active') {
      hostActive = msg.active === true;
      if (!hostActive) clearSceneInput();
    } else if (msg.type === 'king-game-3d:toast' && msg.message) {
      showToast(String(msg.message));
    }
  });
  window.parent.postMessage({ type: 'king-game-3d:ready' }, '*');
}

// ---------------------------------------------------------------------------
// 11. Resize & Animation Loop
// ---------------------------------------------------------------------------
function resize() {
  const width = Math.max(1, viewport.clientWidth);
  const height = Math.max(1, viewport.clientHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setSize(width, height, false);
  renderTarget.setSize(Math.floor(width * dpr), Math.floor(height * dpr));
  postPass.material.uniforms.uResolution.value.set(width * dpr, height * dpr);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

new ResizeObserver(resize).observe(viewport);
window.addEventListener('resize', resize);

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const tmpCamPos = new THREE.Vector3();
const tmpCamLook = new THREE.Vector3();
let prevTime = performance.now();

function animate(now) {
  const delta = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;

  if (EMBEDDED && !hostActive) {
    requestAnimationFrame(animate);
    return;
  }

  // 1. Process Hold Controls (Continuous orbit in hall, free movement in room)
  let moving = false;
  if (!sceneInputBlocked() && !transitioning) {
    if (state.zone === 'hall') {
      if (holdInput.left.down && now - holdInput.left.downAt >= HOLD_THRESHOLD_MS) {
        holdInput.left.continuous = true;
        state.targetAngle -= state.orbitSpeed * delta;
        state.playerFacing = -1;
        moving = true;
      }
      if (holdInput.right.down && now - holdInput.right.downAt >= HOLD_THRESHOLD_MS) {
        holdInput.right.continuous = true;
        state.targetAngle += state.orbitSpeed * delta;
        state.playerFacing = 1;
        moving = true;
      }
    } else {
      let mx = (holdInput.right.down ? 1 : 0) - (holdInput.left.down ? 1 : 0);
      let mz = (holdInput.down ? 1 : 0) - (holdInput.up ? 1 : 0);
      if (mx !== 0 || mz !== 0) {
        const len = Math.hypot(mx, mz);
        mx /= len;
        mz /= len;
        state.roomPlayerTarget.x = THREE.MathUtils.clamp(state.roomPlayerTarget.x + mx * state.roomMoveSpeed * delta, -ROOM_W / 2 + 0.55, ROOM_W / 2 - 0.55);
        state.roomPlayerTarget.z = THREE.MathUtils.clamp(state.roomPlayerTarget.z + mz * state.roomMoveSpeed * delta, -0.5, ROOM_D / 2 - 0.55);
        if (mx !== 0) state.playerFacing = mx > 0 ? 1 : -1;
        moving = true;
      }
    }
  }

  // 2. Smoothly ease hall rotation or room walking
  const blend = 1 - Math.exp(-delta * 10.5);
  if (state.zone === 'hall') {
    const angleDiff = state.targetAngle - state.worldAngle;
    if (Math.abs(angleDiff) > 0.002) {
      state.worldAngle += angleDiff * blend;
      moving = moving || Math.abs(angleDiff) > 0.015;
    } else {
      state.worldAngle = state.targetAngle;
    }
    hallPivot.rotation.y = state.worldAngle;
    updateCutawayWalls();
    updateRoomProximityUI();
  } else {
    state.roomPlayerPos.lerp(state.roomPlayerTarget, blend);
    playerSprite.holder.position.copy(state.roomPlayerPos);
    moving = moving || state.roomPlayerPos.distanceTo(state.roomPlayerTarget) > 0.025;
  }

  // 3. Player Pure-Gray Translucent Walk Animation + Subtle Facing Flip
  state.isMoving = moving;
  if (moving && !reduceMotion.matches) {
    state.walkClock += delta * 8.5;
    const stepPhase = Math.floor(state.walkClock) % 4;
    const tex = stepPhase === 1 ? playerTextures.stepL : stepPhase === 3 ? playerTextures.stepR : playerTextures.idle;
    if (tex && playerSprite.mat.map !== tex) {
      playerSprite.mat.map = tex;
      playerSprite.mat.emissiveMap = tex;
      playerSprite.mat.needsUpdate = true;
    }
    playerSprite.mesh.position.y = playerSprite.height / 2 + Math.abs(Math.sin(state.walkClock * Math.PI / 2)) * 0.045;
  } else {
    if (playerTextures.idle && playerSprite.mat.map !== playerTextures.idle) {
      playerSprite.mat.map = playerTextures.idle;
      playerSprite.mat.emissiveMap = playerTextures.idle;
      playerSprite.mat.needsUpdate = true;
    }
    playerSprite.mesh.position.y = playerSprite.height / 2 + (reduceMotion.matches ? 0 : Math.sin(now * 0.0028) * 0.015);
  }
  playerSprite.mesh.scale.x = state.playerFacing;

  // 4. Female Character 2-Frame Octopath Idle Breathing + Upright Camera-Facing Billboards
  const idleFrame = reduceMotion.matches ? 0 : (Math.floor(now / 720) % 2);
  characterSprites.forEach((c, i) => {
    const f = (idleFrame + (i % 2)) % 2;
    const tex = c.textures[f];
    if (tex && c.mat.map !== tex) {
      c.mat.map = tex;
      c.mat.emissiveMap = tex;
      c.mat.needsUpdate = true;
    }
    // Always face camera upright cleanly (classic HD-2D vertical billboard)
    c.mesh.lookAt(camera.position.x, c.holder.getWorldPosition(tmpCamLook).y + c.height / 2, camera.position.z);
  });
  playerSprite.mesh.lookAt(camera.position.x, playerSprite.height / 2, camera.position.z);
  if (scarecrowEntry.holder.visible) {
    scarecrowEntry.mesh.lookAt(camera.position.x, scarecrowEntry.height / 2, camera.position.z);
  }

  // 5. Octopath Atmospheric Flicker + Floating Golden Dust Motes
  if (!reduceMotion.matches) {
    const flicker = 1 + Math.sin(now * 0.0043) * 0.03 + Math.sin(now * 0.0117) * 0.015;
    tableWarmLight.intensity = 6.2 * (1 - tableFocusMix) * flicker;
    activeDoorLight.intensity = 6.4 * flicker;
    centerpieceGlow.rotation.y = now * 0.0007;

    const posAttr = moteGeo.getAttribute('position');
    for (let i = 0; i < MOTE_COUNT; i++) {
      let y = posAttr.getY(i) + delta * 0.14;
      if (y > 4.6) y = 0.35;
      posAttr.setY(i, y);
      posAttr.setX(i, posAttr.getX(i) + Math.sin(now * 0.0008 + motePhases[i]) * delta * 0.06);
    }
    posAttr.needsUpdate = true;
  }

  // 6. Camera Pose & Roundtable Chat Scroll Transition
  const focusGoal = tableFocus ? 1 : 0;
  tableFocusMix = reduceMotion.matches
    ? focusGoal
    : THREE.MathUtils.clamp(tableFocusMix + (tableFocus ? 1 : -1) * delta / 0.55, 0, 1);

  updateTableScroll(delta);

  const basePos = state.zone === 'hall' ? HALL_CAM_POS : ROOM_CAM_POS;
  const baseLook = state.zone === 'hall' ? HALL_CAM_LOOK : ROOM_CAM_LOOK;
  if (tableFocusMix > 0) {
    const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
    const fitHeight = 0.96 * Math.min(PAPER_WIDTH / camera.aspect, PAPER_DEPTH) / (2 * Math.tan(halfFov));
    TABLE_CAM_POS.set(0, PAPER_Y + fitHeight, 0.001);
    TABLE_CAM_LOOK.set(0, PAPER_Y, 0);
    const t = tableFocusMix * tableFocusMix * (3 - 2 * tableFocusMix);
    tmpCamPos.copy(basePos).lerp(TABLE_CAM_POS, t);
    tmpCamLook.copy(baseLook).lerp(TABLE_CAM_LOOK, t);
    camera.position.copy(tmpCamPos);
    camera.lookAt(tmpCamLook);
  } else {
    camera.position.copy(basePos);
    camera.lookAt(baseLook);
  }

  // 7. Render HD-2D Scene -> Tilt-Shift DoF + Warm Bloom + Vignette Post Pass
  renderer.setRenderTarget(renderTarget);
  renderer.render(scene, camera);

  postPass.material.uniforms.tDiffuse.value = renderTarget.texture;
  postPass.material.uniforms.uTime.value = now * 0.001;
  postPass.material.uniforms.uDofStrength.value = (1 - tableFocusMix) * (state.zone === 'hall' ? 0.52 : 0.42);
  postPass.material.uniforms.uBloomStrength.value = (1 - tableFocusMix) * 0.16;
  postPass.material.uniforms.uVignette.value = (1 - tableFocusMix) * 0.18;
  postPass.material.uniforms.uColorGrade.value = 1 - tableFocusMix;

  renderer.setRenderTarget(null);
  renderer.render(postPass.scene, postPass.camera);

  drawMiniMap();
  publishTableProjection();
  publishScenePose(now);
  requestAnimationFrame(animate);
}

// Initialize
buildRoomPips();
updateCutawayWalls();
updateCharacterPlacements();
updateRoomProximityUI();
resize();
loadingState.classList.add('is-hidden');
setTimeout(() => loadingState.remove(), 460);
viewport.focus();
requestAnimationFrame(animate);
