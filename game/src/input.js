// LUU VAN 09: THE LAST SKYWAY - input.
// One clear job: read the keyboard and the mouse, and hand the game a
// clean control state. Control scheme (from the brief):
//   W/S pitch up/down, A/D bank left/right,
//   ArrowUp/Down pitch, ArrowLeft/Right heading,
//   Shift throttle up, Ctrl throttle down, Space airbrake,
//   C camera, R restart, Esc pause.
// Mouse: dragging orbits the chase camera (view only, per Vu's control
// spec - it never flies the plane). Press M to toggle an optional
// mouse-heading mode, where moving the cursor steers the heading.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    pitch: 0, // -1..1, positive pulls the nose up
    roll: 0, // -1..1, positive rolls right
    yaw: 0, // -1..1, positive yaws right
    throttleUp: false,
    throttleDown: false,
    airbrake: false,
    // Mouse look: drag to orbit the chase camera around the plane.
    lookX: 0,
    lookY: 0,
    dragging: false,
    // Optional mouse-heading mode (off by default).
    mouseHeading: false,
    mouseSteer: 0, // -1..1 from the cursor offset, when enabled
  };
  let pressed = new Set();

  function norm(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }
  function down(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    keys.add(norm(e));
    pressed.add(norm(e));
  }
  function up(e) {
    keys.delete(norm(e));
  }
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => keys.clear());

  let lastX = 0;
  let lastY = 0;
  canvas.addEventListener('mousedown', (e) => {
    state.dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });
  window.addEventListener('mouseup', () => (state.dragging = false));
  window.addEventListener('mousemove', (e) => {
    if (state.dragging) {
      state.lookX += (e.clientX - lastX) * 0.003;
      // Clamp the orbit tight: beyond ~34 deg the camera swings far
      // enough to the side that the plane slides out of frame, and a
      // drag must never hide the aircraft. The orbit may glance to
      // the side but must stay behind the plane.
      state.lookX = Math.max(-0.6, Math.min(0.6, state.lookX));
      state.lookY += (e.clientY - lastY) * 0.003;
      state.lookY = Math.max(-0.6, Math.min(0.9, state.lookY));
      lastX = e.clientX;
      lastY = e.clientY;
    }
    // Optional mouse-heading: the cursor offset from screen centre
    // steers the heading. Only when the mode is toggled on.
    if (state.mouseHeading) {
      const dx = (e.clientX / window.innerWidth - 0.5) * 2;
      state.mouseSteer = Math.max(-1, Math.min(1, dx));
    } else {
      state.mouseSteer = 0;
    }
  });

  function update() {
    const k = keys;
    // W/S pitch, A/D bank. ArrowUp/Down also pitch, ArrowLeft/Right yaw.
    const pitchUp = k.has('w') || k.has('ArrowUp');
    const pitchDown = k.has('s') || k.has('ArrowDown');
    const rollLeft = k.has('a');
    const rollRight = k.has('d');
    state.pitch = (pitchUp ? 1 : 0) - (pitchDown ? 1 : 0);
    state.roll = (rollRight ? 1 : 0) - (rollLeft ? 1 : 0);
    const yawLeft = k.has('ArrowLeft');
    const yawRight = k.has('ArrowRight');
    state.yaw = (yawRight ? 1 : 0) - (yawLeft ? 1 : 0);
    if (state.mouseHeading) state.yaw = state.mouseSteer;
    // Shift throttle up, Ctrl throttle down, Space airbrake.
    state.throttleUp = k.has('Shift');
    state.throttleDown = k.has('Control');
    state.airbrake = k.has(' ');
    // The camera look drifts back to centre once the drag ends, so a
    // flicked view settles instead of staying cocked to one side.
    if (!state.dragging) {
      state.lookX *= 0.94;
      state.lookY *= 0.94;
      if (Math.abs(state.lookX) < 0.005) state.lookX = 0;
      if (Math.abs(state.lookY) < 0.005) state.lookY = 0;
    }
  }

  // True once for the frame the key went down, then cleared.
  function wasPressed(key) {
    return pressed.has(key);
  }
  function endFrame() {
    pressed.clear();
  }

  return { state, update, wasPressed, endFrame };
}
