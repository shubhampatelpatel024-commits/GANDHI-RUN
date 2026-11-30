import { CHARACTER_SPECS, CharacterVisualSpec } from './characters';
import { GameWorld, TrackEntity } from './types';

function project(z: number, width: number, height: number) {
  const horizonY = height * 0.27;
  const groundY = height * 0.80;
  const safeZ = Math.max(-0.2, z);
  const factor = 1 / (1 + safeZ * 3.35);
  const y = horizonY + (groundY - horizonY) * factor;
  const laneSpacing = Math.min(width * 0.22, 130) * factor;
  const roadHalfWidth = Math.min(width * 0.37, 235) * factor;
  return { y, factor, laneSpacing, roadHalfWidth, horizonY, groundY };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawForestBackdrop(ctx: CanvasRenderingContext2D, width: number, height: number, time: number) {
  const horizonY = height * 0.27;

  // Canopy sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 30);
  skyGrad.addColorStop(0, '#071912');
  skyGrad.addColorStop(0.55, '#103525');
  skyGrad.addColorStop(1, '#23583b');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, horizonY + 30);

  // Subtle golden sunbeams filtering through the canopy
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const beamX = width * (0.22 + i * 0.19) + Math.sin(time * 0.4 + i) * 14;
    const beamGrad = ctx.createLinearGradient(beamX, 0, beamX + 70, horizonY + 120);
    beamGrad.addColorStop(0, 'rgba(253, 230, 138, 0.10)');
    beamGrad.addColorStop(1, 'rgba(253, 230, 138, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(beamX - 25, 0);
    ctx.lineTo(beamX + 40, 0);
    ctx.lineTo(beamX + 130, horizonY + 140);
    ctx.lineTo(beamX - 10, horizonY + 140);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Distant misty ridge
  ctx.fillStyle = '#123826';
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 10);
  for (let x = 0; x <= width + 60; x += 60) {
    const hill = Math.sin(x * 0.012 + 1.2) * 16 + Math.cos(x * 0.028) * 9;
    ctx.lineTo(x, horizonY - 12 + hill);
  }
  ctx.lineTo(width, horizonY + 20);
  ctx.closePath();
  ctx.fill();

  // Forest floor
  const floorGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  floorGrad.addColorStop(0, '#133723');
  floorGrad.addColorStop(0.35, '#19452c');
  floorGrad.addColorStop(1, '#0c2416');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, horizonY, width, height - horizonY);
}

