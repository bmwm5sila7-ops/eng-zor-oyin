import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createWoodTexture(
  baseHex: string,
  grainHex: string,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle plank bands & organic wood grain fibers
  for (let i = 0; i < 420; i++) {
    const y = Math.random() * 512;
    const thickness = 0.6 + Math.random() * 2.2;
    ctx.strokeStyle = grainHex;
    ctx.globalAlpha = 0.08 + Math.random() * 0.16;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(0, y);
    const waveAmp = 2 + Math.random() * 6;
    const waveFreq = 0.01 + Math.random() * 0.015;
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * waveFreq + i) * waveAmp);
    }
    ctx.stroke();
  }

  // Subtle knots
  for (let k = 0; k < 4; k++) {
    const kx = 60 + Math.random() * 390;
    const ky = 60 + Math.random() * 390;
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = grainHex;
    ctx.beginPath();
    ctx.ellipse(kx, ky, 14, 5, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  return finalizeColorTexture(canvas, maxAnisotropy, repeatX, repeatY);
}

export function createParquetFloorTexture(
  toneA: string,
  toneB: string,
  grout: string,
  maxAnisotropy: number,
  repeat = 4
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, 512, 512);

  const plankW = 64;
  const plankH = 128;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 8; col++) {
      const x = col * plankW;
      const y = row * plankH + (col % 2 === 0 ? 0 : 24);
      ctx.fillStyle = (row + col) % 2 === 0 ? toneA : toneB;
      ctx.fillRect(x + 2, (y % 512) + 2, plankW - 4, plankH - 4);
      if (y + plankH > 512) {
        ctx.fillRect(x + 2, 2, plankW - 4, (y + plankH) % 512 - 4);
      }

      // Fine grain lines
      ctx.strokeStyle = grout;
      ctx.globalAlpha = 0.18;
      for (let g = 0; g < 6; g++) {
        const gx = x + 8 + g * 8;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, 512);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  return finalizeColorTexture(canvas, maxAnisotropy, repeat, repeat);
}

export function createPlasterWallTexture(
  baseHex: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Vertical subtle damask stripes
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = 0.08;
  for (let x = 0; x < 512; x += 64) {
    ctx.fillRect(x, 0, 28, 512);
  }

  // Plaster speckle
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#000000';
    ctx.globalAlpha = 0.025;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  ctx.globalAlpha = 1;
  return finalizeColorTexture(canvas, maxAnisotropy, 3, 2);
}

export function createRugTexture(
  primaryHex: string,
  borderHex: string,
  goldHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 512, 512);

  // Outer borders
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 36;
  ctx.strokeRect(24, 24, 464, 464);

  ctx.strokeStyle = goldHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, 416, 416);
  ctx.strokeRect(64, 64, 384, 384);

  // Center medallion diamond
  ctx.save();
  ctx.translate(256, 256);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = borderHex;
  ctx.fillRect(-85, -85, 170, 170);
  ctx.strokeStyle = goldHex;
  ctx.lineWidth = 5;
  ctx.strokeRect(-72, -72, 144, 144);
  ctx.restore();

  // Woven fiber grain
  ctx.globalAlpha = 0.08;
  for (let y = 0; y < 512; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? '#000000' : '#ffffff';
    ctx.fillRect(0, y, 512, 1);
  }
  ctx.globalAlpha = 1;

  return finalizeColorTexture(canvas, maxAnisotropy, 1, 1);
}

export function createPaintingTexture(
  variant: 'study' | 'workshop' | 'archive',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 384);

  if (variant === 'study') {
    const grad = ctx.createLinearGradient(0, 0, 0, 384);
    grad.addColorStop(0, '#1e2b3c');
    grad.addColorStop(0.55, '#6a4c3c');
    grad.addColorStop(1, '#1a1512');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 384);

    // Moon & mountains silhouette
    ctx.fillStyle = '#f2d399';
    ctx.beginPath();
    ctx.arc(370, 105, 42, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#251e1b';
    ctx.beginPath();
    ctx.moveTo(0, 384);
    ctx.lineTo(0, 260);
    ctx.lineTo(130, 180);
    ctx.lineTo(250, 240);
    ctx.lineTo(390, 165);
    ctx.lineTo(512, 245);
    ctx.lineTo(512, 384);
    ctx.closePath();
    ctx.fill();

    // Subtle brass inscription in bottom corner
    ctx.fillStyle = '#d9a962';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('ANNO  IV · VII', 28, 350);
  } else if (variant === 'workshop') {
    ctx.fillStyle = '#142636';
    ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = 'rgba(173, 216, 230, 0.25)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 384);
      ctx.stroke();
    }
    for (let y = 0; y < 384; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    // Blueprint gear schematic
    ctx.strokeStyle = '#d8edf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(200, 190, 75, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(325, 190, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f5d28b';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('MODEL 1894', 150, 335);
  } else {
    // Archive starry constellation triptych
    const grad = ctx.createRadialGradient(256, 190, 20, 256, 190, 280);
    grad.addColorStop(0, '#3a2232');
    grad.addColorStop(1, '#110d14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 384);

    ctx.strokeStyle = '#d9a962';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, 464, 336);

    // Constellation lines + 4 glowing rune numbers
    const pts = [
      [110, 190, '6'],
      [205, 135, '2'],
      [305, 220, '8'],
      [405, 150, '4'],
    ] as const;
    ctx.beginPath();
    pts.forEach(([px, py], idx) => {
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = 'rgba(217, 169, 98, 0.55)';
    ctx.stroke();

    pts.forEach(([px, py, label]) => {
      ctx.fillStyle = '#f6d696';
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = 'bold 32px Georgia, serif';
      ctx.fillText(label, px - 10, py + 44);
    });
  }

  return finalizeColorTexture(canvas, maxAnisotropy, 1, 1);
}

export function createClockDialTexture(
  hourNum: string,
  minuteNum: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#f2ead7';
  ctx.fillRect(0, 0, 512, 512);

  // Outer brass ring
  ctx.strokeStyle = '#3b2b1d';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(256, 256, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#201812';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 1; i <= 12; i++) {
    const angle = ((i - 3) * Math.PI) / 6;
    const rx = 256 + Math.cos(angle) * 182;
    const ry = 256 + Math.sin(angle) * 182;
    const str = String(i);
    if (str === hourNum || str === minuteNum) {
      ctx.fillStyle = '#9b2c2c';
      ctx.beginPath();
      ctx.arc(rx, ry, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f9f2e3';
    } else {
      ctx.fillStyle = '#201812';
    }
    ctx.fillText(str, rx, ry);
  }

  // Sub-label
  ctx.fillStyle = '#6c5844';
  ctx.font = '18px Georgia, serif';
  ctx.fillText(`${hourNum} : 0${minuteNum}`, 256, 330);

  return finalizeColorTexture(canvas, maxAnisotropy, 1, 1);
}

export function createDocumentTexture(
  title: string,
  lines: string[],
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#e7dac0';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#8b6f47';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 472, 472);

  ctx.fillStyle = '#2b1e14';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText(title, 44, 78);

  ctx.font = '22px Georgia, serif';
  lines.forEach((line, idx) => {
    ctx.fillText(line, 44, 134 + idx * 42);
  });

  return finalizeColorTexture(canvas, maxAnisotropy, 1, 1);
}
