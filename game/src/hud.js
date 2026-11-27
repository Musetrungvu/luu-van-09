// LUU VAN 09: THE LAST SKYWAY - the HUD and the cockpit console (v2).
// One clear job: turn the plane state and the mission state into the
// instruments the pilot reads. Units are metric (the brief): altitude
// in metres, airspeed in km/h, heading in degrees. v2 is a high-end
// aviation interface: glass chips with a clear hierarchy, a scrolling
// compass tape, a mission-progress strip (rings + beacons), and a
// compact console whose dials have real drawn faces (ticks, numbers,
// coloured zones), a radar with the target, and gear/landing lamps
// that answer the gameplay.
const $ = (id) => document.getElementById(id);

function compassLetter(headingDeg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(headingDeg / 45) % 8];
}

function headingDeg(heading) {
  let d = ((-heading * 180) / Math.PI) % 360;
  if (d < 0) d += 360;
  return d;
}

// Draw a dial face once: tick ring, numbers, a coloured zone arc.
// The needle is a DOM element that rotates over this canvas.
function drawDialFace(canvas, { min = 0, max = 100, major = 25, zone = null }) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const S = canvas.width;
  const cx = S / 2;
  const cy = S / 2;
  const R = S / 2 - 4;
  ctx.clearRect(0, 0, S, S);
  // Face.
  const face = ctx.createRadialGradient(cx, cy - R * 0.3, R * 0.1, cx, cy, R);
  face.addColorStop(0, '#31445a');
  face.addColorStop(1, '#0d1822');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();
  // Coloured zone arc (e.g. red at the top end for ENGINE).
  if (zone) {
    ctx.strokeStyle = zone.color;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, R - 5, zone.from, zone.to);
    ctx.stroke();
  }
  // Ticks: the needle sweeps -120..+120 deg (240 deg total).
  const toAngle = (frac) => (-210 + frac * 240) * (Math.PI / 180);
  ctx.strokeStyle = '#bfefff';
  ctx.fillStyle = '#e8f4f8';
  ctx.font = `700 ${S * 0.09}px "Baloo 2", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const steps = Math.round((max - min) / major);
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const a = toAngle(frac);
    const long = i % 2 === 0;
    const r1 = R - (long ? 12 : 8);
    const r2 = R - 3;
    ctx.lineWidth = long ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1);
    ctx.lineTo(cx + Math.sin(a) * r2, cy - Math.cos(a) * r2);
    ctx.stroke();
    if (long) {
      const v = min + (max - min) * frac;
      ctx.fillText(String(Math.round(v)), cx + Math.sin(a) * (R - 24), cy - Math.cos(a) * (R - 24));
    }
  }
  // Cyan rim.
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();
}

function drawCompass(ctx, hdg) {
  if (!ctx) return;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.clearRect(0, 0, W, H);
  const pxPerDeg = W / 120; // show 120 degrees across the tape
  const labels = { 0: 'N', 30: '030', 60: '060', 90: 'E', 120: '120', 150: '150', 180: 'S', 210: '210', 240: '240', 270: 'W', 300: '300', 330: '330' };
  ctx.font = '800 13px "Baloo 2", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let d = -60; d <= 60; d += 5) {
    let h = Math.round(hdg + d);
    h = ((h % 360) + 360) % 360;
    const x = W / 2 + d * pxPerDeg;
    const major = h % 30 === 0;
    const mid = h % 10 === 0;
    ctx.strokeStyle = major ? '#ffffff' : 'rgba(255,255,255,0.5)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, 6);
    ctx.lineTo(x, major ? 20 : 14);
    ctx.stroke();
    if (major) {
      ctx.fillStyle = '#ffffff';
      ctx.fillText(labels[h] || String(h).padStart(3, '0'), x, 27);
    }
  }
  // Centre caret: the current heading.
  ctx.fillStyle = '#ffb300';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 7, 2);
  ctx.lineTo(W / 2 + 7, 2);
  ctx.lineTo(W / 2, 10);
  ctx.closePath();
  ctx.fill();
}

export function createHud() {
  const els = {
    system: $('hud-system'),
    area: $('hud-area'),
    mission: $('hud-mission'),
    alt: $('hud-alt'),
    spd: $('hud-spd'),
    hdg: $('hud-hdg'),
    waypoint: $('hud-waypoint'),
    dist: $('hud-dist'),
    timer: $('hud-timer'),
    score: $('hud-score'),
    warn: $('hud-warn'),
    msg: $('hud-msg'),
    horizon: $('hud-horizon'),
    needle: $('hud-needle'),
    vspeed: $('hud-vspeed'),
    radar: $('hud-radar'),
    compass: $('hud-compass'),
    progRings: $('hud-progress-rings'),
    progBeacons: $('hud-progress-beacons'),
    gaugeEngine: $('gauge-engine'),
    gaugeAlt: $('gauge-alt'),
    gaugeNav: $('gauge-nav'),
    gaugeFuel: $('gauge-fuel'),
    gaugeRadio: $('gauge-radio'),
    engLights: $('eng-lights'),
    navLights: $('nav-lights'),
    gearLight: $('gear-light'),
    landLight: $('land-light'),
  };
  let msgTimer = 0;
  let dotsBuilt = 0;

  // Draw the five dial faces once (static ticks and numbers).
  drawDialFace($('face-engine'), { min: 0, max: 100, major: 25, zone: { color: '#ff8a65', from: (-6 * Math.PI) / 180, to: (30 * Math.PI) / 180 } });
  drawDialFace($('face-alt'), { min: 0, max: 500, major: 100 });
  drawDialFace($('face-nav'), { min: -50, max: 50, major: 25 });
  drawDialFace($('face-fuel'), { min: 0, max: 100, major: 25, zone: { color: '#ff8a65', from: (-210 * Math.PI) / 180, to: (-162 * Math.PI) / 180 } });
  drawDialFace($('face-radio'), { min: 0, max: 100, major: 25 });

  function showMessage(text, secs = 2.5) {
    if (!els.msg) return;
    els.msg.textContent = text;
    els.msg.style.opacity = '1';
    msgTimer = secs;
  }

  function fmtTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function setNeedle(el, frac) {
    if (!el) return;
    const deg = -120 + Math.max(0, Math.min(1, frac)) * 240;
    el.style.transform = `rotate(${deg.toFixed(1)}deg)`;
  }

  // Build the mission-progress dots once the world is known: one dot
  // per ring (cyan when passed, pulsing amber while current) and one
  // per beacon (amber while down, cyan when restored).
  function buildDots(world) {
    if (!world || dotsBuilt) return;
    if (els.progRings) {
      els.progRings.innerHTML = '';
      for (let i = 0; i < world.rings.length; i++) {
        const d = document.createElement('span');
        d.className = 'prog-dot ring-dot';
        els.progRings.appendChild(d);
      }
    }
    if (els.progBeacons) {
      els.progBeacons.innerHTML = '';
      for (let i = 0; i < world.beacons.length; i++) {
        const d = document.createElement('span');
        d.className = 'prog-dot beacon-dot';
        els.progBeacons.appendChild(d);
      }
    }
    dotsBuilt = world.rings.length;
  }

  function drawRadar(ctx, plane, mission, world) {
    if (!ctx) return;
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const cx = W / 2;
    const cy = H / 2;
    const range = 600; // metres shown from centre to edge
    ctx.clearRect(0, 0, W, H);
    // Background and range rings.
    ctx.fillStyle = '#0a262e';
    ctx.beginPath();
    ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, (cx - 2) / 2, 0, Math.PI * 2);
    ctx.stroke();
    // Sweep line (slow radar rotation).
    const sweep = (performance.now() / 2400) % (Math.PI * 2);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.5)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(sweep) * (cx - 2), cy + Math.sin(sweep) * (cy - 2));
    ctx.stroke();
    // Heading-up: rotate the world so the plane's heading is up.
    const hdg = headingDeg(plane.heading) * Math.PI / 180;
    const toRadar = (x, z) => {
      const dx = x - plane.pos.x;
      const dz = z - plane.pos.z;
      const rx = dx * Math.cos(hdg) - dz * Math.sin(hdg);
      const rz = dx * Math.sin(hdg) + dz * Math.cos(hdg);
      return [cx + (rx / range) * (cx - 4), cy + (rz / range) * (cy - 4)];
    };
    // Runway.
    if (world && world.runway) {
      const [rx, ry] = toRadar(world.runway.position.x, world.runway.position.z);
      ctx.fillStyle = '#ffb300';
      ctx.fillRect(rx - 4, ry - 1, 8, 2);
    }
    // Beacons: amber while down, cyan when restored.
    if (world) {
      for (const b of world.beacons) {
        const [bx, by] = toRadar(b.position.x, b.position.z);
        ctx.fillStyle = b.restored ? '#22d3ee' : '#ffb300';
        ctx.beginPath();
        ctx.arc(bx, by, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      // The current ring.
      const ring = world.rings[mission.ringIndex];
      if (ring) {
        const [rx, ry] = toRadar(ring.position.x, ring.position.z);
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rx, ry, 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // The plane: a small arrow pointing up (heading-up).
    ctx.fillStyle = '#f5efe0';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx + 5, cy + 6);
    ctx.lineTo(cx, cy + 2);
    ctx.lineTo(cx - 5, cy + 6);
    ctx.closePath();
    ctx.fill();
  }

  // plane: flight state. mission: mission state. world: world handle
  // (rings, beacons, runway). dt: frame time.
  function update(plane, mission, world, dt) {
    if (msgTimer > 0) {
      msgTimer -= dt;
      if (msgTimer <= 0 && els.msg) els.msg.style.opacity = '0';
    }
    buildDots(world);
    const altM = Math.max(0, Math.round(plane.pos.y));
    const spdKmh = Math.max(0, Math.round(plane.speed * 3.6));
    const hdg = headingDeg(plane.heading);
    const pitchDeg = (plane.pitch * 180) / Math.PI;
    const rollDeg = (plane.roll * 180) / Math.PI;
    const vsMs = plane.verticalSpeed;

    if (els.alt) els.alt.textContent = `${altM.toLocaleString('en-US')} m`;
    if (els.spd) els.spd.textContent = `${spdKmh} km/h`;
    if (els.hdg) els.hdg.textContent = `${String(Math.round(hdg)).padStart(3, '0')}° ${compassLetter(hdg)}`;
    if (els.system) els.system.textContent = 'FLIGHT SYSTEM LV-09';
    if (els.area) els.area.textContent = mission.def.area;
    if (els.mission) els.mission.textContent = `${mission.def.num} ${mission.def.name}`;
    if (els.timer) els.timer.textContent = fmtTime(mission.timeLeft);
    if (els.score) els.score.textContent = String(mission.score);
    if (els.vspeed) els.vspeed.textContent = `${vsMs >= 0 ? '+' : ''}${vsMs.toFixed(1)} m/s`;
    if (els.compass) drawCompass(els.compass.getContext('2d'), hdg);

    // Waypoint and distance to it (the current ring, then the runway).
    const ring = world ? world.rings[mission.ringIndex] : null;
    if (ring) {
      const d = Math.hypot(plane.pos.x - ring.position.x, plane.pos.y - ring.position.y, plane.pos.z - ring.position.z);
      if (els.waypoint) els.waypoint.textContent = `WAYPOINT ${mission.ringIndex + 1}/${world.rings.length} - NAV RING`;
      if (els.dist) els.dist.textContent = `${Math.round(d)} m`;
      // NAV gauge: how well the nose points at the target.
      const targetHdg = Math.atan2(-(ring.position.x - plane.pos.x), -(ring.position.z - plane.pos.z));
      let dh = targetHdg - plane.heading;
      while (dh > Math.PI) dh -= Math.PI * 2;
      while (dh < -Math.PI) dh += Math.PI * 2;
      setNeedle(els.gaugeNav, 0.5 + dh / Math.PI);
    } else if (world && world.runway) {
      const d = Math.hypot(plane.pos.x - world.runway.position.x, plane.pos.y - world.runway.position.y, plane.pos.z - world.runway.position.z);
      if (els.waypoint) els.waypoint.textContent = 'WAYPOINT - RUNWAY';
      if (els.dist) els.dist.textContent = `${Math.round(d)} m`;
      setNeedle(els.gaugeNav, 0.5);
    }

    // Mission-progress dots.
    if (els.progRings) {
      els.progRings.querySelectorAll('.prog-dot').forEach((dot, i) => {
        dot.classList.toggle('done', i < mission.ringsPassed);
        dot.classList.toggle('current', i === mission.ringIndex);
      });
    }
    if (els.progBeacons) {
      els.progBeacons.querySelectorAll('.prog-dot').forEach((dot, i) => {
        const b = world && world.beacons[i];
        dot.classList.toggle('restored', !!(b && b.restored));
      });
    }

    // The five console gauges.
    setNeedle(els.gaugeEngine, plane.throttle);
    setNeedle(els.gaugeAlt, Math.min(1, altM / 500));
    setNeedle(els.gaugeFuel, plane.fuel / 100);
    // RADIO: signal strength - strong near a restored beacon or a ring.
    let radio = 0.4;
    if (world) {
      for (const b of world.beacons) {
        if (b.restored) radio = Math.max(radio, 0.95);
      }
      if (ring) {
        const d = Math.hypot(plane.pos.x - ring.position.x, plane.pos.y - ring.position.y, plane.pos.z - ring.position.z);
        radio = Math.max(radio, 1 - d / 400);
      }
    }
    setNeedle(els.gaugeRadio, radio);
    // Engine indicator lights: how many glow with throttle.
    if (els.engLights) {
      const lit = Math.round(plane.throttle * 5);
      els.engLights.querySelectorAll('.eng-dot').forEach((dot, i) => {
        dot.classList.toggle('lit', i < lit);
      });
    }
    // Nav status lights: one per beacon, cyan when restored.
    if (els.navLights) {
      els.navLights.querySelectorAll('.nav-dot').forEach((dot, i) => {
        const b = world && world.beacons[i];
        dot.classList.toggle('restored', !!(b && b.restored));
      });
    }
    // Gear and landing lamps answer the flight state.
    if (els.gearLight) {
      const down = plane.onGround || plane.speed < 32;
      els.gearLight.textContent = down ? 'DOWN' : 'UP';
      els.gearLight.classList.toggle('on', down);
    }
    if (els.landLight) {
      const landed = plane.landed && plane.onGround;
      els.landLight.textContent = landed ? 'OK' : plane.onGround ? 'ROLL' : '-';
      els.landLight.classList.toggle('on', landed);
    }
    // Radar.
    if (els.radar) drawRadar(els.radar.getContext('2d'), plane, mission, world);

    // Artificial horizon: the strip moves with pitch and rolls with bank.
    if (els.horizon) {
      els.horizon.style.transform = `translateY(${(-pitchDeg * 2.2).toFixed(1)}px) rotate(${(-rollDeg).toFixed(1)}deg)`;
    }
    if (els.needle) {
      els.needle.style.transform = `rotate(${(-rollDeg).toFixed(1)}deg)`;
    }

    // Warnings, highest priority first.
    let warn = '';
    if (plane.crashed) warn = 'CRASHED - press R';
    else if (plane.stalled) warn = 'STALL - nose down, throttle up';
    else if (Math.max(Math.abs(plane.pos.x), Math.abs(plane.pos.z)) > 950) warn = 'TURN BACK - EDGE OF THE VALLEY';
    else if (plane.fuel <= 0) warn = 'OUT OF FUEL';
    else if (plane.fuel < 20) warn = 'LOW FUEL';
    else if (plane.pos.y < 40 && !plane.onGround) warn = 'PULL UP';
    if (els.warn) {
      els.warn.textContent = warn;
      els.warn.style.visibility = warn ? 'visible' : 'hidden';
    }
  }

  return { update, showMessage };
}
