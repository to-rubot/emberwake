// input.js — keyboard and mouse state for the whole game.
// Movement is held-key state; actions (gather, swing, eat, build) are
// edge-triggered presses queued for the update loop to consume once.

export function createInput(canvas) {
  const held = new Set();
  const pressed = [];
  const mouse = { x: 640, y: 360, down: false, clicked: false };

  const onKeyDown = (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.push(event.code);
    held.add(event.code);
  };
  const onKeyUp = (event) => held.delete(event.code);
  const onMouseMove = (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  };
  const onMouseDown = () => { mouse.down = true; mouse.clicked = true; };
  const onMouseUp = () => { mouse.down = false; };
  const onBlur = () => { held.clear(); mouse.down = false; };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return {
    mouse,
    isHeld: (...codes) => codes.some((code) => held.has(code)),
    takePresses: () => pressed.splice(0, pressed.length),
    takeClick: () => {
      const was = mouse.clicked;
      mouse.clicked = false;
      return was;
    },
    moveAxis: () => {
      const x = (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0)
        - (held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0);
      const y = (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0)
        - (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0);
      const len = Math.hypot(x, y) || 1;
      return { x: x / len, y: y / len, active: x !== 0 || y !== 0 };
    },
  };
}
