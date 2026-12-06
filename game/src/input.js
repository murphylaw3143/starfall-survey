// Keyboard + mouse input, kept apart from the simulation so the autopilot
// used by the screenshot scenes can drive the same ship.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    mouse: { x: 0, y: 0, clicked: false, worldX: 0, worldY: 0 },
    pressed: new Set(),
    axis() {
      let x = 0;
      let y = 0;
      if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) x -= 1;
      if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) x += 1;
      if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) y -= 1;
      if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) y += 1;
      return { x, y };
    },
    consume(code) {
      if (input.pressed.has(code)) {
        input.pressed.delete(code);
        return true;
      }
      return false;
    },
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    input.mouse.clicked = true;
  });
  return input;
}
