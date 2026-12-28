import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crown,
  Gift,
  Heart,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Unlock,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Artist } from '../types/vexa';
import { useVexa } from '../context/VexaContext';
import {
  FREE_ORNAMENTS,
  HOLIDAY_REVEAL_DATE_ISO,
  ORNAMENT_MAP,
  PREMIUM_ORNAMENTS,
  WRAP_COLORS,
  type OrnamentCatalogItem,
  type OrnamentTypeId,
  type TreeOrnamentRecord,
} from '../catalog/treeOrnaments';
import {
  computeOpenSpiralSlot,
  fetchTreeOrnamentsForArtist,
  saveTreeOrnament,
  subscribeToArtistTreeOrnaments,
} from '../lib/treeOrnamentsStore';
import {
  buildOrnamentGroup,
  createSoftGlowTexture,
  createStarGeometry,
  treeCoordToPosition,
} from '../lib/buildTreeOrnament3D';

interface ArtistTree3DProps {
  artist: Artist;
  compact?: boolean;
  fullScreen?: boolean;
}

const ORNAMENTS_PER_TREE = 12;

function playHolidayChime(): void {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.085;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.48);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.52);
    });
  } catch {
    // ignore audio errors when blocked
  }
}

interface BurstParticle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  color: THREE.Color;
}

// Pre-allocated math helpers outside render loop (zero GC churn)
const _tempVec = new THREE.Vector3();
const _tempMat = new THREE.Matrix4();
const _tempQuat = new THREE.Quaternion();
const _tempScale = new THREE.Vector3(1, 1, 1);

const MAX_BURST = 90;

