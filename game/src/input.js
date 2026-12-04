// NUSANTARA DEEP FIELD — input keyboard + mouse (satu tugas: masukan saja).
// Edge-triggered "pressed" dikonsumsi tiap frame oleh main.js (clearPressed).

export class Input {
  constructor() {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false };
  }

  attach(canvas) {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); });
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      this.mouse.clicked = true;
    });
  }

  held(code) { return this.keys.has(code); }
  wasPressed(code) { return this.pressed.has(code); }
  clearPressed() { this.pressed.clear(); this.mouse.clicked = false; }

  // Aksi gabungan (WASD + panah) yang dipakai world.js / main.js.
  get thrust() { return this.held('KeyW') || this.held('ArrowUp'); }
  get brake() { return this.held('KeyS') || this.held('ArrowDown'); }
  get turnLeft() { return this.held('KeyA') || this.held('ArrowLeft'); }
  get turnRight() { return this.held('KeyD') || this.held('ArrowRight'); }
  get scan() { return this.held('Space'); }
  get dock() { return this.wasPressed('KeyE'); }
  get map() { return this.wasPressed('KeyM'); }
  get pause() { return this.wasPressed('KeyP') || this.wasPressed('Escape'); }
  get restart() { return this.wasPressed('KeyR'); }
  get start() { return this.wasPressed('Enter') || this.mouse.clicked; }
}
