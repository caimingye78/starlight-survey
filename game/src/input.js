// Starlight Survey — keyboard and mouse input.
// WASD / arrows thrust, E (or Space) scans, P pauses, M mutes,
// R restarts, Enter starts. The mouse only aims the scan pulse:
// click anywhere to ping the nearest site in range.

export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    scan: false, pause: false, mute: false, restart: false, start: false,
    mouseX: 0, mouseY: 0, mouseClicked: false,
  };
}

export function bindInput(input, canvas) {
  const keys = new Set();
  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    keys.add(e.key.toLowerCase());
    if (e.key === 'Enter') input.start = true;
    if (e.key.toLowerCase() === 'p') input.pause = true;
    if (e.key.toLowerCase() === 'm') input.mute = true;
    if (e.key.toLowerCase() === 'r') input.restart = true;
    sync();
  };
  const up = (e) => {
    keys.delete(e.key.toLowerCase());
    sync();
  };
  const sync = () => {
    input.up = keys.has('w') || keys.has('arrowup');
    input.down = keys.has('s') || keys.has('arrowdown');
    input.left = keys.has('a') || keys.has('arrowleft');
    input.right = keys.has('d') || keys.has('arrowright');
    input.scan = keys.has('e') || keys.has(' ');
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - rect.left;
    input.mouseY = e.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - rect.left;
    input.mouseY = e.clientY - rect.top;
    input.mouseClicked = true;
  });
}

export function clearEdgeTriggers(input) {
  input.pause = false;
  input.mute = false;
  input.restart = false;
  input.start = false;
  input.mouseClicked = false;
}
