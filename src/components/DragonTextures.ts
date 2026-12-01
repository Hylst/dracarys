import * as THREE from 'three';

export type DragonVariant = 'obsidienne' | 'embrase' | 'givre' | 'verdoyant' | 'aurore';

const palettes: Record<DragonVariant, {
  base: string;
  scale: string;
  scale2: string;
  scale3: string;
  scaleEdge: string;
  belly: string;
  bellyShade: string;
  emissive: string;
  emissiveIntensity: number;
  ambient: string;
  membrane: string;
  membraneVeins: string;
}> = {
  obsidienne: {
    base: '#0e0c14',
    scale: '#1f1b2e',
    scale2: '#352d4a',
    scale3: '#080610',
    scaleEdge: '#4a3e62',
    belly: '#b8a890',
    bellyShade: '#6f5d48',
    emissive: '#ff7438',
    emissiveIntensity: 1.1,
    ambient: '#ff8c5c',
    membrane: '#2a1f35',
    membraneVeins: '#6a3a4a',
  },
  embrase: {
    base: '#3c0808',
    scale: '#7a1418',
    scale2: '#c93820',
    scale3: '#280505',
    scaleEdge: '#e95838',
    belly: '#d4b88a',
    bellyShade: '#8a6840',
    emissive: '#ff8420',
    emissiveIntensity: 1.4,
    ambient: '#ffb347',
    membrane: '#5a1a1a',
    membraneVeins: '#c8442a',
  },
  givre: {
    base: '#a8cbdc',
    scale: '#7aa8c8',
    scale2: '#d8eeff',
    scale3: '#8eb6cf',
    scaleEdge: '#f0f8ff',
    belly: '#f0f6fa',
    bellyShade: '#a8c0d0',
    emissive: '#5edcff',
    emissiveIntensity: 1.2,
    ambient: '#b8e8ff',
    membrane: '#7ea4bc',
    membraneVeins: '#c8e4f4',
  },
  verdoyant: {
    base: '#0a1a10',
    scale: '#143820',
    scale2: '#256838',
    scale3: '#050d08',
    scaleEdge: '#3a8a48',
    belly: '#c4b890',
    bellyShade: '#7a6a48',
    emissive: '#5eff8c',
    emissiveIntensity: 0.9,
    ambient: '#a0ffc0',
    membrane: '#1a3020',
    membraneVeins: '#4a7a4a',
  },
  aurore: {
    base: '#180a26',
    scale: '#4a2270',
    scale2: '#b8408a',
    scale3: '#0c0518',
    scaleEdge: '#e070b0',
    belly: '#f0d8c8',
    bellyShade: '#9a7a68',
    emissive: '#ff9450',
    emissiveIntensity: 1.15,
    ambient: '#ffcc99',
    membrane: '#3a1a48',
    membraneVeins: '#a04880',
  },
};

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n>>16)&255, (n>>8)&255, n&255];
}