export const ArtistTree3D: React.FC<ArtistTree3DProps> = ({
  artist,
  compact = false,
  fullScreen = false,
}) => {
  const { user, wallet, pushToast, openCheckout, addHeartsAndXp, openAuthModal } = useVexa();

  const canvasMountRef = useRef<HTMLDivElement>(null);
  const ornamentsGroupRef = useRef<THREE.Group | null>(null);
  const ornamentMeshesRef = useRef<
    Map<
      string,
      {
        group: THREE.Group;
        hitSphere: THREE.Mesh;
        targetPos: THREE.Vector3;
        record: TreeOrnamentRecord;
        flyProgress: number;
      }
    >
  >(new Map());
  const burstParticlesRef = useRef<BurstParticle[]>([]);
  const burstGeoRef = useRef<THREE.BufferGeometry | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const autoSpinRef = useRef<boolean>(true);
  const requestBurstRef = useRef<(pos: THREE.Vector3, colorHex?: string) => void>(() => {});
  const onSelectOrnamentRef = useRef<(rec: TreeOrnamentRecord) => void>(() => {});

  const [ornaments, setOrnaments] = useState<TreeOrnamentRecord[]>([]);
  const [treePage, setTreePage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [autoSpin, setAutoSpin] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);

  // Composer Modal state
  const [composerOpen, setComposerOpen] = useState(false);
  const [customSlot, setCustomSlot] = useState<{ angle_deg: number; height_pct: number } | null>(null);
  const [selectedType, setSelectedType] = useState<OrnamentTypeId>('red_bauble');
  const [selectedColor, setSelectedColor] = useState<string>('#C8283B');
  const [senderName, setSenderName] = useState<string>(user?.username || user?.displayName || '');
  const [letterText, setLetterText] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [unlockMethod, setUnlockMethod] = useState<'puffs' | 'hearts' | 'vip' | 'razorpay'>('puffs');

  // Reader Modal state
  const [activeOrnament, setActiveOrnament] = useState<TreeOrnamentRecord | null>(null);

  const isHolidayRevealed =
    Date.now() >= new Date(HOLIDAY_REVEAL_DATE_ISO).getTime();

  const totalTreePages = Math.max(1, Math.ceil(ornaments.length / ORNAMENTS_PER_TREE));
  const safeTreePage = Math.min(treePage, totalTreePages - 1);
  const visibleOrnaments = useMemo(
    () =>
      ornaments.slice(
        safeTreePage * ORNAMENTS_PER_TREE,
        (safeTreePage + 1) * ORNAMENTS_PER_TREE
      ),
    [ornaments, safeTreePage]
  );

  const handleShareTree = async () => {
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/tree/${encodeURIComponent(artist.id)}`
        : `https://vexa.app/tree/${encodeURIComponent(artist.id)}`;
    const text = `Help me fill ${artist.name}'s 3D VEXA Tree before Dec 31! 🎄✨ ${shareUrl}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        pushToast(`Copied link to rally ${artist.name}'s fandom!`, 'gold');
        return;
      }
    } catch {
      // ignore clipboard error
    }
    pushToast(text, 'gold');
  };

  useEffect(() => {
    autoSpinRef.current = autoSpin;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoSpin;
    }
  }, [autoSpin]);

  useEffect(() => {
    setSenderName(user?.username || user?.displayName || '');
  }, [user?.displayName, user?.username]);

  // Strict per-artist fetch + Supabase Realtime subscription
  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveOrnament(null);

    fetchTreeOrnamentsForArtist(artist.id)
      .then((rows) => {
        if (!active) return;
        setOrnaments(rows);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setOrnaments([]);
        setLoading(false);
      });

    const unsub = subscribeToArtistTreeOrnaments(
      artist.id,
      (inserted) => {
        if (inserted.artist_id !== artist.id) return;
        setOrnaments((prev) =>
          prev.some((o) => o.id === inserted.id) ? prev : [...prev, inserted]
        );
        const target = treeCoordToPosition(
          inserted.angle_deg,
          inserted.height_pct,
          inserted.ornament_type === 'fireworks_halo_topper'
        );
        requestBurstRef.current(target, inserted.color_hex);
      },
      (updated) => {
        if (updated.artist_id !== artist.id) return;
        setOrnaments((prev) =>
          prev.map((o) => (o.id === updated.id ? updated : o))
        );
      }
    );

    return () => {
      active = false;
      unsub();
    };
  }, [artist.id]);

  onSelectOrnamentRef.current = (rec: TreeOrnamentRecord) => {
    setActiveOrnament(rec);
    if (rec.is_premium) {
      const target = treeCoordToPosition(
        rec.angle_deg,
        rec.height_pct,
        rec.ornament_type === 'fireworks_halo_topper'
      );
      requestBurstRef.current(target, rec.color_hex);
    }
  };

  // Sync current page of ornament records (max 12 per tree!) onto the Three.js scene
  useEffect(() => {
    const container = ornamentsGroupRef.current;
    if (!container) return;

    const currentIds = new Set(visibleOrnaments.map((o) => o.id));
    // Remove ornaments not on the active page or from previous artist
    for (const [id, entry] of ornamentMeshesRef.current.entries()) {
      if (!currentIds.has(id) || entry.record.artist_id !== artist.id) {
        container.remove(entry.group);
        ornamentMeshesRef.current.delete(id);
      }
    }

    // Add newly hung ornaments with smooth fly-in animation
    visibleOrnaments.forEach((rec) => {
      if (rec.artist_id !== artist.id) return;
      const existing = ornamentMeshesRef.current.get(rec.id);
      if (existing) {
        existing.record = rec;
        return;
      }

      const isTopper = rec.ornament_type === 'fireworks_halo_topper';
      const meshGroup = buildOrnamentGroup(rec.ornament_type, rec.color_hex, rec.is_premium);
      const targetPos = treeCoordToPosition(rec.angle_deg, rec.height_pct, isTopper);

      // Slight outward orientation around cone axis so ornament faces outward
      if (!isTopper) {
        meshGroup.lookAt(targetPos.x * 2, targetPos.y, targetPos.z * 2);
      }

      // Proxy hit sphere for fast, forgiving raycasting
      const hitSphere = new THREE.Mesh(
        new THREE.SphereGeometry(isTopper ? 0.56 : 0.25, 10, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitSphere.userData = { ornamentId: rec.id };
      hitSphere.layers.set(1);
      meshGroup.add(hitSphere);

      // Start flying in from slightly above/outward if newly added
      const isFresh = Date.now() - new Date(rec.created_at).getTime() < 8000;
      const startPos = isFresh
        ? new THREE.Vector3(targetPos.x * 1.9, targetPos.y + 1.6, targetPos.z * 1.9)
        : targetPos.clone();
      meshGroup.position.copy(startPos);

      container.add(meshGroup);
      ornamentMeshesRef.current.set(rec.id, {
        group: meshGroup,
        hitSphere,
        targetPos,
        record: rec,
        flyProgress: isFresh ? 0 : 1,
      });
    });
  }, [artist.id, visibleOrnaments]);

  // Mount Three.js WebGL scene ONCE
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = Math.max(280, mount.clientWidth);
    const height = Math.max(320, mount.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0E0A17');
    scene.fog = new THREE.FogExp2('#0E0A17', 0.055);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0, 2.9, 8.1);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    // Studio environment reflections for gold, glass & crystal ornaments
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Warm/cool 3-point lighting rig
    const hemi = new THREE.HemisphereLight(0x9fb8ff, 0x2b1a2f, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe7bd, 2.1);
    keyLight.position.set(5, 8, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    const d = 4.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d + 2;
    keyLight.shadow.camera.bottom = -2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xb98ae8, 1.15);
    rimLight.position.set(-5, 4, -5);
    scene.add(rimLight);

    // Starlight topper glow
    const starGlowLight = new THREE.PointLight(0xffd97d, 2.4, 9, 1.8);
    starGlowLight.position.set(0, 4.95, 0);
    scene.add(starGlowLight);

    // Soft glow sprite texture
    const glowTex = createSoftGlowTexture();

    // OrbitControls — drag-to-spin / touch-swipe 360° + zoom
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 2.35, 0);
    controls.enablePan = false;
    controls.minDistance = 4.2;
    controls.maxDistance = 12.5;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2.02;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.autoRotate = !isSoftwareGl && autoSpinRef.current;
    controls.autoRotateSpeed = 0.85;
    controls.update();
    controlsRef.current = controls;

    // Grounded Snowy Stage Plinth + Contact Shadow
    const plinthGroup = new THREE.Group();
    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xeef3fb,
      roughness: 0.85,
      metalness: 0.03,
    });
    const trimGoldMat = new THREE.MeshStandardMaterial({
      color: 0xd9b978,
      metalness: 0.88,
      roughness: 0.24,
    });
    const plinthBase = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.95, 0.24, 48), snowMat);
    plinthBase.position.y = -0.12;
    plinthBase.receiveShadow = true;
    const plinthRim = new THREE.Mesh(new THREE.TorusGeometry(2.78, 0.038, 10, 48), trimGoldMat);
    plinthRim.rotation.x = Math.PI / 2;
    plinthRim.position.y = 0.0;
    const outerFloor = new THREE.Mesh(
      new THREE.CircleGeometry(14, 48),
      new THREE.MeshStandardMaterial({ color: 0x171024, roughness: 0.92, metalness: 0.05 })
    );
    outerFloor.rotation.x = -Math.PI / 2;
    outerFloor.position.y = -0.25;
    plinthGroup.add(plinthBase, plinthRim, outerFloor);
    scene.add(plinthGroup);

    // Contact shadow plane directly beneath tree
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const sg = sCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
      sg.addColorStop(0, 'rgba(6,4,12,0.72)');
      sg.addColorStop(1, 'rgba(6,4,12,0)');
      sCtx.fillStyle = sg;
      sCtx.fillRect(0, 0, 128, 128);
    }
    const contactTex = new THREE.CanvasTexture(shadowCanvas);
    const contactPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 4.4),
      new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.55 })
    );
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = 0.02;
    scene.add(contactPlane);

    // Composite Multi-Tiered Sculptural Evergreen Tree Group
    const treeGroup = new THREE.Group();
    const barkMat = new THREE.MeshStandardMaterial({
      color: 0x4b3123,
      roughness: 0.94,
      metalness: 0.02,
    });
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 0.28, 24), trimGoldMat);
    stand.position.y = 0.14;
    stand.castShadow = !isSoftwareGl;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.85, 16), barkMat);
    trunk.position.y = 0.56;
    trunk.castShadow = !isSoftwareGl;
    treeGroup.add(stand, trunk);

    // 6 Scalloped Evergreen Tiers with subtle hue/roughness variation
    const tierSpecs = [
      { y: 1.32, r: 2.02, h: 1.35, color: '#144232' },
      { y: 1.98, r: 1.72, h: 1.24, color: '#18503C' },
      { y: 2.6, r: 1.42, h: 1.12, color: '#154736' },
      { y: 3.16, r: 1.12, h: 1.0, color: '#1A5741' },
      { y: 3.68, r: 0.82, h: 0.88, color: '#1E6148' },
      { y: 4.12, r: 0.54, h: 0.78, color: '#216A4F' },
    ];
    tierSpecs.forEach((tier, i) => {
      const foliageMat = new THREE.MeshStandardMaterial({
        color: tier.color,
        roughness: 0.82 - (i % 2) * 0.06,
        metalness: 0.04,
      });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 14), foliageMat);
      cone.position.y = tier.y;
      cone.rotation.y = i * 0.35;
      cone.castShadow = !isSoftwareGl;
      cone.receiveShadow = !isSoftwareGl;
      treeGroup.add(cone);

      // Subtle snow-frosted rim collar
      const frost = new THREE.Mesh(
        new THREE.TorusGeometry(tier.r * 0.91, 0.032, 6, 14),
        snowMat
      );
      frost.rotation.x = Math.PI / 2;
      frost.rotation.z = i * 0.35;
      frost.position.y = tier.y - tier.h * 0.44;
      treeGroup.add(frost);
    });

    // Spiraling Gold Garland Tube
    const garlandPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 110; i++) {
      const t = i / 110;
      const y = THREE.MathUtils.lerp(0.88, 4.25, t);
      const r = THREE.MathUtils.lerp(1.94, 0.3, t);
      const angle = t * Math.PI * 10;
      garlandPoints.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    }
    const garlandGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(garlandPoints),
      120,
      0.028,
      6,
      false
    );
    const garlandMesh = new THREE.Mesh(garlandGeo, trimGoldMat);
    treeGroup.add(garlandMesh);

    // InstancedMesh Twinkling Volumetric Fairy Lights spiraling around tree
    const LIGHT_COUNT = 84;
    const bulbGeo = new THREE.SphereGeometry(0.042, 8, 8);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const fairyLights = new THREE.InstancedMesh(bulbGeo, bulbMat, LIGHT_COUNT);
    const palette = ['#FFE6A7', '#FFD1DC', '#D8B4FE', '#93C5FD', '#FDE047'];
    const bulbBaseColors = new THREE.Color();
    for (let i = 0; i < LIGHT_COUNT; i++) {
      const t = (i + 0.5) / LIGHT_COUNT;
      const angle = t * Math.PI * 14 + (i % 3) * 0.3;
      const pos = treeCoordToPosition(THREE.MathUtils.radToDeg(angle), 12 + t * 76);
      pos.multiplyScalar(1.015);
      _tempMat.compose(pos, _tempQuat, _tempScale);
      fairyLights.setMatrixAt(i, _tempMat);
      bulbBaseColors.set(palette[i % palette.length]);
      fairyLights.setColorAt(i, bulbBaseColors);
    }
    fairyLights.instanceMatrix.needsUpdate = true;
    if (fairyLights.instanceColor) fairyLights.instanceColor.needsUpdate = true;
    fairyLights.computeBoundingSphere();
    treeGroup.add(fairyLights);

    // Glowing Golden VEXA Star Topper
    const topperGroup = new THREE.Group();
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffdf7e,
      emissive: 0xd99f35,
      emissiveIntensity: 1.0,
      metalness: 0.9,
      roughness: 0.15,
    });
    const topperStar = new THREE.Mesh(createStarGeometry(0.36, 0.15, 0.12), starMat);
    const topperHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffe49c,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    topperHalo.scale.set(1.55, 1.55, 1);
    topperGroup.add(topperStar, topperHalo);
    topperGroup.position.set(0, 4.74, 0);
    treeGroup.add(topperGroup);

    // Ornaments Group (dynamically populated from Supabase/localStorage records)
    const ornamentsGroup = new THREE.Group();
    ornamentsGroupRef.current = ornamentsGroup;
    treeGroup.add(ornamentsGroup);

    scene.add(treeGroup);

    // Falling Snow Particles
    const SNOW_COUNT = 220;
    const snowPositions = new Float32Array(SNOW_COUNT * 3);
    const snowSpeeds = new Float32Array(SNOW_COUNT);
    for (let i = 0; i < SNOW_COUNT; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 12;
      snowPositions[i * 3 + 1] = Math.random() * 8;
      snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 12;
      snowSpeeds[i] = 0.25 + Math.random() * 0.45;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    const snowPoints = new THREE.Points(
      snowGeo,
      new THREE.PointsMaterial({
        map: glowTex,
        size: 0.16,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    scene.add(snowPoints);

    // 3D Sparkle Burst Particle Pool (for Fireworks Halo Topper hover & newly hung ornaments)
    const burstPositions = new Float32Array(MAX_BURST * 3);
    const burstColors = new Float32Array(MAX_BURST * 3);
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPositions, 3));
    burstGeo.setAttribute('color', new THREE.BufferAttribute(burstColors, 3));
    burstGeoRef.current = burstGeo;
    const burstPoints = new THREE.Points(
      burstGeo,
      new THREE.PointsMaterial({
        map: glowTex,
        size: 0.22,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    burstPoints.frustumCulled = false;
    scene.add(burstPoints);

    const triggerBurst = (origin: THREE.Vector3, colorHex = '#FDE047') => {
      const baseCol = new THREE.Color(colorHex);
      const goldCol = new THREE.Color('#FFE08A');
      for (let i = 0; i < 28; i++) {
        if (burstParticlesRef.current.length >= MAX_BURST) {
          burstParticlesRef.current.shift();
        }
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 0.8 + Math.random() * 1.9;
        burstParticlesRef.current.push({
          pos: origin.clone(),
          vel: new THREE.Vector3(
            Math.sin(phi) * Math.cos(theta) * speed,
            Math.cos(phi) * speed * 0.85 + 0.5,
            Math.sin(phi) * Math.sin(theta) * speed
          ),
          age: 0,
          life: 0.85 + Math.random() * 0.55,
          color: i % 2 === 0 ? goldCol.clone() : baseCol.clone(),
        });
      }
    };
    requestBurstRef.current = triggerBurst;

    // Raycaster for hover sparkle bursts & clicking ornaments to read locked letters
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverTime = 0;
    let lastBurstAt = 0;

    const getHitRecord = (clientX: number, clientY: number): TreeOrnamentRecord | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const targets = Array.from(ornamentMeshesRef.current.values()).map((e) => e.hitSphere);
      if (targets.length === 0) return null;
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length === 0) return null;
      const id = hits[0].object.userData?.ornamentId as string | undefined;
      return id ? ornamentMeshesRef.current.get(id)?.record || null : null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // User was rotating, not clicking
      const hit = getHitRecord(e.clientX, e.clientY);
      if (hit) onSelectOrnamentRef.current(hit);
    };
    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 80) return;
      lastHoverTime = now;
      const hit = getHitRecord(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      if (hit && hit.ornament_type === 'fireworks_halo_topper' && now - lastBurstAt > 650) {
        lastBurstAt = now;
        const pos = treeCoordToPosition(hit.angle_deg, hit.height_pct, true);
        triggerBurst(pos, hit.color_hex);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // Pre-warm shaders once on hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Animation loop paced properly for both GPU and software WebGL
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      const now = performance.now();
      const delta = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += delta;

      // Rotate star topper subtly & pulse halo glow
      topperStar.rotation.y += delta * 0.65;
      starGlowLight.intensity = 2.1 + Math.sin(elapsed * 2.4) * 0.35;

      // Twinkle fairy lights
      for (let i = 0; i < LIGHT_COUNT; i++) {
        const flicker = 0.6 + 0.4 * Math.sin(elapsed * 3.1 + i * 1.7);
        bulbBaseColors.set(palette[i % palette.length]).multiplyScalar(flicker);
        fairyLights.setColorAt(i, bulbBaseColors);
      }
      if (fairyLights.instanceColor) fairyLights.instanceColor.needsUpdate = true;

      // Advance drifting snow particles
      const sp = snowGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < SNOW_COUNT; i++) {
        let y = sp.getY(i) - snowSpeeds[i] * delta;
        let x = sp.getX(i) + Math.sin(elapsed * 0.8 + i) * 0.08 * delta;
        if (y < 0) {
          y = 7.8;
          x = (Math.random() - 0.5) * 12;
        }
        sp.setY(i, y);
        sp.setX(i, x);
      }
      sp.needsUpdate = true;

      // Advance ornament fly-in & gentle dangle sway
      ornamentMeshesRef.current.forEach((entry) => {
        if (entry.flyProgress < 1) {
          entry.flyProgress = Math.min(1, entry.flyProgress + delta * 1.45);
          const ease = 1 - Math.pow(1 - entry.flyProgress, 3);
          _tempVec.copy(entry.targetPos);
          entry.group.position.lerp(_tempVec, Math.max(0.08, ease));
          if (entry.flyProgress >= 1) {
            entry.group.position.copy(entry.targetPos);
            triggerBurst(entry.targetPos, entry.record.color_hex);
          }
        }
        if (entry.record.ornament_type === 'fireworks_halo_topper') {
          entry.group.rotation.y += delta * 0.9;
        }
      });

      // Advance sparkle burst pool
      const bp = burstGeo.attributes.position as THREE.BufferAttribute;
      const bc = burstGeo.attributes.color as THREE.BufferAttribute;
      const alive: BurstParticle[] = [];
      for (let i = 0; i < burstParticlesRef.current.length; i++) {
        const p = burstParticlesRef.current[i];
        p.age += delta;
        if (p.age < p.life) {
          p.vel.y -= 1.6 * delta;
          p.pos.addScaledVector(p.vel, delta);
          alive.push(p);
        }
      }
      burstParticlesRef.current = alive;
      for (let i = 0; i < MAX_BURST; i++) {
        if (i < alive.length) {
          const p = alive[i];
          const fade = 1 - p.age / p.life;
          bp.setXYZ(i, p.pos.x, p.pos.y, p.pos.z);
          bc.setXYZ(i, p.color.r * fade, p.color.g * fade, p.color.b * fade);
        } else {
          bp.setXYZ(i, 0, -50, 0);
          bc.setXYZ(i, 0, 0, 0);
        }
      }
      bp.needsUpdate = true;
      bc.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    const onResize = () => {
      if (!mount) return;
      const nw = Math.max(280, mount.clientWidth);
      const nh = Math.max(320, mount.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.dispose();
      envTex.dispose();
      glowTex.dispose();
      contactTex.dispose();
      snowGeo.dispose();
      burstGeo.dispose();
      garlandGeo.dispose();
      bulbGeo.dispose();
      bulbMat.dispose();
      ornamentMeshesRef.current.clear();
      ornamentsGroupRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleZoom = useCallback((factor: number) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const offset = cam.position.clone().sub(ctrl.target);
    const nextLen = THREE.MathUtils.clamp(offset.length() * factor, 4.2, 12.5);
    offset.setLength(nextLen);
    cam.position.copy(ctrl.target).add(offset);
    ctrl.update();
  }, []);

  const handleResetView = useCallback(() => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    cam.position.set(0, 2.9, 8.1);
    ctrl.target.set(0, 2.35, 0);
    ctrl.update();
  }, []);

  const selectedCatalogItem: OrnamentCatalogItem = ORNAMENT_MAP[selectedType];

  const handleHangOrnament = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || user.id === 'guest-local') {
      openAuthModal(`Sign in or create an account to hang a gift on ${artist.name}'s 3D Tree.`);
      return;
    }
    const cleanName = senderName.trim() || user?.username || user?.displayName || 'Star Fan';
    const cleanLetter = letterText.trim();
    if (!cleanLetter) {
      pushToast('Please write a short wish or fan letter before hanging.', 'rose');
      return;
    }

    // Handle premium unlock gating
    if (selectedCatalogItem.isPremium) {
      if (unlockMethod === 'razorpay') {
        openCheckout('tree_premium');
        return;
      }
      if (unlockMethod === 'vip') {
        if (!user?.isSubscriber) {
          pushToast('VIP unlock requires an active VEXA VIP Membership.', 'rose');
          openCheckout('vip');
          return;
        }
      } else if (unlockMethod === 'puffs') {
        const cost = selectedCatalogItem.unlockCostPuffs || 1;
        if (wallet.puffs < cost) {
          pushToast(`Need ${cost} Puff(s) to unlock ${selectedCatalogItem.name}.`, 'rose');
          return;
        }
        addHeartsAndXp(-cost, 0, `Unlocked ${selectedCatalogItem.name}`, 'puffs');
      } else if (unlockMethod === 'hearts') {
        const cost = selectedCatalogItem.unlockCostHearts || 15;
        if (wallet.hearts < cost) {
          pushToast(`Need ${cost} Hearts to unlock ${selectedCatalogItem.name}.`, 'rose');
          return;
        }
        addHeartsAndXp(-cost, 0, `Unlocked ${selectedCatalogItem.name}`, 'hearts');
      }
    }

    setSubmitting(true);
    const slot =
      customSlot && !selectedCatalogItem.isTopper
        ? customSlot
        : computeOpenSpiralSlot(ornaments, Boolean(selectedCatalogItem.isTopper));
    const newRecord: TreeOrnamentRecord = {
      id:
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `orn-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      artist_id: artist.id,
      sender_id: user?.id || 'guest-local',
      sender_name: cleanName,
      ornament_type: selectedType,
      is_premium: selectedCatalogItem.isPremium,
      color_hex: selectedColor,
      letter_text: cleanLetter.slice(0, 300),
      angle_deg: slot.angle_deg,
      height_pct: slot.height_pct,
      is_unlocked: false,
      created_at: new Date().toISOString(),
    };

    const saved = await saveTreeOrnament(newRecord);
    setOrnaments((prev) => {
      const next = prev.some((o) => o.id === saved.id) ? prev : [...prev, saved];
      setTreePage(Math.max(0, Math.ceil(next.length / ORNAMENTS_PER_TREE) - 1));
      return next;
    });

    // Award +3 Hearts & +25 XP + celebratory Web Audio chime!
    addHeartsAndXp(3, 25, `Hung ${selectedCatalogItem.name} on ${artist.name}'s Tree`, 'hearts');
    playHolidayChime();

    const pos = treeCoordToPosition(saved.angle_deg, saved.height_pct, Boolean(selectedCatalogItem.isTopper));
    requestBurstRef.current(pos, saved.color_hex);

    setSubmitting(false);
    setComposerOpen(false);
    setCustomSlot(null);
    setLetterText('');
    pushToast(`Hung ${selectedCatalogItem.name} on ${artist.name}’s 3D Tree! (+3 ❤️ & +25 XP)`, 'gold');
  };

  const canReadLetter = useMemo(() => {
    if (!activeOrnament) return false;
    return isHolidayRevealed;
  }, [activeOrnament, isHolidayRevealed]);

  return (
    <div className="space-y-4">
      {/* Top Action Bar with Decorate My Tree Counter & Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D9B978] inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {loading
                ? 'Loading 3D Tree…'
                : `🎄 ${ornaments.length} Gift${ornaments.length === 1 ? '' : 's'} & Letter${ornaments.length === 1 ? '' : 's'} Hung on ${artist.name}'s Tree`}
            </span>
          </p>
          <p className="text-xs vexa-text-muted mt-0.5">
            Showing {visibleOrnaments.length} of {ornaments.length} on Tree {safeTreePage + 1}/{totalTreePages} (12 per tree) · Drag to spin 360°, click any gift to inspect.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Tree 1 / Tree 2 Pagination Arrows */}
          {totalTreePages > 1 && (
            <div className="inline-flex items-center gap-1 rounded-lg border border-[#D9B978]/40 bg-[var(--vexa-surface)] px-1 py-1">
              <button
                type="button"
                disabled={safeTreePage === 0}
                onClick={() => setTreePage((p) => Math.max(0, p - 1))}
                aria-label="Previous tree page"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-[#D9B978]/20 disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 font-mono text-[11px] font-semibold text-[#EFD69F] tabular-nums">
                Tree {safeTreePage + 1} / {totalTreePages}
              </span>
              <button
                type="button"
                disabled={safeTreePage >= totalTreePages - 1}
                onClick={() => setTreePage((p) => Math.min(totalTreePages - 1, p + 1))}
                aria-label="Next tree page"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-[#D9B978]/20 disabled:opacity-35 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleShareTree()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D9B978]/45 bg-[#D9B978]/10 px-3 text-[11px] font-semibold text-[#EFD69F] hover:bg-[#D9B978] hover:text-[#17121F] cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Share Tree</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCustomSlot(null);
              setComposerOpen(true);
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#D9B978] px-4 text-xs font-bold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer shadow-lg"
          >
            <Gift className="h-4 w-4" aria-hidden="true" />
            <span>🎁 Decorate {artist.name}&apos;s Tree</span>
          </button>
        </div>
      </div>

      {/* Dedicated Unobstructed 3D WebGL Viewport */}
      <div
        className={`relative w-full overflow-hidden rounded-2xl border border-[#D9B978]/45 bg-[#0E0A17] shadow-2xl ${
          fullScreen
            ? 'h-[calc(100vh-225px)] min-h-[520px]'
            : compact
              ? 'h-[400px] sm:h-[460px]'
              : 'h-[460px] sm:h-[560px]'
        }`}
      >
        {/* WebGL Canvas Container */}
        <div ref={canvasMountRef} className="h-full w-full touch-none" />

        {/* Subtle Top-Left Artist Name Badge (solid rgba, NO backdrop-filter over WebGL!) */}
        <div className="pointer-events-none absolute top-3 left-3 rounded-xl border border-[#D9B978]/35 bg-[#120C1A]/85 px-3 py-1.5 text-[11px] text-[#EFD69F]">
          <span className="font-semibold">{artist.name}</span>
          <span className="mx-1.5 opacity-50">·</span>
          <span className="text-[#E9E3DC]/80">
            {isHolidayRevealed ? 'Holiday Reveal Open' : '🔒 Sealed until Dec 31st'}
          </span>
        </div>

        {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion, solid rgba) */}
        <div
          className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5"
          style={{ maxWidth: 'min(92vw, 680px)' }}
        >
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="inline-flex h-6 items-center gap-1 rounded-full border border-[#D9B978]/40 bg-[#140E20]/90 px-3 text-[10px] font-medium text-[#EFD69F] cursor-pointer"
          >
            {dockOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
            <span>{dockOpen ? 'Hide Controls' : 'Show Controls'}</span>
          </button>

          {dockOpen && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[#D9B978]/40 bg-[#140E20]/92 px-3 py-2 shadow-xl">
              <button
                type="button"
                onClick={() => setAutoSpin((v) => !v)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold cursor-pointer ${
                  autoSpin
                    ? 'bg-[#D9B978] text-[#17121F]'
                    : 'border border-white/15 text-[#E9E3DC] hover:border-[#D9B978]'
                }`}
              >
                {autoSpin ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{autoSpin ? 'Auto-Spin On' : 'Auto-Spin Off'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleZoom(0.84)}
                aria-label="Zoom in"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-[#E9E3DC] hover:border-[#D9B978] cursor-pointer"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleZoom(1.18)}
                aria-label="Zoom out"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-[#E9E3DC] hover:border-[#D9B978] cursor-pointer"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/15 px-2.5 text-[11px] font-medium text-[#E9E3DC] hover:border-[#D9B978] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#E88DAF] px-3 text-[11px] font-semibold text-[#17121F] hover:opacity-90 cursor-pointer"
              >
                <Gift className="h-3.5 w-3.5" />
                <span>+ Hang Ornament</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Hung Ornaments Strip (Current Tree Page — 12 per tree) */}
      {visibleOrnaments.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {visibleOrnaments.map((o) => {
            const meta = ORNAMENT_MAP[o.ornament_type];
            const unlocked = isHolidayRevealed;
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => onSelectOrnamentRef.current(o)}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 py-1.5 text-xs hover:border-[#D9B978] cursor-pointer"
              >
                <span aria-hidden="true">{meta?.emoji || '🎁'}</span>
                <span className="font-medium truncate max-w-[110px]">{o.sender_name}</span>
                {unlocked ? (
                  <Unlock className="h-3 w-3 text-[#D9B978]" aria-hidden="true" />
                ) : (
                  <Lock className="h-3 w-3 text-[#B98AE8]" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Ornament Composer Modal — 14 Free + 6 Premium Luxury Items */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-[#0A0712]/85 p-4"
          onClick={() => setComposerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`Hang a gift on ${artist.name}'s 3D Tree`}
        >
          <form
            onSubmit={(e) => void handleHangOrnament(e)}
            onClick={(e) => e.stopPropagation()}
            className="vexa-panel-gold w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold text-[#D9B978] inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{artist.name}&apos;s Dedicated 3D Tree</span>
                </p>
                <h3 className="mt-1 font-display text-3xl font-semibold">
                  Hang a Gift &amp; Sealed Letter
                </h3>
                <p className="text-xs vexa-text-muted mt-0.5">
                  Your message stays locked until Dec 31 Holiday Reveal. Hanging awards <strong>+3 ❤️ Hearts &amp; +25 XP</strong>!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="h-8 w-8 rounded-lg border border-[var(--vexa-border)] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 14 FREE Basic Ornaments */}
            <div>
              <p className="text-xs font-semibold text-[#EFD69F] mb-2">
                14 Free Basic Ornaments &amp; Gifts (₹0 / Free)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {FREE_ORNAMENTS.map((item) => {
                  const active = selectedType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedType(item.id);
                        setSelectedColor(item.defaultColor);
                      }}
                      className={`rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#D9B978] bg-[#D9B978]/18'
                          : 'border-[var(--vexa-border)] bg-[var(--vexa-surface)] hover:border-[#D9B978]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between text-base">
                        <span>{item.emoji}</span>
                        <span className="text-[9px] font-mono text-emerald-300">FREE</span>
                      </div>
                      <p className="mt-1 text-[11px] font-semibold leading-tight">{item.name}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 6 Premium Paid Luxury Items */}
            <div>
              <p className="text-xs font-semibold text-[#B98AE8] mb-2 inline-flex items-center gap-1.5">
                <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>6 Premium Luxury Tree Items (Puffs · Hearts · VIP · ₹49 Razorpay)</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {PREMIUM_ORNAMENTS.map((item) => {
                  const active = selectedType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedType(item.id);
                        setSelectedColor(item.defaultColor);
                      }}
                      className={`rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#B98AE8] bg-[#B98AE8]/20'
                          : 'border-[#B98AE8]/30 bg-[var(--vexa-surface)] hover:border-[#B98AE8]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-base">{item.emoji}</span>
                        <span className="text-[9px] font-mono text-[#D9B978]">
                          {item.unlockCostPuffs}✨ / {item.unlockCostHearts}❤️ / ₹49
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] font-semibold leading-tight">{item.name}</p>
                      <p className="mt-0.5 text-[10px] vexa-text-muted leading-snug">{item.shortDesc}</p>
                    </button>
                  );
                })}
              </div>

              {selectedCatalogItem.isPremium && (
                <div className="mt-3 rounded-xl border border-[#B98AE8]/40 bg-[#B98AE8]/10 p-3 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-semibold text-[#DFC4FA] mr-1">Unlock with:</span>
                  {(
                    [
                      { id: 'puffs', label: `${selectedCatalogItem.unlockCostPuffs} Puffs (${wallet.puffs})` },
                      { id: 'hearts', label: `${selectedCatalogItem.unlockCostHearts} Hearts (${wallet.hearts})` },
                      { id: 'vip', label: user?.isSubscriber ? 'VEXA VIP (Active)' : 'VEXA VIP' },
                      { id: 'razorpay', label: '₹49 / $1 Razorpay' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setUnlockMethod(opt.id)}
                      className={`h-7 rounded-lg px-2.5 font-medium border cursor-pointer ${
                        unlockMethod === opt.id
                          ? 'border-[#D9B978] bg-[#D9B978] text-[#17121F]'
                          : 'border-[var(--vexa-border)] bg-[var(--vexa-surface)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Wrapping Color Swatches */}
            <div>
              <p className="text-xs font-medium vexa-text-muted mb-2">Wrapping / Accent Color</p>
              <div className="flex flex-wrap gap-2">
                {WRAP_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setSelectedColor(c.hex)}
                    aria-label={c.label}
                    title={c.label}
                    className={`h-8 w-8 rounded-full border-2 cursor-pointer transition-transform ${
                      selectedColor === c.hex ? 'border-[#F7F1FA] scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            {/* Sender Name & Sealed Fan Letter */}
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-xs font-medium vexa-text-muted mb-1">
                  Your Display Name / Nickname
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Enter your fan nickname"
                  className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs focus:border-[#D9B978] focus:outline-none"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium vexa-text-muted">
                    Fan Letter (Locked until Dec 31 Reveal)
                  </label>
                  <span className="font-mono text-[10px] vexa-text-muted tabular-nums">
                    {letterText.length}/300
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={letterText}
                  onChange={(e) => setLetterText(e.target.value)}
                  placeholder={`Write a heartfelt winter wish for ${artist.name}…`}
                  className="w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] p-3 text-xs focus:border-[#D9B978] focus:outline-none resize-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#E88DAF]">
                <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Awards +3 Hearts &amp; +25 XP</span>
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="h-10 rounded-xl border border-[var(--vexa-border)] px-4 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#D9B978] px-5 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{submitting ? 'Hanging…' : 'Hang on 3D Tree ✨'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Locked / Unlocked Letter Reader Modal */}
      {activeOrnament && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-[#0A0712]/82 p-4"
          onClick={() => setActiveOrnament(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Tree Ornament Letter"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="vexa-panel-gold w-full max-w-md rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="h-11 w-11 rounded-xl flex items-center justify-center text-2xl border border-[#D9B978]/50"
                  style={{ backgroundColor: `${activeOrnament.color_hex}28` }}
                >
                  {ORNAMENT_MAP[activeOrnament.ornament_type]?.emoji || '🎁'}
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#D9B978]">
                    {ORNAMENT_MAP[activeOrnament.ornament_type]?.name || 'Holiday Gift'}
                  </p>
                  <p className="text-xs vexa-text-muted">
                    From: <strong className="text-[var(--vexa-text)]">{activeOrnament.sender_name}</strong>
                    {' · '}
                    Placed on {new Date(activeOrnament.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveOrnament(null)}
                className="h-8 w-8 rounded-lg border border-[var(--vexa-border)] flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {canReadLetter ? (
              <div className="rounded-xl bg-[var(--vexa-surface)] border border-[#D9B978]/35 p-4 space-y-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                  <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Unlocked Holiday Letter</span>
                </p>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                  {activeOrnament.letter_text}
                </p>
              </div>
            ) : (
              <div className="relative rounded-xl bg-[#1C1428] border border-[#D9B978]/50 p-5 overflow-hidden text-center space-y-2.5">
                {/* Blurred placeholder message — never exposes the actual secret text */}
                <p
                  aria-hidden="true"
                  className="select-none blur-[6px] text-sm text-white/40 pointer-events-none leading-relaxed"
                >
                  Wishing you warmth, laughter, and shining milestones across every stage this winter season.
                </p>
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#140E20]/70 px-4 space-y-1.5">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D9B978]/70 bg-[#D9B978]/15 text-[#EFD69F]">
                    <Lock className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="font-display text-lg sm:text-xl font-semibold text-[#EFD69F]">
                    🔒 Sealed Fan Letter — Unlocks on Dec 31st!
                  </p>
                  <p className="text-[11px] text-[#E9E3DC]/75">
                    Every letter stays hidden until the holiday reveal on {artist.name}&apos;s tree.
                  </p>
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleShareTree()}
                className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#D9B978]/50 text-xs font-semibold text-[#EFD69F] hover:bg-[#D9B978] hover:text-[#17121F] cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rally Fandom</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveOrnament(null)}
                className="flex-1 h-10 rounded-xl border border-[var(--vexa-border)] text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
