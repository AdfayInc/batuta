// La punta de la batuta, con estela de tinta.
export class Baton {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.trail = [];
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = this.w * dpr;
    this.canvas.height = this.h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // p = {x, y} normalizado, o null para ocultar
  draw(p, now, hot = false) {
    const { ctx, w, h } = this;
    ctx.clearRect(0, 0, w, h);
    if (!p) {
      this.trail.length = 0;
      return;
    }
    const x = p.x * w;
    const y = p.y * h;
    const last = this.trail[this.trail.length - 1];
    if (last && Math.hypot(x - last.x, y - last.y) > Math.min(w, h) * 0.3) this.trail.length = 0;
    this.trail.push({ x, y, t: now });
    while (this.trail.length && now - this.trail[0].t > 260) this.trail.shift();
    if (!this.reduced && this.trail.length > 1) {
      ctx.lineCap = 'round';
      for (let i = 1; i < this.trail.length; i++) {
        const a = this.trail[i - 1];
        const b = this.trail[i];
        const k = i / this.trail.length;
        ctx.strokeStyle = `rgba(0,0,0,${0.32 * k})`;
        ctx.lineWidth = 1 + 4 * k;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
    // anillo blanco con borde negro: se ve sobre el papel y sobre las respuestas negras
    const r = hot ? 14 : 11;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = hot ? '#000' : 'rgba(255,255,255,0.9)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = hot ? '#fff' : '#000';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = hot ? '#fff' : '#000';
    ctx.fill();
  }
}