// ─── Scale texture with full anatomical detail ───
function paintScaleTexture(variant: DragonVariant, size = 2048) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const pal = palettes[variant];

  // Deep base
  ctx.fillStyle = pal.base;
  ctx.fillRect(0,0,size,size);

  const baseRgb = hexToRgb(pal.base);

  // Organic skin grain (multi-octave noise)
  const grain = ctx.createImageData(size, size);
  for (let i = 0; i < grain.data.length; i+=4) {
    const n1 = (Math.random()*30)|0;
    const n2 = (Math.random()*15)|0;
    const n = n1 + n2;
    grain.data[i] = Math.min(255, Math.max(0, baseRgb[0] + n - 12));
    grain.data[i+1] = Math.min(255, Math.max(0, baseRgb[1] + n - 12));
    grain.data[i+2] = Math.min(255, Math.max(0, baseRgb[2] + n - 12));
    grain.data[i+3] = 255;
  }
  ctx.putImageData(grain, 0, 0);

  // Scale grid : overlapping reptilian pattern
  const scaleW = 46;
  const scaleH = 34;
  const rows = Math.ceil(size / scaleH) + 3;
  const cols = Math.ceil(size / scaleW) + 3;

  for (let y = -2; y < rows; y++) {
    const yPos = y * scaleH;
    const offset = (y % 2) * (scaleW/2);

    for (let x = -2; x < cols; x++) {
      const cx = x * scaleW + offset;
      // Slight per-scale variation
      const sizeVar = 0.92 + Math.random() * 0.16;
      const w = scaleW * sizeVar;
      const h = scaleH * sizeVar;

      ctx.save();
      ctx.translate(cx, yPos);

      // Deep shadow under scale
      ctx.beginPath();
      ctx.moveTo(0, 9);
      ctx.bezierCurveTo(w*0.25, -h*0.48, w*0.75, -h*0.48, w, 9);
      ctx.bezierCurveTo(w*0.72, h*0.32, w*0.28, h*0.32, 0, 9);
      ctx.closePath();
      ctx.fillStyle = 'rgba(0,0,0,0.40)';
      ctx.fill();

      // Scale body : radial gradient for depth
      ctx.beginPath();
      ctx.moveTo(4, 5);
      ctx.bezierCurveTo(w*0.25, -h*0.55, w*0.75, -h*0.55, w-4, 5);
      ctx.bezierCurveTo(w*0.62, h*0.20, w*0.38, h*0.20, 4, 5);
      ctx.closePath();

      const grad = ctx.createRadialGradient(w*0.5, -h*0.1, 2, w*0.5, h*0.05, w*0.6);
      grad.addColorStop(0, pal.scale2);
      grad.addColorStop(0.35, pal.scale);
      grad.addColorStop(0.85, pal.scale3);
      grad.addColorStop(1, pal.base);
      ctx.fillStyle = grad;
      ctx.fill();

      // Top edge highlight (specular)
      ctx.strokeStyle = pal.scaleEdge;
      ctx.lineWidth = 1.3;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(7, 2);
      ctx.bezierCurveTo(w*0.28, -h*0.48, w*0.72, -h*0.48, w-7, 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Central keel ridge : main spine of the scale
      ctx.strokeStyle = 'rgba(0,0,0,0.32)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(w/2, -h*0.40);
      ctx.lineTo(w/2, h*0.08);
      ctx.stroke();

      // Keel highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(w/2 - 1, -h*0.38);
      ctx.lineTo(w/2 - 1, h*0.05);
      ctx.stroke();

      // Micro-bumps and pores (random)
      if (Math.random() > 0.5) {
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        for (let k = 0; k < 3; k++) {
          const px = w * (0.25 + Math.random() * 0.5);
          const py = -h * 0.2 + Math.random() * h * 0.3;
          ctx.beginPath();
          ctx.arc(px, py, 0.5 + Math.random() * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Wear / cracks
      if (Math.random() > 0.85) {
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(w*0.3 + Math.random()*w*0.4, -h*0.15);
        ctx.lineTo(w*0.3 + Math.random()*w*0.4, h*0.08);
        ctx.stroke();
      }

      // Iridescence flecks (rare)
      if (Math.random() > 0.93) {
        ctx.fillStyle = pal.scaleEdge;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(w*(0.3 + Math.random()*0.4), -h*0.1 + Math.random()*h*0.2, 1.5, 0, Math.PI*2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }
  }

  // Vignette : deeper edges
  const vgrad = ctx.createRadialGradient(size/2, size/2, size*0.22, size/2, size/2, size*0.75);
  vgrad.addColorStop(0, 'rgba(0,0,0,0)');
  vgrad.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = vgrad;
  ctx.fillRect(0,0,size,size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 3.5);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.needsUpdate = true;
  return texture;
}

// ─── Normal map matching the scales ───
function paintScaleNormal(size = 2048) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#8080ff';
  ctx.fillRect(0,0,size,size);

  const scaleW = 46;
  const scaleH = 34;
  const rows = Math.ceil(size / scaleH) + 3;
  const cols = Math.ceil(size / scaleW) + 3;

  for (let y = -2; y < rows; y++) {
    const yPos = y * scaleH;
    const offset = (y % 2) * (scaleW/2);
    for (let x = -2; x < cols; x++) {
      const cx = x * scaleW + offset;
      ctx.save();
      ctx.translate(cx, yPos);

      // Scale bump
      const grad = ctx.createRadialGradient(scaleW*0.5, -scaleH*0.15, 2, scaleW*0.5, scaleH*0.05, scaleW*0.55);
      grad.addColorStop(0, '#b0b0ff');     // Top highlight (Z+)
      grad.addColorStop(0.4, '#9090ff');
      grad.addColorStop(0.85, '#7070dd');
      grad.addColorStop(1, '#5050aa');     // Edges (Z-)
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(4, 5);
      ctx.bezierCurveTo(scaleW*0.25, -scaleH*0.55, scaleW*0.75, -scaleH*0.55, scaleW-4, 5);
      ctx.bezierCurveTo(scaleW*0.62, scaleH*0.20, scaleW*0.38, scaleH*0.20, 4, 5);
      ctx.fill();

      // Keel ridge stronger
      ctx.strokeStyle = '#a8a8ff';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(scaleW/2, -scaleH*0.38);
      ctx.lineTo(scaleW/2, scaleH*0.05);
      ctx.stroke();

      ctx.restore();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 3.5);
  texture.needsUpdate = true;
  return texture;
}

// ─── Roughness map ───
function paintScaleRoughness(size = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#888';
  ctx.fillRect(0,0,size,size);

  // Noise
  const grain = ctx.createImageData(size, size);
  for (let i = 0; i < grain.data.length; i+=4) {
    const v = 110 + (Math.random()*70)|0;
    grain.data[i] = grain.data[i+1] = grain.data[i+2] = v;
    grain.data[i+3] = 255;
  }
  ctx.putImageData(grain, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 3.5);
  tex.needsUpdate = true;
  return tex;
}

// ─── Belly with anatomical plates ───
function paintBellyTexture(variant: DragonVariant, size = 2048) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const pal = palettes[variant];

  // Base belly color with gradient (lighter center)
  const bgGrad = ctx.createLinearGradient(0, 0, size, 0);
  bgGrad.addColorStop(0, pal.bellyShade);
  bgGrad.addColorStop(0.5, pal.belly);
  bgGrad.addColorStop(1, pal.bellyShade);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0,0,size,size);

  // Grain
  const grain = ctx.createImageData(size, size);
  const bRgb = hexToRgb(pal.belly);
  for (let i = 0; i < grain.data.length; i+=4) {
    const n = (Math.random()*20)|0;
    grain.data[i] = Math.min(255, bRgb[0] + n - 8);
    grain.data[i+1] = Math.min(255, bRgb[1] + n - 8);
    grain.data[i+2] = Math.min(255, bRgb[2] + n - 8);
    grain.data[i+3] = 80;
  }
  // composite over
  const overlayCanvas = document.createElement('canvas');
  overlayCanvas.width = overlayCanvas.height = size;
  overlayCanvas.getContext('2d')!.putImageData(grain, 0, 0);
  ctx.globalAlpha = 0.4;
  ctx.drawImage(overlayCanvas, 0, 0);
  ctx.globalAlpha = 1;

  // Plating segments : wider belly scales
  const plateH = 56;
  for (let y = 30; y < size; y += plateH) {
    // Shadow under each plate
    ctx.fillStyle = 'rgba(40,28,18,0.28)';
    ctx.beginPath();
    ctx.moveTo(0, y + 8);
    ctx.bezierCurveTo(size*0.33, y-12, size*0.66, y+10, size, y + 8);
    ctx.lineTo(size, y + plateH + 4);
    ctx.lineTo(0, y + plateH + 4);
    ctx.closePath();
    ctx.fill();

    // Plate top edge bright
    const lineGrad = ctx.createLinearGradient(0, y - 4, 0, y + 6);
    lineGrad.addColorStop(0, 'rgba(255,240,220,0.6)');
    lineGrad.addColorStop(1, 'rgba(255,240,220,0)');
    ctx.fillStyle = lineGrad;
    ctx.beginPath();
    ctx.moveTo(0, y - 3);
    ctx.bezierCurveTo(size*0.33, y - 15, size*0.66, y + 7, size, y - 3);
    ctx.lineTo(size, y + 6);
    ctx.bezierCurveTo(size*0.66, y + 16, size*0.33, y - 6, 0, y + 6);
    ctx.closePath();
    ctx.fill();

    // Plate body subtle gradient
    const platGrad = ctx.createLinearGradient(0, y + 4, 0, y + plateH - 4);
    platGrad.addColorStop(0, pal.belly);
    platGrad.addColorStop(0.5, 'rgba(255,255,255,0.08)');
    platGrad.addColorStop(1, pal.bellyShade);
    ctx.fillStyle = platGrad;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(0, y + 6, size, plateH - 12);
    ctx.globalAlpha = 1;

    // Micro plate divisions (every plate has vertical sub-divisions)
    ctx.strokeStyle = 'rgba(60,40,25,0.20)';
    ctx.lineWidth = 0.8;
    const numSubs = 5;
    for (let s = 0; s < numSubs; s++) {
      const sx = (size / numSubs) * (s + 0.5);
      ctx.beginPath();
      ctx.moveTo(sx, y + 8);
      ctx.lineTo(sx, y + plateH - 4);
      ctx.stroke();
    }
  }

  // Side vignette so belly fades into scale areas
  const vgrad = ctx.createLinearGradient(0, 0, size, 0);
  vgrad.addColorStop(0, 'rgba(20,12,8,0.45)');
  vgrad.addColorStop(0.18, 'rgba(20,12,8,0)');
  vgrad.addColorStop(0.82, 'rgba(20,12,8,0)');
  vgrad.addColorStop(1, 'rgba(20,12,8,0.45)');
  ctx.fillStyle = vgrad;
  ctx.fillRect(0,0,size,size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.6, 3.0);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

// ─── Wing membrane with veins ───
function paintMembraneTexture(variant: DragonVariant, size = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const pal = palettes[variant];

  // Base
  const bgGrad = ctx.createRadialGradient(size/2, size/2, 50, size/2, size/2, size*0.7);
  bgGrad.addColorStop(0, pal.membrane);
  bgGrad.addColorStop(1, pal.base);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0,0,size,size);

  // Grain
  ctx.globalAlpha = 0.3;
  const grain = ctx.createImageData(size, size);
  const mRgb = hexToRgb(pal.membrane);
  for (let i = 0; i < grain.data.length; i+=4) {
    const n = (Math.random()*22)|0;
    grain.data[i] = Math.min(255, mRgb[0] + n - 10);
    grain.data[i+1] = Math.min(255, mRgb[1] + n - 10);
    grain.data[i+2] = Math.min(255, mRgb[2] + n - 10);
    grain.data[i+3] = 255;
  }
  const ovr = document.createElement('canvas');
  ovr.width = ovr.height = size;
  ovr.getContext('2d')!.putImageData(grain, 0, 0);
  ctx.drawImage(ovr, 0, 0);
  ctx.globalAlpha = 1;

  // Vein system : fractal branching
  ctx.strokeStyle = pal.membraneVeins;
  ctx.lineCap = 'round';

  const drawVein = (x: number, y: number, angle: number, length: number, width: number, depth: number) => {
    if (depth > 5 || length < 8) return;
    ctx.lineWidth = width;
    ctx.globalAlpha = 0.55 - depth * 0.06;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const segments = 5;
    let cx = x, cy = y;
    for (let i = 1; i <= segments; i++) {
      const t = i / segments;
      const a = angle + (Math.random() - 0.5) * 0.3;
      cx = x + Math.cos(a) * length * t;
      cy = y + Math.sin(a) * length * t;
      ctx.lineTo(cx, cy);
      // Branches
      if (Math.random() > 0.7 && depth < 4) {
        const branchAngle = angle + (Math.random() - 0.5) * 1.4;
        drawVein(cx, cy, branchAngle, length * 0.55, width * 0.6, depth + 1);
      }
    }
    ctx.stroke();
  };

  // Main veins from corners (simulating wing structure)
  for (let i = 0; i < 5; i++) {
    const sx = size * 0.1 + Math.random() * size * 0.15;
    const sy = size * 0.5 + (Math.random() - 0.5) * size * 0.6;
    const ang = (Math.random() - 0.5) * 0.6;
    drawVein(sx, sy, ang, size * 0.7, 3.5, 0);
  }
  // Few secondaries
  for (let i = 0; i < 8; i++) {
    const sx = Math.random() * size;
    const sy = Math.random() * size;
    drawVein(sx, sy, Math.random() * Math.PI * 2, size * 0.25, 1.5, 2);
  }
  ctx.globalAlpha = 1;

  // Translucency hotspots
  ctx.fillStyle = 'rgba(255,180,120,0.10)';
  for (let i = 0; i < 6; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    const r = 40 + Math.random() * 80;
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, 'rgba(255,180,120,0.18)');
    g.addColorStop(1, 'rgba(255,180,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(px - r, py - r, r * 2, r * 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

// ─── Horn / Bone texture ───
function paintHornTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Bone base gradient
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, '#3a2a1c');
  g.addColorStop(0.3, '#5a4530');
  g.addColorStop(0.7, '#a89072');
  g.addColorStop(1, '#e4d0b0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Grain
  const grain = ctx.createImageData(size, size);
  for (let i = 0; i < grain.data.length; i+=4) {
    const n = (Math.random() * 30)|0 - 15;
    grain.data[i] = Math.max(0, Math.min(255, 180 + n));
    grain.data[i+1] = Math.max(0, Math.min(255, 160 + n));
    grain.data[i+2] = Math.max(0, Math.min(255, 130 + n));
    grain.data[i+3] = 60;
  }
  const ovr = document.createElement('canvas');
  ovr.width = ovr.height = size;
  ovr.getContext('2d')!.putImageData(grain, 0, 0);
  ctx.globalAlpha = 0.5;
  ctx.drawImage(ovr, 0, 0);
  ctx.globalAlpha = 1;

  // Horizontal ridges (growth bands)
  ctx.strokeStyle = 'rgba(40,28,16,0.45)';
  for (let y = 0; y < size; y += 18 + Math.random() * 12) {
    ctx.lineWidth = 0.6 + Math.random() * 1.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 20) {
      ctx.lineTo(x, y + Math.sin(x * 0.04) * 2);
    }
    ctx.stroke();
    // highlight under ridge
    ctx.strokeStyle = 'rgba(255,235,200,0.30)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(0, y + 2);
    for (let x = 0; x <= size; x += 20) {
      ctx.lineTo(x, y + 2 + Math.sin(x * 0.04) * 2);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40,28,16,0.45)';
  }

  // Cracks
  for (let i = 0; i < 12; i++) {
    ctx.strokeStyle = `rgba(20,12,4,${0.4 + Math.random() * 0.4})`;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    const sx = Math.random() * size;
    const sy = Math.random() * size;
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (Math.random() - 0.5) * 80, sy + Math.random() * 60);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

// ─── Eye iris texture ───
function paintEyeTexture(variant: DragonVariant, size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const pal = palettes[variant];

  // Iris radial
  const g = ctx.createRadialGradient(size/2, size/2, 30, size/2, size/2, size/2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.15, pal.emissive);
  g.addColorStop(0.55, pal.scale2);
  g.addColorStop(1, pal.scale3);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Iris striations
  ctx.strokeStyle = pal.scale3;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(size/2 + Math.cos(a) * 40, size/2 + Math.sin(a) * 40);
    ctx.lineTo(size/2 + Math.cos(a) * (size/2 - 5), size/2 + Math.sin(a) * (size/2 - 5));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Vertical slit pupil (reptilian)
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(size/2, size/2, 22, size*0.35, 0, 0, Math.PI*2);
  ctx.fill();

  // Highlight
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(size*0.42, size*0.35, 14, 22, 0.4, 0, Math.PI*2);
  ctx.fill();

  // Smaller highlight
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(size*0.58, size*0.62, 6, 0, Math.PI*2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

let normalCache: THREE.Texture | null = null;
let roughnessCache: THREE.Texture | null = null;
let hornCache: THREE.Texture | null = null;

export function buildDragonMaterials(variant: DragonVariant) {
  const pal = palettes[variant];
  const map = paintScaleTexture(variant);
  if (!normalCache) normalCache = paintScaleNormal();
  if (!roughnessCache) roughnessCache = paintScaleRoughness();
  if (!hornCache) hornCache = paintHornTexture();

  const normalMap = normalCache.clone();
  normalMap.repeat.copy(map.repeat);
  normalMap.needsUpdate = true;

  const roughnessMap = roughnessCache.clone();
  roughnessMap.repeat.copy(map.repeat);
  roughnessMap.needsUpdate = true;

  const bellyMap = paintBellyTexture(variant);
  const membraneMap = paintMembraneTexture(variant);
  const eyeMap = paintEyeTexture(variant);

  const scaleMaterial = new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap,
    roughness: 0.62,
    metalness: 0.22,
    color: 0xffffff,
    envMapIntensity: 1.0,
  });

  const bellyMaterial = new THREE.MeshStandardMaterial({
    map: bellyMap,
    roughness: 0.72,
    metalness: 0.04,
  });

  const membraneMaterial = new THREE.MeshStandardMaterial({
    map: membraneMap,
    color: new THREE.Color('#ffffff'),
    roughness: 0.42,
    metalness: 0.0,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.94,
  });

  const hornMaterial = new THREE.MeshStandardMaterial({
    map: hornCache,
    color: '#e9ddd0',
    roughness: 0.55,
    metalness: 0.05,
  });

  const clawMaterial = new THREE.MeshStandardMaterial({
    color: '#1a1410',
    roughness: 0.28,
    metalness: 0.55,
  });

  const eyeMaterial = new THREE.MeshStandardMaterial({
    map: eyeMap,
    emissiveMap: eyeMap,
    emissive: new THREE.Color(pal.emissive),
    emissiveIntensity: pal.emissiveIntensity * 0.6,
    roughness: 0.05,
    metalness: 0.0,
  });

  const toothMaterial = new THREE.MeshStandardMaterial({
    color: '#f5ecd8',
    roughness: 0.30,
    metalness: 0.10,
  });

  return {
    palette: pal,
    scaleMaterial,
    bellyMaterial,
    membraneMaterial,
    hornMaterial,
    clawMaterial,
    eyeMaterial,
    toothMaterial,
    dispose: () => {
      map.dispose();
      bellyMap.dispose();
      membraneMap.dispose();
      eyeMap.dispose();
      scaleMaterial.dispose();
      bellyMaterial.dispose();
      membraneMaterial.dispose();
      hornMaterial.dispose();
      clawMaterial.dispose();
      eyeMaterial.dispose();
      toothMaterial.dispose();
    }
  };
}

export const dragonVariants: { id: DragonVariant; label: string; desc: string }[] = [
  { id: 'obsidienne', label: 'Titan cornu', desc: 'Massif, lent, cuirassé' },
  { id: 'embrase', label: 'Wyverne brasier', desc: 'Bipède, nerveuse, prédatrice' },
  { id: 'verdoyant', label: 'Drake sylvestre', desc: 'Quadrupède, terrestre, musclé' },
  { id: 'givre', label: 'Serpent boréal', desc: 'Long cou, longue queue, ondulant' },
  { id: 'aurore', label: 'Dragon-mirage', desc: 'Ailes immenses, vol plané' },
];
