import type { SpiritId } from '../../data/magicalGamesData';
import { hexToRgba, shiftHex } from '../../utils/colorUtils';

/**
 * Draws a crisp, unmistakable, solid-illustrated mythological guardian spirit avatar
 * inside a circular or shield medallion at (cx, cy) with radius r.
 */
export function drawSpiritAvatarMedallion(
  ctx: CanvasRenderingContext2D,
  spiritId: SpiritId | null,
  cx: number,
  cy: number,
  r: number,
  accentColor: string,
  panelDark: string
) {
  ctx.save();

  // Outer ambient aura
  const halo = ctx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r * 1.28);
  halo.addColorStop(0, hexToRgba(accentColor, 0.38));
  halo.addColorStop(1, hexToRgba(accentColor, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.28, 0, Math.PI * 2);
  ctx.fill();

  // Medallion backdrop disc
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const discGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  discGrad.addColorStop(0, shiftHex(panelDark, -0.25));
  discGrad.addColorStop(1, shiftHex(accentColor, -0.68));
  ctx.fillStyle = discGrad;
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.065);
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  // Inner subtle ritual ring
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(240, 245, 241, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  if (!spiritId) {
    // Clean locked seal icon if no spirit bonded yet
    ctx.strokeStyle = 'rgba(240, 245, 241, 0.55)';
    ctx.lineWidth = Math.max(2, r * 0.06);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.28);
    ctx.lineTo(cx + r * 0.22, cy);
    ctx.lineTo(cx, cy + r * 0.28);
    ctx.lineTo(cx - r * 0.22, cy);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  // Clip interior to medallion circle so silhouette stays crisp
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2);
  ctx.clip();

  ctx.translate(cx, cy);
  const s = r / 50; // Normalized 100x100 coordinate space (-50..50)
  ctx.scale(s, s);

  const brightFill = '#F1F6F3';
  const midFill = shiftHex(accentColor, 0.3);
  const darkShade = shiftHex(panelDark, -0.35);

  if (spiritId === 'fenrir') {
    // Crescent moon halo behind wolf
    ctx.fillStyle = hexToRgba(accentColor, 0.28);
    ctx.beginPath();
    ctx.arc(-4, -8, 28, 0, Math.PI * 2);
    ctx.fill();

    // Wolf neck & shoulders
    ctx.fillStyle = darkShade;
    ctx.beginPath();
    ctx.moveTo(-34, 46);
    ctx.lineTo(-26, 6);
    ctx.lineTo(26, 6);
    ctx.lineTo(34, 46);
    ctx.closePath();
    ctx.fill();

    // Distinct Wolf Head with pointed ears, cheek tufts, snout
    ctx.fillStyle = midFill;
    ctx.strokeStyle = brightFill;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 32); // chin
    ctx.lineTo(-14, 24);
    ctx.lineTo(-28, 10); // left cheek fluff
    ctx.lineTo(-22, 0);
    ctx.lineTo(-27, -34); // left ear tip
    ctx.lineTo(-10, -18);
    ctx.lineTo(10, -18);
    ctx.lineTo(27, -34); // right ear tip
    ctx.lineTo(22, 0);
    ctx.lineTo(28, 10); // right cheek fluff
    ctx.lineTo(14, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner ears
    ctx.fillStyle = darkShade;
    ctx.beginPath();
    ctx.moveTo(-22, -26);
    ctx.lineTo(-13, -15);
    ctx.lineTo(-19, -7);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(22, -26);
    ctx.lineTo(13, -15);
    ctx.lineTo(19, -7);
    ctx.closePath();
    ctx.fill();

    // Snout bridge & nose
    ctx.fillStyle = brightFill;
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.lineTo(8, -8);
    ctx.lineTo(11, 14);
    ctx.lineTo(0, 26);
    ctx.lineTo(-11, 14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = darkShade;
    ctx.beginPath();
    ctx.moveTo(-6, 13);
    ctx.lineTo(6, 13);
    ctx.lineTo(0, 21);
    ctx.closePath();
    ctx.fill();

    // Fierce glowing eyes
    ctx.fillStyle = '#070B09';
    ctx.beginPath();
    ctx.moveTo(-18, -4);
    ctx.lineTo(-7, 1);
    ctx.lineTo(-15, 5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(18, -4);
    ctx.lineTo(7, 1);
    ctx.lineTo(15, 5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(-13, 0.5, 2.2, 0, Math.PI * 2);
    ctx.arc(13, 0.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (spiritId === 'phoenix') {
    // Glowing solar ring behind Phoenix
    ctx.fillStyle = hexToRgba(accentColor, 0.25);
    ctx.beginPath();
    ctx.arc(0, -4, 30, 0, Math.PI * 2);
    ctx.fill();

    // Majestic spread wings with feather scallops
    ctx.fillStyle = midFill;
    ctx.strokeStyle = brightFill;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.quadraticCurveTo(-24, -4, -42, -26);
    ctx.lineTo(-33, -12);
    ctx.lineTo(-40, -6);
    ctx.lineTo(-28, 2);
    ctx.lineTo(-34, 12);
    ctx.quadraticCurveTo(-18, 16, 0, 24);
    ctx.quadraticCurveTo(18, 16, 34, 12);
    ctx.lineTo(28, 2);
    ctx.lineTo(40, -6);
    ctx.lineTo(33, -12);
    ctx.lineTo(42, -26);
    ctx.quadraticCurveTo(24, -4, 0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tail flame plumes
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(-12, 42);
    ctx.lineTo(-4, 32);
    ctx.lineTo(0, 46);
    ctx.lineTo(4, 32);
    ctx.lineTo(12, 42);
    ctx.closePath();
    ctx.fill();

    // Bird torso, neck, head crest & sharp beak
    ctx.fillStyle = brightFill;
    ctx.beginPath();
    ctx.moveTo(0, 24);
    ctx.quadraticCurveTo(-9, 10, -6, -12);
    ctx.lineTo(-14, -26); // crest plume L
    ctx.lineTo(-4, -22);
    ctx.lineTo(0, -38); // center crown plume
    ctx.lineTo(5, -23);
    ctx.lineTo(13, -18); // beak tip
    ctx.lineTo(6, -12);
    ctx.quadraticCurveTo(9, 10, 0, 24);
    ctx.closePath();
    ctx.fill();

    // Eye
    ctx.fillStyle = darkShade;
    ctx.beginPath();
    ctx.arc(3, -18, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (spiritId === 'qilin') {
    // Noble horned Qilin head in heroic 3/4 profile + flowing mane
    ctx.fillStyle = hexToRgba(accentColor, 0.25);
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();

    // Flowing celestial mane flames behind neck
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(-8, -12);
    ctx.quadraticCurveTo(-34, -8, -32, 12);
    ctx.lineTo(-22, 10);
    ctx.quadraticCurveTo(-34, 24, -26, 40);
    ctx.lineTo(-4, 34);
    ctx.closePath();
    ctx.fill();

    // Neck & deer-dragon head
    ctx.fillStyle = brightFill;
    ctx.strokeStyle = darkShade;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, 44);
    ctx.lineTo(-10, 6);
    ctx.lineTo(-14, -10); // ear back
    ctx.lineTo(-24, -18); // ear tip
    ctx.lineTo(-6, -16);
    ctx.lineTo(10, -14); // brow
    ctx.lineTo(28, -2); // muzzle
    ctx.lineTo(25, 8); // nose/chin
    ctx.lineTo(6, 12);
    ctx.lineTo(10, 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Iconic tall crystal horn
    ctx.fillStyle = midFill;
    ctx.beginPath();
    ctx.moveTo(-2, -15);
    ctx.lineTo(12, -44);
    ctx.lineTo(7, -13);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = brightFill;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Serene glowing eye & scale marks
    ctx.fillStyle = darkShade;
    ctx.beginPath();
    ctx.ellipse(8, -5, 3.6, 2.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(8, -5, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (spiritId === 'kitsune') {
    // 5 fanned mystical tails behind fox head
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = brightFill;
    ctx.lineWidth = 1.4;
    [-0.95, -0.48, 0, 0.48, 0.95].forEach((ang) => {
      ctx.save();
      ctx.translate(0, 22);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-11, -24, 0, -48);
      ctx.quadraticCurveTo(11, -24, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Crisp Kitsune fox face
    ctx.fillStyle = brightFill;
    ctx.strokeStyle = darkShade;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 32); // pointed fox chin
    ctx.lineTo(-22, 12);
    ctx.lineTo(-26, -30); // left tall fox ear
    ctx.lineTo(-8, -12);
    ctx.lineTo(8, -12);
    ctx.lineTo(26, -30); // right tall fox ear
    ctx.lineTo(22, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Red/emerald mystical fox mask markings
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(-21, -22);
    ctx.lineTo(-11, -11);
    ctx.lineTo(-18, -5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(21, -22);
    ctx.lineTo(11, -11);
    ctx.lineTo(18, -5);
    ctx.closePath();
    ctx.fill();

    // Forehead diamond mark & cheek stripes
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(5, 2);
    ctx.lineTo(0, 10);
    ctx.lineTo(-5, 2);
    ctx.closePath();
    ctx.fill();

    // Sly fox eyes & nose
    ctx.fillStyle = darkShade;
    ctx.beginPath();
    ctx.moveTo(-16, 1);
    ctx.lineTo(-6, 5);
    ctx.lineTo(-13, 8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16, 1);
    ctx.lineTo(6, 5);
    ctx.lineTo(13, 8);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 23, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (spiritId === 'griffin') {
    // Majestic winged eagle-lion Griffin crest
    ctx.fillStyle = midFill;
    ctx.strokeStyle = brightFill;
    ctx.lineWidth = 1.6;
    // Spread wings
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(-42, -20);
    ctx.lineTo(-34, -4);
    ctx.lineTo(-40, 4);
    ctx.lineTo(-26, 12);
    ctx.lineTo(0, 26);
    ctx.lineTo(26, 12);
    ctx.lineTo(40, 4);
    ctx.lineTo(34, -4);
    ctx.lineTo(42, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lion chest & feathered neck
    ctx.fillStyle = darkShade;
    ctx.beginPath();
    ctx.moveTo(-16, 42);
    ctx.lineTo(-12, 4);
    ctx.lineTo(12, 4);
    ctx.lineTo(16, 42);
    ctx.closePath();
    ctx.fill();

    // Eagle head + ear tufts + hooked beak
    ctx.fillStyle = brightFill;
    ctx.beginPath();
    ctx.moveTo(-12, 12);
    ctx.lineTo(-14, -18);
    ctx.lineTo(-20, -30); // ear tuft
    ctx.lineTo(-4, -22);
    ctx.lineTo(10, -20);
    ctx.lineTo(24, -10); // hooked eagle beak top
    ctx.lineTo(18, 0); // beak hook
    ctx.lineTo(8, -2);
    ctx.lineTo(12, 12);
    ctx.closePath();
    ctx.fill();

    // Fierce eagle eye
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(4, -12, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#050806';
    ctx.beginPath();
    ctx.arc(4.5, -12, 1.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (spiritId === 'leviathan') {
    // Abyssal Sea-Dragon / Leviathan coiled over crashing waves
    // Crashing wave base
    ctx.fillStyle = hexToRgba(accentColor, 0.35);
    ctx.beginPath();
    ctx.moveTo(-45, 22);
    ctx.quadraticCurveTo(-20, 8, 0, 22);
    ctx.quadraticCurveTo(22, 34, 45, 18);
    ctx.lineTo(45, 48);
    ctx.lineTo(-45, 48);
    ctx.closePath();
    ctx.fill();

    // Coiled dragon body & dorsal fin spikes
    ctx.strokeStyle = midFill;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-30, 32);
    ctx.bezierCurveTo(-34, 2, -12, -2, -10, 18);
    ctx.bezierCurveTo(-8, 34, 22, 32, 24, 6);
    ctx.bezierCurveTo(26, -12, 10, -24, -4, -16);
    ctx.stroke();

    // Dragon head in sharp profile
    ctx.fillStyle = brightFill;
    ctx.beginPath();
    ctx.moveTo(-6, -14);
    ctx.lineTo(-22, -34); // sweeping horn
    ctx.lineTo(-4, -24);
    ctx.lineTo(16, -24);
    ctx.lineTo(28, -14); // upper jaw
    ctx.lineTo(16, -8);
    ctx.lineTo(24, -4); // lower jaw
    ctx.lineTo(4, -4);
    ctx.closePath();
    ctx.fill();

    // Glowing Leviathan eye
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(10, -17, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();
}
