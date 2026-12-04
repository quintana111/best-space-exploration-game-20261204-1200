// input.js — keyboard + mouse state only. No game logic.
// bindInput(canvas, camera) returns a polled input object the loop reads
// every frame. Camera is { x, y } = world coords of the view's top-left
// corner (main.js keeps it centred on the ship); it is read live, so the
// caller may mutate it and mouse world coords stay correct.

const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'ShiftLeft', 'ShiftRight', 'KeyE', 'Space', 'KeyM', 'KeyR', 'KeyP', 'Escape', 'Enter',
]);

export function bindInput(canvas, camera) {
  const keys = new Set();
  const pressed = new Set(); // just-pressed edges, cleared by endFrame()
  const clicks = []; // queued { x, y, worldX, worldY, button }
  const mouse = { x: 0, y: 0, worldX: 0, worldY: 0, down: false };

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function toWorld(p) {
    const cx = camera && typeof camera.x === 'number' ? camera.x : 0;
    const cy = camera && typeof camera.y === 'number' ? camera.y : 0;
    return { worldX: p.x + cx, worldY: p.y + cy };
  }

  function onKeyDown(event) {
    if (!GAME_KEYS.has(event.code)) return;
    event.preventDefault();
    if (!event.repeat && !keys.has(event.code)) pressed.add(event.code);
    keys.add(event.code);
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onMouseMove(event) {
    const p = canvasPos(event);
    mouse.x = p.x;
    mouse.y = p.y;
    const w = toWorld(p);
    mouse.worldX = w.worldX;
    mouse.worldY = w.worldY;
  }

  function onMouseDown(event) {
    const p = canvasPos(event);
    mouse.x = p.x;
    mouse.y = p.y;
    const w = toWorld(p);
    mouse.worldX = w.worldX;
    mouse.worldY = w.worldY;
    mouse.down = true;
    clicks.push({ x: p.x, y: p.y, worldX: w.worldX, worldY: w.worldY, button: event.button });
  }

  function onMouseUp() {
    mouse.down = false;
  }

  function onBlur() {
    keys.clear();
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  const input = {
    keys,
    pressed,
    mouse,
    clicks,
    held(code) { return keys.has(code); },
    // Edge: true once for the frame the key went down, then consumed.
    justPressed(code) {
      if (pressed.has(code)) { pressed.delete(code); return true; }
      return false;
    },
    wasPressed(code) { return pressed.has(code); },
    // Next queued click (or null). Clicks carry world coords via camera.
    takeClick() { return clicks.shift() || null; },
    peekClick() { return clicks[0] || null; },
    clearClicks() { clicks.length = 0; },
    // Ship-control snapshot in ship.js's input contract.
    poll() {
      const left = keys.has('KeyA') || keys.has('ArrowLeft');
      const right = keys.has('KeyD') || keys.has('ArrowRight');
      return {
        thrust: keys.has('KeyW') || keys.has('ArrowUp'),
        brake: keys.has('KeyS') || keys.has('ArrowDown'),
        boost: keys.has('ShiftLeft') || keys.has('ShiftRight'),
        left,
        right,
        rotate: (right ? 1 : 0) - (left ? 1 : 0),
      };
    },
    get scanHeld() { return keys.has('KeyE') || keys.has('Space'); },
    get thrustHeld() { return keys.has('KeyW') || keys.has('ArrowUp'); },
    // Call at the end of each frame so just-pressed edges last one frame.
    endFrame() { pressed.clear(); },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
    },
  };
  return input;
}

export default bindInput;