function drawTrail(ctx: CanvasRenderingContext2D, world: GameWorld, width: number, height: number) {
  const centerX = width * 0.5;
  const far = project(2.6, width, height);
  const near = project(-0.18, width, height);

  // Outer mossy stone border
  ctx.fillStyle = '#384639';
  ctx.beginPath();
  ctx.moveTo(centerX - far.roadHalfWidth * 1.12, far.y);
  ctx.lineTo(centerX + far.roadHalfWidth * 1.12, far.y);
  ctx.lineTo(centerX + near.roadHalfWidth * 1.12, near.y);
  ctx.lineTo(centerX - near.roadHalfWidth * 1.12, near.y);
  ctx.closePath();
  ctx.fill();

  // Main warm earth forest path
  const pathGrad = ctx.createLinearGradient(0, far.y, 0, near.y);
  pathGrad.addColorStop(0, '#3a2b1e');
  pathGrad.addColorStop(0.5, '#59402c');
  pathGrad.addColorStop(1, '#6b4c34');
  ctx.fillStyle = pathGrad;
  ctx.beginPath();
  ctx.moveTo(centerX - far.roadHalfWidth, far.y);
  ctx.lineTo(centerX + far.roadHalfWidth, far.y);
  ctx.lineTo(centerX + near.roadHalfWidth, near.y);
  ctx.lineTo(centerX - near.roadHalfWidth, near.y);
  ctx.closePath();
  ctx.fill();

  // Scrolling temple stone slabs & lane tracks
  const segCount = 12;
  const scroll = (world.distance * 1.6) % 1;
  for (let i = 0; i < segCount; i++) {
    const z1 = ((i + (1 - scroll)) / segCount) * 2.4;
    const z2 = z1 + 0.08;
    const p1 = project(z1, width, height);
    const p2 = project(z2, width, height);

    ctx.fillStyle = 'rgba(28, 20, 14, 0.24)';
    ctx.beginPath();
    ctx.moveTo(centerX - p2.roadHalfWidth * 0.96, p2.y);
    ctx.lineTo(centerX + p2.roadHalfWidth * 0.96, p2.y);
    ctx.lineTo(centerX + p1.roadHalfWidth * 0.96, p1.y);
    ctx.lineTo(centerX - p1.roadHalfWidth * 0.96, p1.y);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle lane dividers
  ctx.strokeStyle = 'rgba(255, 244, 214, 0.14)';
  ctx.lineWidth = 2;
  [-0.5, 0.5].forEach((laneEdge) => {
    const farX = centerX + laneEdge * far.laneSpacing * 2;
    const nearX = centerX + laneEdge * near.laneSpacing * 2;
    ctx.beginPath();
    ctx.moveTo(farX, far.y);
    ctx.lineTo(nearX, near.y);
    ctx.stroke();
  });

  // Horizon canopy mist
  const mistGrad = ctx.createLinearGradient(0, far.horizonY - 25, 0, far.horizonY + 35);
  mistGrad.addColorStop(0, 'rgba(35, 88, 59, 0)');
  mistGrad.addColorStop(0.5, 'rgba(187, 247, 208, 0.14)');
  mistGrad.addColorStop(1, 'rgba(35, 88, 59, 0)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, far.horizonY - 25, width, 60);
}

function drawTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  heightScale: number,
  variant: 0 | 1 | 2
) {
  const trunkW = Math.max(4, 26 * scale);
  const trunkH = Math.max(12, 130 * scale * heightScale);

  // Ground shadow
  ctx.fillStyle = 'rgba(6, 20, 12, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y, trunkW * 1.9, Math.max(2, trunkW * 0.45), 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = '#3b2618';
  ctx.fillRect(x - trunkW * 0.5, y - trunkH, trunkW, trunkH);

  // Layered pine / forest foliage
  const foliageColors = [
    ['#123d27', '#1a5234', '#266d46'],
    ['#0f3622', '#17492e', '#22613e'],
    ['#15422a', '#1f5a3a', '#2e784f'],
  ][variant];

  const layers = 3;
  for (let i = 0; i < layers; i++) {
    const layerY = y - trunkH * (0.45 + i * 0.27);
    const layerW = (84 - i * 16) * scale * heightScale;
    const layerH = (68 - i * 8) * scale * heightScale;
    ctx.fillStyle = foliageColors[i];
    ctx.beginPath();
    ctx.moveTo(x, layerY - layerH);
    ctx.lineTo(x + layerW, layerY);
    ctx.lineTo(x - layerW, layerY);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCoin(
  ctx: CanvasRenderingContext2D,
  entity: Extract<TrackEntity, { kind: 'COIN' }>,
  width: number,
  height: number,
  time: number
) {
  const centerX = width * 0.5;
  const p = project(entity.z, width, height);
  const x = centerX + entity.lane * p.laneSpacing;
  const bob = Math.sin(time * 5.5 + entity.id) * 5 * p.factor;
  const y = p.y - (32 + entity.yOffset * 58) * p.factor + bob;
  const radius = Math.max(4, 19 * p.factor);
  const spinWidth = Math.max(0.28, Math.abs(Math.cos(time * 4.2 + entity.id * 0.7)));

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, p.y - 2 * p.factor, radius * 0.85, radius * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer glow
  ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.32, 0, Math.PI * 2);
  ctx.fill();

  // Coin body
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(spinWidth, 1);

  const grad = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, radius * 0.1, 0, 0, radius);
  grad.addColorStop(0, '#FEF08A');
  grad.addColorStop(0.55, '#FBBF24');
  grad.addColorStop(1, '#B45309');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Inner embossed rim
  ctx.strokeStyle = '#FEF9C3';
  ctx.lineWidth = Math.max(1, 2 * p.factor);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  // Center temple mark
  ctx.fillStyle = '#92400E';
  ctx.fillRect(-radius * 0.12, -radius * 0.34, radius * 0.24, radius * 0.68);
  ctx.restore();
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  entity: Exclude<TrackEntity, { kind: 'COIN' }>,
  width: number,
  height: number
) {
  const centerX = width * 0.5;
  const p = project(entity.z, width, height);
  const x = centerX + entity.lane * p.laneSpacing;
  const laneW = Math.max(18, p.laneSpacing * 0.88);

  if (entity.kind === 'LOG') {
    const logH = Math.max(8, 32 * p.factor);
    const logY = p.y - logH;

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, p.y, laneW * 0.54, Math.max(3, 9 * p.factor), 0, 0, Math.PI * 2);
    ctx.fill();

    // Fallen mossy log
    const logGrad = ctx.createLinearGradient(0, logY, 0, p.y);
    logGrad.addColorStop(0, '#784e2d');
    logGrad.addColorStop(0.6, '#52341d');
    logGrad.addColorStop(1, '#362111');
    ctx.fillStyle = logGrad;
    drawRoundedRect(ctx, x - laneW * 0.5, logY, laneW, logH, 9 * p.factor);
    ctx.fill();

    // Bark grain & bright moss strip on top for high visibility
    ctx.fillStyle = '#4d7c0f';
    drawRoundedRect(ctx, x - laneW * 0.35, logY - 2 * p.factor, laneW * 0.45, Math.max(3, 8 * p.factor), 4 * p.factor);
    ctx.fill();

    // Log end ring
    ctx.fillStyle = '#a16c42';
    ctx.beginPath();
    ctx.ellipse(x + laneW * 0.46, logY + logH * 0.5, Math.max(2, 6 * p.factor), logH * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (entity.kind === 'BOULDER') {
    const rockW = laneW * 0.92;
    const rockH = Math.max(16, 86 * p.factor);
    const topY = p.y - rockH;

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x, p.y, rockW * 0.55, Math.max(4, 11 * p.factor), 0, 0, Math.PI * 2);
    ctx.fill();

    // Carved stone temple monolith / boulder
    const rockGrad = ctx.createLinearGradient(x - rockW * 0.5, topY, x + rockW * 0.5, p.y);
    rockGrad.addColorStop(0, '#788475');
    rockGrad.addColorStop(0.55, '#525d50');
    rockGrad.addColorStop(1, '#323a31');
    ctx.fillStyle = rockGrad;

    ctx.beginPath();
    ctx.moveTo(x - rockW * 0.46, p.y);
    ctx.lineTo(x - rockW * 0.38, topY + rockH * 0.16);
    ctx.lineTo(x - rockW * 0.12, topY);
    ctx.lineTo(x + rockW * 0.22, topY + rockH * 0.06);
    ctx.lineTo(x + rockW * 0.46, topY + rockH * 0.26);
    ctx.lineTo(x + rockW * 0.48, p.y);
    ctx.closePath();
    ctx.fill();

    // Moss cap & temple carving
    ctx.fillStyle = '#3f6212';
    ctx.beginPath();
    ctx.ellipse(x - rockW * 0.05, topY + rockH * 0.12, rockW * 0.24, Math.max(3, 8 * p.factor), -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(220, 252, 231, 0.22)';
    ctx.lineWidth = Math.max(1, 2 * p.factor);
    ctx.strokeRect(x - rockW * 0.16, topY + rockH * 0.36, rockW * 0.32, rockH * 0.32);
  } else if (entity.kind === 'VINE_ARCH') {
    const pillarW = Math.max(4, 14 * p.factor);
    const totalH = Math.max(24, 112 * p.factor);
    const clearanceH = totalH * 0.44;
    const beamH = totalH * 0.36;
    const beamTop = p.y - clearanceH - beamH;

    // Two side wooden/stone posts
    ctx.fillStyle = '#475544';
    ctx.fillRect(x - laneW * 0.52, p.y - totalH, pillarW, totalH);
    ctx.fillRect(x + laneW * 0.52 - pillarW, p.y - totalH, pillarW, totalH);

    // Overhead thorny branch barrier (clear gap underneath to slide!)
    const barGrad = ctx.createLinearGradient(0, beamTop, 0, beamTop + beamH);
    barGrad.addColorStop(0, '#365314');
    barGrad.addColorStop(0.5, '#4d7c0f');
    barGrad.addColorStop(1, '#3f2e1d');
    ctx.fillStyle = barGrad;
    drawRoundedRect(ctx, x - laneW * 0.56, beamTop, laneW * 1.12, beamH, 6 * p.factor);
    ctx.fill();

    // Hanging leaf & warning spikes along bottom edge of beam
    ctx.fillStyle = '#65a30d';
    const spikes = 4;
    for (let i = 0; i < spikes; i++) {
      const sx = x - laneW * 0.38 + (i * laneW * 0.76) / (spikes - 1);
      ctx.beginPath();
      ctx.moveTo(sx - 5 * p.factor, beamTop + beamH - 1);
      ctx.lineTo(sx + 5 * p.factor, beamTop + beamH - 1);
      ctx.lineTo(sx, beamTop + beamH + 9 * p.factor);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawHeadDetails(
  ctx: CanvasRenderingContext2D,
  spec: CharacterVisualSpec,
  cx: number,
  cy: number,
  r: number,
  isBackView: boolean
) {
  // Ears
  ctx.fillStyle = spec.skin;
  ctx.beginPath();
  ctx.arc(cx - r * 1.02, cy + r * 0.08, r * 0.24, 0, Math.PI * 2);
  ctx.arc(cx + r * 1.02, cy + r * 0.08, r * 0.24, 0, Math.PI * 2);
  ctx.fill();

  // Head circle
  ctx.fillStyle = spec.skin;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  if (spec.hairStyle === 'bald_fringe') {
    // Subtle sheen on bald crown + white side/back hair fringe
    ctx.fillStyle = 'rgba(255, 240, 220, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.22, cy - r * 0.5, r * 0.4, r * 0.22, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = spec.hairColor;
    ctx.lineWidth = Math.max(2, r * 0.28);
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.06, r * 0.86, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  } else if (spec.hairStyle === 'bald_clean') {
    ctx.fillStyle = 'rgba(255, 240, 220, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.2, cy - r * 0.48, r * 0.42, r * 0.22, -0.25, 0, Math.PI * 2);
    ctx.fill();
    if (!isBackView && spec.hasTilak) {
      ctx.fillStyle = '#f97316';
      ctx.fillRect(cx - r * 0.08, cy - r * 0.45, r * 0.16, r * 0.34);
    }
  } else if (spec.hairStyle === 'bun') {
    ctx.fillStyle = spec.hairColor;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.12, r * 1.02, Math.PI * 0.82, Math.PI * 2.18);
    ctx.fill();
    // Hair bun at back
    ctx.beginPath();
    ctx.arc(cx, cy + (isBackView ? r * 0.28 : -r * 1.05), r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.hairStyle === 'spiky') {
    ctx.fillStyle = spec.hairColor;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.14, r * 1.02, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
    // Spiky top contour
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * r * 0.34 - r * 0.22, cy - r * 0.72);
      ctx.lineTo(cx + i * r * 0.34, cy - r * 1.28);
      ctx.lineTo(cx + i * r * 0.34 + r * 0.22, cy - r * 0.72);
      ctx.closePath();
      ctx.fill();
    }
  } else if (spec.hairStyle === 'fade') {
    ctx.fillStyle = spec.hairColor;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.22, r * 0.98, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.fillRect(cx - r * 0.65, cy - r * 1.15, r * 1.3, r * 0.32);
  } else if (spec.hairStyle === 'full_combed') {
    ctx.fillStyle = spec.hairColor;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.14, r * 1.04, Math.PI * 0.82, Math.PI * 2.18);
    ctx.fill();
  } else {
    // short_neat
    ctx.fillStyle = spec.hairColor;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.16, r * 1.0, Math.PI * 0.88, Math.PI * 2.12);
    ctx.fill();
  }

  // Beard / Mustache (visible in chaser front view & edges of runner view)
  if (spec.beardColor) {
    if (spec.beardStyle === 'full_beard') {
      ctx.fillStyle = spec.beardColor;
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.22, r * 0.88, 0.12, Math.PI - 0.12);
      ctx.fill();
    } else if (spec.beardStyle === 'trimmed_beard') {
      ctx.strokeStyle = spec.beardColor;
      ctx.lineWidth = Math.max(2, r * 0.24);
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.16, r * 0.88, 0.25, Math.PI - 0.25);
      ctx.stroke();
    } else if (spec.beardStyle === 'mustache') {
      ctx.fillStyle = spec.beardColor;
      ctx.fillRect(cx - r * 0.42, cy + r * 0.45, r * 0.84, r * 0.16);
    }
  }

  // Front chaser eyes / brows
  if (!isBackView) {
    ctx.fillStyle = '#171717';
    ctx.fillRect(cx - r * 0.46, cy - r * 0.14, r * 0.3, r * 0.13);
    ctx.fillRect(cx + r * 0.16, cy - r * 0.14, r * 0.3, r * 0.13);
  }

  // Wire-rimmed glasses
  if (spec.hasGlasses) {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = Math.max(1.2, r * 0.13);
    if (isBackView) {
      ctx.beginPath();
      ctx.moveTo(cx - r * 1.02, cy);
      ctx.lineTo(cx - r * 0.76, cy);
      ctx.moveTo(cx + r * 0.76, cy);
      ctx.lineTo(cx + r * 1.02, cy);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx - r * 0.98, cy + r * 0.08, r * 0.26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + r * 0.98, cy + r * 0.08, r * 0.26, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx - r * 0.34, cy - r * 0.04, r * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + r * 0.34, cy - r * 0.04, r * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.06, cy - r * 0.04);
      ctx.lineTo(cx + r * 0.06, cy - r * 0.04);
      ctx.stroke();
    }
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, world: GameWorld, width: number, height: number) {
  const { player } = world;
  const spec = CHARACTER_SPECS[world.runnerId];

  if (player.stumbleFlash > 0 && Math.floor(player.stumbleFlash * 16) % 2 === 0) {
    ctx.save();
    ctx.globalAlpha = 0.55;
  } else {
    ctx.save();
  }

  const centerX = width * 0.5;
  const p = project(0, width, height);
  const px = centerX + player.visualLane * p.laneSpacing;
  const jumpLift = player.jumpY * 56;
  const py = p.y - jumpLift;

  const isSliding = player.slideTimer > 0 && !player.isJumping;
  const stride = Math.sin(player.runCycle);
  const bounce = player.isJumping ? 0 : Math.abs(Math.cos(player.runCycle)) * 4;

  // Ground shadow shrinks during jump
  const shadowScale = Math.max(0.45, 1 - player.jumpY * 0.32);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(px, p.y + 3, 24 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  const scale = Math.min(1.05, Math.max(0.82, width / 900 + 0.32));
  ctx.translate(px, py - bounce);
  ctx.scale(scale, scale);

  if (world.status === 'GAME_OVER') {
    // Fallen / caught pose on the trail
    ctx.translate(0, 6);
    ctx.fillStyle = spec.bottomColor;
    drawRoundedRect(ctx, -26, -15, 36, 13, 6);
    ctx.fill();
    ctx.fillStyle = spec.topColor;
    drawRoundedRect(ctx, -20, -21, 24, 11, 5);
    ctx.fill();
    if (spec.hasWalkingStick) {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-28, -2);
      ctx.lineTo(24, -6);
      ctx.stroke();
    }
    drawHeadDetails(ctx, spec, 14, -14, 9.5, true);
  } else if (isSliding) {
    // Low slide pose
    ctx.rotate(-0.18);

    ctx.fillStyle = spec.skin;
    drawRoundedRect(ctx, -4, -13, 24, 9, 4);
    ctx.fill();

    ctx.fillStyle = spec.bottomColor;
    drawRoundedRect(ctx, -18, -16, 28, 14, 6);
    ctx.fill();

    ctx.fillStyle = spec.topColor;
    drawRoundedRect(ctx, -17, -27, 25, 15, 6);
    ctx.fill();

    if (spec.topAccent !== spec.topColor) {
      ctx.fillStyle = spec.topAccent;
      drawRoundedRect(ctx, -15, -26, 19, 11, 4);
      ctx.fill();
    }

    if (spec.shawlColor) {
      ctx.fillStyle = spec.shawlColor;
      ctx.beginPath();
      ctx.moveTo(-14, -24);
      ctx.lineTo(-36, -29 + stride * 3);
      ctx.lineTo(-31, -18 + stride * 3);
      ctx.closePath();
      ctx.fill();
    }

    if (spec.hasWalkingStick) {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(14, -20);
      ctx.lineTo(-28, -12);
      ctx.stroke();
    }

    drawHeadDetails(ctx, spec, 5, -34, 10, true);
  } else {
    // Running / jumping pose from behind / three-quarter back
    const legSwing = player.isJumping ? 0.55 : stride;
    const isDhotiOrSaree = spec.id === 'gandhi' || spec.id === 'mamata' || spec.id === 'yogi';

    // Lower legs
    ctx.lineCap = 'round';
    ctx.lineWidth = isDhotiOrSaree ? 7.5 : 9;
    ctx.strokeStyle = isDhotiOrSaree ? spec.skin : spec.bottomColor;
    ctx.beginPath();
    ctx.moveTo(-7, -24);
    ctx.lineTo(-9 - legSwing * 6, -4 + Math.max(0, legSwing) * -8);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(7, -24);
    ctx.lineTo(9 + legSwing * 6, -4 + Math.max(0, -legSwing) * -8);
    ctx.stroke();

    // Footwear
    ctx.fillStyle = spec.jerseyNumber ? '#f8fafc' : '#78350f';
    ctx.beginPath();
    ctx.ellipse(-9 - legSwing * 6, -3 + Math.max(0, legSwing) * -8, 6, 3.8, 0, 0, Math.PI * 2);
    ctx.ellipse(9 + legSwing * 6, -3 + Math.max(0, -legSwing) * -8, 6, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lower garment drape for dhoti/saree/kurta
    if (isDhotiOrSaree) {
      ctx.fillStyle = spec.bottomColor;
      ctx.beginPath();
      ctx.moveTo(-13, -36);
      ctx.lineTo(13, -36);
      ctx.lineTo(15 + legSwing * 3, -15);
      ctx.lineTo(2, -17);
      ctx.lineTo(-2, -15);
      ctx.lineTo(-15 - legSwing * 3, -15);
      ctx.closePath();
      ctx.fill();

      if (spec.sareeBorderColor) {
        ctx.fillStyle = spec.sareeBorderColor;
        ctx.fillRect(-15 - legSwing * 2, -18, 30 + legSwing * 4, 3.5);
      } else {
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -35);
        ctx.lineTo(0, -16);
        ctx.stroke();
      }
    } else if (spec.id === 'modi' || spec.id === 'amit') {
      // Kurta lower hem
      ctx.fillStyle = spec.topColor;
      drawRoundedRect(ctx, -14, -36, 28, 16, 4);
      ctx.fill();
    }

    // Torso
    ctx.fillStyle = spec.topColor;
    drawRoundedRect(ctx, -15, -56, 30, 24, 7);
    ctx.fill();

    // Sleeveless vest / jacket / jersey accent
    if (spec.id === 'modi' || spec.id === 'amit' || spec.id === 'godse') {
      ctx.fillStyle = spec.topAccent;
      drawRoundedRect(ctx, -14, -56, 28, 23, 6);
      ctx.fill();
    } else if (spec.jerseyNumber) {
      // Cricket jersey shoulder stripe & number
      ctx.fillStyle = spec.topAccent;
      ctx.fillRect(-15, -56, 30, 4.5);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(spec.jerseyNumber, 0, -42);
    }

    // Draped shawl / saree pallu
    if (spec.shawlColor) {
      ctx.fillStyle = spec.shawlColor;
      ctx.beginPath();
      ctx.moveTo(-14, -56);
      ctx.lineTo(4, -56);
      ctx.lineTo(14, -36);
      ctx.lineTo(-14, -34);
      ctx.closePath();
      ctx.fill();

      if (spec.sareeBorderColor) {
        ctx.strokeStyle = spec.sareeBorderColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(4, -56);
        ctx.lineTo(14, -36);
        ctx.stroke();
      }

      // Flowing tail
      ctx.fillStyle = spec.shawlColor;
      ctx.beginPath();
      ctx.moveTo(-12, -52);
      ctx.quadraticCurveTo(-24, -46 + stride * 4, -29, -32 + stride * 6);
      ctx.lineTo(-18, -30 + stride * 4);
      ctx.closePath();
      ctx.fill();
    }

    // Arms
    const sleeveColor = spec.id === 'gandhi' ? spec.skin : spec.topColor;
    ctx.strokeStyle = sleeveColor;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(-14, -50);
    ctx.lineTo(-21, -34 + legSwing * 10);
    ctx.stroke();

    const rightHandX = 21;
    const rightHandY = -34 - legSwing * 10;
    ctx.beginPath();
    ctx.moveTo(14, -50);
    ctx.lineTo(rightHandX, rightHandY);
    ctx.stroke();

    // Skin hands
    ctx.fillStyle = spec.skin;
    ctx.beginPath();
    ctx.arc(-21, -34 + legSwing * 10, 3.2, 0, Math.PI * 2);
    ctx.arc(rightHandX, rightHandY, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Gandhi wooden walking staff
    if (spec.hasWalkingStick) {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(rightHandX + 2, rightHandY - 14);
      ctx.lineTo(rightHandX - 3, rightHandY + 26);
      ctx.stroke();
    }

    drawHeadDetails(ctx, spec, 0, -68, 11.2, true);
  }

  ctx.restore();
}

function drawMonster(ctx: CanvasRenderingContext2D, world: GameWorld, width: number, height: number) {
  const spec = CHARACTER_SPECS[world.chaserId];
  const centerX = width * 0.5;
  const p = project(0, width, height);
  const playerX = centerX + world.player.visualLane * p.laneSpacing;

  const lunge = world.monsterLunge;
  const chaserX = centerX + (playerX - centerX) * (0.48 + lunge * 0.52);
  const baseY = height + 46 - lunge * (height * 0.22);
  const stride = world.status === 'GAME_OVER' ? 0 : Math.sin(world.time * 13);
  const bob = world.status === 'GAME_OVER' ? 0 : Math.abs(Math.cos(world.time * 13)) * 5;
  const scale = (0.85 + lunge * 0.32) * Math.min(1.12, Math.max(0.8, width / 950 + 0.32));

  ctx.save();
  ctx.translate(chaserX, baseY + bob);
  ctx.scale(scale, scale);

  // Subtle dark ground aura behind chaser
  const aura = ctx.createRadialGradient(0, -45, 10, 0, -45, 95);
  aura.addColorStop(0, 'rgba(9, 15, 12, 0.55)');
  aura.addColorStop(1, 'rgba(9, 15, 12, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -45, 95, 0, Math.PI * 2);
  ctx.fill();

  // Legs sprinting
  ctx.strokeStyle = spec.id === 'gandhi' || spec.id === 'yogi' ? spec.skin : spec.bottomColor;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-11, -30);
  ctx.lineTo(-14 - stride * 7, 10);
  ctx.moveTo(11, -30);
  ctx.lineTo(14 + stride * 7, 10);
  ctx.stroke();

  // Torso
  ctx.fillStyle = spec.topColor;
  drawRoundedRect(ctx, -23, -84, 46, 56, 10);
  ctx.fill();

  // Jacket / Vest / Jersey Accent
  if (spec.id === 'modi' || spec.id === 'amit' || spec.id === 'godse') {
    ctx.fillStyle = spec.topAccent;
    drawRoundedRect(ctx, -18, -82, 36, 48, 8);
    ctx.fill();
    // Shirt collar peek
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-8, -84);
    ctx.lineTo(8, -84);
    ctx.lineTo(0, -75);
    ctx.closePath();
    ctx.fill();
  } else if (spec.shawlColor) {
    ctx.fillStyle = spec.shawlColor;
    ctx.beginPath();
    ctx.moveTo(-22, -84);
    ctx.lineTo(6, -84);
    ctx.lineTo(22, -32);
    ctx.lineTo(-22, -32);
    ctx.closePath();
    ctx.fill();
    if (spec.sareeBorderColor) {
      ctx.strokeStyle = spec.sareeBorderColor;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(6, -84);
      ctx.lineTo(22, -32);
      ctx.stroke();
    }
  } else if (spec.jerseyNumber) {
    ctx.fillStyle = spec.topAccent;
    ctx.fillRect(-23, -84, 46, 7);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.jerseyNumber, 0, -56);
  }

  // Left arm swinging
  ctx.strokeStyle = spec.id === 'gandhi' ? spec.skin : spec.topColor;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-22, -74);
  ctx.lineTo(-30, -46 + stride * 10);
  ctx.stroke();

  ctx.fillStyle = spec.skin;
  ctx.beginPath();
  ctx.arc(-30, -44 + stride * 10, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Right arm (aiming pistol only for Godse; reaching forward to tag/catch for others)
  const aimLift = lunge > 0.2 || world.status === 'GAME_OVER' ? -12 : 0;
  const handX = 24;
  const handY = spec.hasPistolWhenChaser ? -66 + aimLift : -52 - stride * 10 + aimLift;

  ctx.strokeStyle = spec.id === 'gandhi' ? spec.skin : spec.topColor;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(22, -74);
  ctx.lineTo(handX, handY);
  ctx.stroke();

  ctx.fillStyle = spec.skin;
  ctx.beginPath();
  ctx.arc(handX, handY, 4.8, 0, Math.PI * 2);
  ctx.fill();

  if (spec.hasWalkingStick) {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(handX + 2, handY - 18);
    ctx.lineTo(handX - 4, handY + 34);
    ctx.stroke();
  }

  if (spec.hasPistolWhenChaser) {
    ctx.fillStyle = '#1f2937';
    drawRoundedRect(ctx, handX - 3, handY - 12, 8, 13, 2);
    ctx.fill();
    ctx.fillStyle = '#374151';
    drawRoundedRect(ctx, handX - 3, handY - 18, 17, 7, 2);
    ctx.fill();
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(handX + 10, handY - 17, 5, 2.5);

    if (world.status === 'GAME_OVER' && world.shakeTimer > 0.22) {
      ctx.save();
      ctx.translate(handX + 16, handY - 16);
      ctx.fillStyle = '#fef08a';
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8;
        const rad = i % 2 === 0 ? 18 : 7;
        const mx = Math.cos(ang) * rad;
        const my = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  drawHeadDetails(ctx, spec, 0, -99, 15, false);

  ctx.restore();
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  width: number,
  height: number
): void {
  ctx.save();

  // Subtle camera shake on stumble / catch
  if (world.shakeTimer > 0) {
    const intensity = world.shakeTimer * 24;
    const dx = (Math.random() - 0.5) * intensity;
    const dy = (Math.random() - 0.5) * intensity;
    ctx.translate(dx, dy);
  }

  drawForestBackdrop(ctx, width, height, world.time);
  drawTrail(ctx, world, width, height);

  // Draw trees depth-sorted far to near
  const sortedTrees = [...world.trees].sort((a, b) => b.z - a.z);
  const centerX = width * 0.5;
  for (const tree of sortedTrees) {
    const p = project(tree.z, width, height);
    const x = centerX + tree.side * (p.roadHalfWidth * (1.28 + tree.offset));
    drawTree(ctx, x, p.y, p.factor, tree.heightScale, tree.variant);
  }

  // Draw entities (coins & obstacles) depth-sorted far to near
  const sortedEntities = [...world.entities].sort((a, b) => b.z - a.z);
  for (const entity of sortedEntities) {
    if (entity.z > 2.55 || entity.z < -0.15) continue;
    if (entity.kind === 'COIN') {
      drawCoin(ctx, entity, width, height, world.time);
    } else {
      drawObstacle(ctx, entity, width, height);
    }
  }

  // Draw player
  drawPlayer(ctx, world, width, height);

  // Draw chasing monster behind/over bottom edge
  drawMonster(ctx, world, width, height);

  // Ambient fireflies
  for (const fly of world.fireflies) {
    const fx = fly.xRatio * width + Math.sin(fly.phase * 0.9) * 18;
    const fy = fly.yRatio * height + Math.cos(fly.phase * 1.1) * 12;
    const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(fly.phase * 2));
    ctx.fillStyle = `rgba(217, 249, 157, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(fx, fy, fly.size, 0, Math.PI * 2);
    ctx.fill();
  }

  // Burst particles
  for (const p of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle crimson vignette when monster is dangerously close
  if (world.monsterClose && world.status === 'PLAYING') {
    const pulse = 0.16 + 0.08 * Math.sin(world.time * 8);
    const vig = ctx.createRadialGradient(width * 0.5, height * 0.5, width * 0.25, width * 0.5, height * 0.5, width * 0.72);
    vig.addColorStop(0, 'rgba(185, 28, 28, 0)');
    vig.addColorStop(1, `rgba(185, 28, 28, ${pulse.toFixed(2)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();
}
