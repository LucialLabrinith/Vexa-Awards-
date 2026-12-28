import * as THREE from 'three';
import type { OrnamentTypeId } from '../catalog/treeOrnaments';

/**
 * Generates a soft radial glow texture for snow particles, light flares, and sparkles.
 */
export function createSoftGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,245,220,0.75)');
    grad.addColorStop(0.7, 'rgba(255,235,190,0.2)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a 5-point extruded star geometry for gold star ornaments & the VEXA Star Topper.
 */
export function createStarGeometry(
  outerRadius = 0.22,
  innerRadius = 0.095,
  depth = 0.08
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const spikes = 5;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.35,
    bevelSize: outerRadius * 0.08,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * Maps cylindrical-conical (angle_deg, height_pct) onto exact 3D tree surface coordinates
 * so ornaments orbit realistically around the tree's evergreen silhouette.
 */
export function treeCoordToPosition(
  angleDeg: number,
  heightPct: number,
  isTopper = false
): THREE.Vector3 {
  if (isTopper || heightPct >= 94) {
    return new THREE.Vector3(0, 4.78, 0);
  }
  const minY = 0.88;
  const maxY = 4.18;
  const t = THREE.MathUtils.clamp((heightPct - 10) / 80, 0, 1);
  const y = THREE.MathUtils.lerp(minY, maxY, t);
  // Match tiered spruce radius contour with slight outward overhang
  const baseRadius = THREE.MathUtils.lerp(1.88, 0.34, t);
  const tierRipple = 0.08 * Math.sin(t * Math.PI * 6);
  const radius = Math.max(0.32, baseRadius + tierRipple);
  const rad = THREE.MathUtils.degToRad(angleDeg);
  return new THREE.Vector3(Math.cos(rad) * radius, y, Math.sin(rad) * radius);
}

/**
 * Builds a distinct multi-part composite 3D THREE.Group for every one of the
 * 14 FREE Basic Ornaments & 6 Premium Luxury Tree Items.
 */
export function buildOrnamentGroup(
  type: OrnamentTypeId,
  colorHex: string,
  isPremium: boolean
): THREE.Group {
  const group = new THREE.Group();
  const baseColor = new THREE.Color(colorHex || '#D9B978');
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6c373,
    metalness: 0.92,
    roughness: 0.2,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4ee,
    metalness: 0.88,
    roughness: 0.22,
  });
  const mainGlossMat = new THREE.MeshPhysicalMaterial({
    color: baseColor,
    metalness: isPremium ? 0.55 : 0.25,
    roughness: isPremium ? 0.14 : 0.24,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    emissive: isPremium ? baseColor.clone().multiplyScalar(0.35) : new THREE.Color(0x000000),
    emissiveIntensity: isPremium ? 0.65 : 0,
  });
  const matteWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fb,
    roughness: 0.78,
    metalness: 0.04,
  });

  // Hanging wire loop (except toppers)
  if (type !== 'fireworks_halo_topper') {
    const hook = new THREE.Mesh(
      new THREE.TorusGeometry(0.042, 0.008, 8, 16),
      goldMat
    );
    hook.position.set(0, 0.21, 0);
    group.add(hook);
  }

  switch (type) {
    case 'red_bauble': {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.145, 22, 18), mainGlossMat);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.06, 14), goldMat);
      cap.position.y = 0.145;
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.143, 0.012, 8, 24),
        goldMat
      );
      band.rotation.x = Math.PI / 2;
      group.add(ball, cap, band);
      break;
    }

    case 'gold_star': {
      const star = new THREE.Mesh(createStarGeometry(0.17, 0.075, 0.05), mainGlossMat);
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 12), goldMat);
      group.add(star, core);
      break;
    }

    case 'mint_candy_cane': {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.15, 0),
        new THREE.Vector3(0, 0.06, 0),
        new THREE.Vector3(0.04, 0.15, 0),
        new THREE.Vector3(0.11, 0.13, 0),
        new THREE.Vector3(0.12, 0.06, 0),
      ]);
      const cane = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.032, 10, false), matteWhiteMat);
      const stripe1 = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.01, 6, 12), mainGlossMat);
      stripe1.position.set(0, -0.07, 0);
      stripe1.rotation.x = Math.PI / 2 + 0.35;
      const stripe2 = stripe1.clone();
      stripe2.position.set(0, 0.01, 0);
      const stripe3 = stripe1.clone();
      stripe3.position.set(0.045, 0.145, 0);
      stripe3.rotation.set(0.2, 0.2, 0.9);
      group.add(cane, stripe1, stripe2, stripe3);
      break;
    }

    case 'mini_gift_box': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), mainGlossMat);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.24), mainGlossMat);
      lid.position.y = 0.095;
      const ribbonA = new THREE.Mesh(new THREE.BoxGeometry(0.235, 0.235, 0.045), goldMat);
      const ribbonB = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.235, 0.235), goldMat);
      const bowL = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 8, 16), goldMat);
      bowL.position.set(-0.042, 0.145, 0);
      bowL.rotation.y = Math.PI / 3;
      const bowR = bowL.clone();
      bowR.position.set(0.042, 0.145, 0);
      bowR.rotation.y = -Math.PI / 3;
      group.add(box, lid, ribbonA, ribbonB, bowL, bowR);
      break;
    }

    case 'snowman_charm': {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 14), matteWhiteMat);
      body.position.y = -0.05;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.08, 18, 14), matteWhiteMat);
      head.position.y = 0.105;
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.018, 8, 16), mainGlossMat);
      scarf.position.y = 0.042;
      scarf.rotation.x = Math.PI / 2;
      const hatMat = new THREE.MeshStandardMaterial({ color: 0x1b1525, roughness: 0.65 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.016, 16), hatMat);
      brim.position.y = 0.175;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.09, 16), hatMat);
      top.position.y = 0.22;
      const nose = new THREE.Mesh(
        new THREE.ConeGeometry(0.016, 0.065, 8),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 })
      );
      nose.position.set(0, 0.105, 0.095);
      nose.rotation.x = Math.PI / 2;
      group.add(body, head, scarf, brim, top, nose);
      break;
    }

    case 'gingerbread_cookie': {
      const doughMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        roughness: 0.85,
        metalness: 0.02,
      });
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.048, 18), doughMat);
      torso.rotation.x = Math.PI / 2;
      torso.scale.set(1, 1, 1.35);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.048, 16), doughMat);
      head.rotation.x = Math.PI / 2;
      head.position.y = 0.11;
      const btn1 = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), matteWhiteMat);
      btn1.position.set(0, 0.02, 0.032);
      const btn2 = btn1.clone();
      btn2.position.set(0, -0.035, 0.032);
      const arms = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.19, 4, 8), doughMat);
      arms.rotation.z = Math.PI / 2;
      arms.position.y = 0.02;
      group.add(torso, head, arms, btn1, btn2);
      break;
    }

    case 'silver_bell': {
      const bellPoints = [
        new THREE.Vector2(0.03, 0.14),
        new THREE.Vector2(0.065, 0.1),
        new THREE.Vector2(0.085, 0.0),
        new THREE.Vector2(0.14, -0.1),
        new THREE.Vector2(0.155, -0.12),
      ];
      const bell = new THREE.Mesh(new THREE.LatheGeometry(bellPoints, 20), silverMat);
      bell.material.side = THREE.DoubleSide;
      const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), goldMat);
      clapper.position.y = -0.12;
      const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.015, 8, 14), mainGlossMat);
      ribbon.position.y = 0.145;
      group.add(bell, clapper, ribbon);
      break;
    }

    case 'cozy_stocking': {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.16, 6, 14), mainGlossMat);
      leg.position.set(-0.02, 0.02, 0);
      const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.11, 6, 14), mainGlossMat);
      foot.position.set(0.055, -0.09, 0);
      foot.rotation.z = Math.PI / 2.2;
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.065, 16), matteWhiteMat);
      cuff.position.set(-0.02, 0.135, 0);
      group.add(leg, foot, cuff);
      break;
    }

    case 'snowflake_crystal': {
      const cryMat = new THREE.MeshPhysicalMaterial({
        color: baseColor,
        roughness: 0.08,
        metalness: 0.25,
        clearcoat: 1,
        emissive: baseColor.clone().multiplyScalar(0.35),
        emissiveIntensity: 0.6,
      });
      for (let i = 0; i < 3; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 0.028), cryMat);
        bar.rotation.z = (i * Math.PI) / 3;
        group.add(bar);
      }
      const centerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), cryMat);
      group.add(centerGem);
      break;
    }

    case 'pine_cone': {
      const coneMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        roughness: 0.9,
        metalness: 0.05,
      });
      for (let i = 0; i < 4; i++) {
        const r = THREE.MathUtils.lerp(0.115, 0.05, i / 3);
        const tier = new THREE.Mesh(new THREE.ConeGeometry(r, 0.095, 7), coneMat);
        tier.position.y = -0.08 + i * 0.065;
        tier.rotation.y = i * 0.45;
        group.add(tier);
      }
      const snowTip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), matteWhiteMat);
      snowTip.position.y = 0.145;
      snowTip.scale.set(1.2, 0.6, 1.2);
      group.add(snowTip);
      break;
    }

    case 'ribbon_bow': {
      const loopL = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.026, 10, 20), mainGlossMat);
      loopL.position.set(-0.08, 0.04, 0);
      loopL.scale.set(1.15, 0.78, 0.7);
      const loopR = loopL.clone();
      loopR.position.set(0.08, 0.04, 0);
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), goldMat);
      knot.position.set(0, 0.04, 0.01);
      const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.16, 0.018), mainGlossMat);
      tailL.position.set(-0.05, -0.085, 0);
      tailL.rotation.z = 0.3;
      const tailR = tailL.clone();
      tailR.position.set(0.05, -0.085, 0);
      tailR.rotation.z = -0.3;
      group.add(loopL, loopR, knot, tailL, tailR);
      break;
    }

    case 'angel_wing': {
      const wingMat = new THREE.MeshPhysicalMaterial({
        color: baseColor,
        roughness: 0.28,
        metalness: 0.18,
        clearcoat: 0.7,
      });
      for (let i = 0; i < 3; i++) {
        const feather = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.036 - i * 0.005, 0.18 - i * 0.035, 5, 10),
          wingMat
        );
        feather.position.set(0.04 * i - 0.04, 0.02 - i * 0.04, 0);
        feather.rotation.z = -0.45 - i * 0.22;
        group.add(feather);
      }
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.009, 8, 16), goldMat);
      halo.position.set(0, 0.14, 0);
      halo.rotation.x = Math.PI / 2;
      group.add(halo);
      break;
    }

    case 'cozy_mitten': {
      const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.11, 6, 14), mainGlossMat);
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.075, 4, 10), mainGlossMat);
      thumb.position.set(0.09, 0.0, 0);
      thumb.rotation.z = -0.55;
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.06, 16), matteWhiteMat);
      cuff.position.y = 0.11;
      group.add(palm, thumb, cuff);
      break;
    }

    case 'paper_wish_lantern': {
      const lanternGlowMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: 0.9,
        roughness: 0.4,
      });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.22, 12), lanternGlowMat);
      const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.1, 0.03, 12), goldMat);
      capTop.position.y = 0.115;
      const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.03, 12), goldMat);
      capBot.position.y = -0.115;
      const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.085, 8), mainGlossMat);
      tassel.position.y = -0.16;
      tassel.rotation.x = Math.PI;
      group.add(body, capTop, capBot, tassel);
      break;
    }

    case 'diamond_crown_box': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.22), mainGlossMat);
      box.position.y = -0.04;
      const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.016, 8, 18), goldMat);
      crownRing.position.y = 0.065;
      crownRing.rotation.x = Math.PI / 2;
      const diamondMat = new THREE.MeshPhysicalMaterial({
        color: 0xe6f6ff,
        roughness: 0.05,
        metalness: 0.15,
        clearcoat: 1,
        emissive: 0x7dd3fc,
        emissiveIntensity: 0.55,
      });
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const prong = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.08, 6), goldMat);
        prong.position.set(Math.cos(a) * 0.07, 0.11, Math.sin(a) * 0.07);
        group.add(prong);
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), diamondMat);
      gem.position.y = 0.135;
      group.add(box, crownRing, gem);
      break;
    }

    case 'shooting_star': {
      const star = new THREE.Mesh(createStarGeometry(0.15, 0.068, 0.05), goldMat);
      star.position.set(0.06, 0.04, 0);
      const trailMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: 1.15,
        transparent: true,
        opacity: 0.85,
      });
      const trail1 = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 8), trailMat);
      trail1.position.set(-0.08, -0.02, 0);
      trail1.rotation.z = Math.PI / 2.25;
      const trail2 = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), trailMat);
      trail2.position.set(-0.22, -0.05, 0);
      group.add(star, trail1, trail2);
      break;
    }

    case 'vexa_trophy': {
      const cupPoints = [
        new THREE.Vector2(0.0, -0.14),
        new THREE.Vector2(0.075, -0.14),
        new THREE.Vector2(0.06, -0.08),
        new THREE.Vector2(0.028, -0.04),
        new THREE.Vector2(0.085, 0.05),
        new THREE.Vector2(0.105, 0.14),
      ];
      const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPoints, 20), goldMat);
      const handleL = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.011, 6, 14), goldMat);
      handleL.position.set(-0.095, 0.08, 0);
      const handleR = handleL.clone();
      handleR.position.set(0.095, 0.08, 0);
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), mainGlossMat);
      crest.position.set(0, 0.1, 0.07);
      group.add(cup, handleL, handleR, crest);
      break;
    }

    case 'neon_lightstick': {
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.038, 0.19, 14),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3, metalness: 0.2 })
      );
      handle.position.y = -0.06;
      const neonMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: 1.5,
        roughness: 0.1,
      });
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 14), neonMat);
      globe.position.y = 0.095;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.014, 8, 22), goldMat);
      ring.position.y = 0.095;
      ring.rotation.x = Math.PI / 3;
      group.add(handle, globe, ring);
      break;
    }

    case 'royal_velvet_chest': {
      const velvetMat = new THREE.MeshPhysicalMaterial({
        color: baseColor,
        roughness: 0.85,
        sheen: 1.0,
        sheenColor: new THREE.Color('#E88DAF'),
        metalness: 0.08,
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.2), velvetMat);
      body.position.y = -0.02;
      const archLid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 0.28, 16, 1, false, 0, Math.PI),
        velvetMat
      );
      archLid.rotation.z = Math.PI / 2;
      archLid.rotation.x = -Math.PI / 2;
      archLid.position.y = 0.06;
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 0.03), goldMat);
      clasp.position.set(0, 0.04, 0.11);
      const bandL = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.21, 0.215), goldMat);
      bandL.position.set(-0.085, 0.01, 0);
      const bandR = bandL.clone();
      bandR.position.set(0.085, 0.01, 0);
      group.add(body, archLid, clasp, bandL, bandR);
      break;
    }

    case 'fireworks_halo_topper': {
      const haloMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.2,
        metalness: 0.85,
        roughness: 0.15,
      });
      const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.024, 12, 36), haloMat);
      haloRing.rotation.x = Math.PI / 2.2;
      const innerHalo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.016, 10, 28), mainGlossMat);
      innerHalo.rotation.x = -Math.PI / 2.4;
      group.add(haloRing, innerHalo);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), haloMat);
        spark.position.set(Math.cos(a) * 0.56, Math.sin(a * 2) * 0.08, Math.sin(a) * 0.56);
        group.add(spark);
      }
      break;
    }

    default: {
      const fallback = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), mainGlossMat);
      group.add(fallback);
    }
  }

  return group;
}
