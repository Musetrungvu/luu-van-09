// LUU VAN 09: THE LAST SKYWAY - the HUD and the dashboard.
// One clear job: turn the plane state and the mission state into the
// instruments the pilot reads. Units are metric (the brief): altitude
// in metres, airspeed in km/h, heading in degrees. The bottom panel is
// a glowing curved cockpit dashboard: five round gauges (ENGINE, ALT,
// NAV, FUEL, RADIO), engine indicator lights, a small radar screen and
// nav status lights.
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
    gaugeEngine: $('gauge-engine'),
    gaugeAlt: $('gauge-alt'),
    gaugeNav: $('gauge-nav'),
    gaugeFuel: $('gauge-fuel'),
    gaugeRadio: $('gauge-radio'),
    engLights: $('eng-lights'),
    navLights: $('nav-lights'),
  };
  let msgTimer = 0;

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

  function drawRadar(ctx, plane, mission, world) {
    if (!ctx) return;
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const cx = W / 2;
    const cy = H / 2;
    const range = 600; // metres shown from centre to edge
    ctx.clearRect(0, 0, W, H);
    // Background and range rings.
    ctx.fillStyle = '#0b2b33';
    ctx.beginPath();
    ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, (cx - 2) / 2, 0, Math.PI * 2);
    ctx.stroke();
    // Heading-up: rotate the world so the plane's heading is up.
    const hdg = headingDeg(plane.heading) * Math.PI / 180;
    const toRadar = (x, z) => {
      const dx = x - plane.pos.x;
      const dz = z - plane.pos.z;
      // Rotate so north is up, then rotate by -heading so heading is up.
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

    // Waypoint and distance to it (the current ring, then the runway).
    const ring = world ? world.rings[mission.ringIndex] : null;
    if (ring) {
      const d = Math.hypot(plane.pos.x - ring.position.x, plane.pos.y - ring.position.y, plane.pos.z - ring.position.z);
      if (els.waypoint) els.waypoint.textContent = `WAYPOINT ${mission.ringIndex + 1}/${world.rings.length} — NAV RING`;
      if (els.dist) els.dist.textContent = `${Math.round(d)} m`;
      // NAV gauge: how well the nose points at the target.
      const targetHdg = Math.atan2(-(ring.position.x - plane.pos.x), -(ring.position.z - plane.pos.z));
      let dh = targetHdg - plane.heading;
      while (dh > Math.PI) dh -= Math.PI * 2;
      while (dh < -Math.PI) dh += Math.PI * 2;
      setNeedle(els.gaugeNav, 0.5 + dh / Math.PI);
    } else if (world && world.runway) {
      const d = Math.hypot(plane.pos.x - world.runway.position.x, plane.pos.y - world.runway.position.y, plane.pos.z - world.runway.position.z);
      if (els.waypoint) els.waypoint.textContent = 'WAYPOINT — RUNWAY';
      if (els.dist) els.dist.textContent = `${Math.round(d)} m`;
      setNeedle(els.gaugeNav, 0.5);
    }

    // The five dashboard gauges.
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
    if (plane.crashed) warn = 'CRASHED — press R';
    else if (plane.stalled) warn = 'STALL — nose down, throttle up';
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
