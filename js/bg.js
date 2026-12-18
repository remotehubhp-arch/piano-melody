/* Piano Melody — Hiệu ứng nền Khuông nhạc chuyển động (nốt trầm / nốt bổng + phổ phím đàn) */
(() => {
  const canvas = document.getElementById('bg-canvas');
  const loginPage = document.getElementById('login-page');
  if (!canvas || !loginPage) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const STAVES = [
    { name: 'treble', yRatio: 0.27, phase: 0.4, speed: 42, lineColor: [37, 99, 235], noteColor: [37, 99, 235], hiColor: [124, 58, 237] }, // Nốt bổng
    { name: 'bass',   yRatio: 0.73, phase: 2.6, speed: 34, lineColor: [79, 70, 229], noteColor: [79, 70, 229], hiColor: [8, 145, 178] }   // Nốt trầm
  ];
  const LINE_GAP = 10;
  // Cao độ theo nửa dòng kẻ (-3 = rất cao/bổng, +3 = rất thấp/trầm)
  const TREBLE_MELODY = [-2.5, -1.5, -0.5, -2.0, -3.0, -1.0, 0.0, -1.5, -2.5, -0.5, 0.5, -1.0];
  const BASS_MELODY   = [2.5, 1.5, 0.5, 2.0, 3.0, 1.0, 0.0, 2.5, 1.5, 3.0, 1.0, 2.0];

  let w = 0, h = 0, dpr = 1, orbs = [], notes = [], ripples = [], bars = [], lastTs = 0;
  const mouse = { x: -9999, y: -9999, active: false };

  function staffY(staff, x, t) {
    return h * staff.yRatio
      + Math.sin(x * 0.0028 + t * 0.65 + staff.phase) * 14
      + Math.cos(x * 0.0017 - t * 0.42 + staff.phase) * 8;
  }

  function initScene() {
    orbs = [
      { x: w * 0.16, y: h * 0.22, r: Math.max(240, w * 0.26), vx: 18, vy: 12, color: [191, 219, 254], a: 0.45 },
      { x: w * 0.84, y: h * 0.78, r: Math.max(250, w * 0.27), vx: -16, vy: -14, color: [221, 214, 254], a: 0.40 },
      { x: w * 0.72, y: h * 0.18, r: Math.max(190, w * 0.19), vx: -13, vy: 15, color: [165, 243, 252], a: 0.28 }
    ];

    notes = [];
    STAVES.forEach((staff, sIdx) => {
      const seq = sIdx === 0 ? TREBLE_MELODY : BASS_MELODY;
      const spacing = 108;
      const count = Math.max(10, Math.ceil((w + 260) / spacing));
      for (let i = 0; i < count; i++) {
        const pitch1 = seq[i % seq.length];
        const pitch2 = seq[(i + 1) % seq.length];
        const kind = i % 3 === 0 ? 'beamed' : (i % 4 === 2 ? 'half' : 'quarter');
        notes.push({
          sIdx,
          x: i * spacing + (sIdx * 48) - 40,
          pitch: pitch1,
          pitch2,
          kind,
          phase: i * 0.7 + sIdx
        });
      }
    });

    const barCount = Math.max(28, Math.floor(w / 26));
    bars = Array.from({ length: barCount }, (_, i) => ({
      x: (i + 0.5) * (w / barCount),
      norm: i / Math.max(1, barCount - 1), // 0 = trầm (trái), 1 = bổng (phải)
      val: 0.2
    }));
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initScene();
  }

  function drawOrbs(dt, intensity) {
    for (const o of orbs) {
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      if (o.x < -o.r * 0.25 || o.x > w + o.r * 0.25) o.vx *= -1;
      if (o.y < -o.r * 0.25 || o.y > h + o.r * 0.25) o.vy *= -1;

      const [r, g, b] = o.color;
      const grad = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(o.a * intensity).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawDotGrid(t, isLogin) {
    const step = 36;
    const scale = isLogin ? 1 : 0.45;
    for (let gx = step / 2; gx < w; gx += step) {
      for (let gy = step / 2; gy < h; gy += step) {
        let boost = 0;
        if (mouse.active) {
          const dist = Math.hypot(gx - mouse.x, gy - mouse.y);
          if (dist < 150) boost = (1 - dist / 150) * 0.35;
        }
        const a = (0.06 + 0.03 * Math.sin(gx * 0.02 + gy * 0.02 - t * 1.4) + boost) * scale;
        ctx.fillStyle = `rgba(37, 99, 235, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(gx, gy, boost > 0.1 ? 1.9 : 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawStaves(t, isLogin) {
    const scale = isLogin ? 1 : 0.4;
    const stepX = 24;
    for (const staff of STAVES) {
      const [r, g, b] = staff.lineColor;
      for (let line = -2; line <= 2; line++) {
        ctx.beginPath();
        for (let x = 0; x <= w + stepX; x += stepX) {
          const y = staffY(staff, x, t) + line * LINE_GAP;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.14 * scale).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  function drawNoteHead(x, y, filled, colorStr) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.34);
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.8, 4.1, 0, 0, Math.PI * 2);
    if (filled) {
      ctx.fillStyle = colorStr;
      ctx.fill();
    } else {
      ctx.strokeStyle = colorStr;
      ctx.lineWidth = 1.9;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLedger(x, cy, pitch, colorStr) {
    if (Math.abs(pitch) < 2.6) return;
    const ly = cy + (pitch > 0 ? 3 : -3) * LINE_GAP;
    ctx.strokeStyle = colorStr;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 10, ly);
    ctx.lineTo(x + 10, ly);
    ctx.stroke();
  }

  function drawNotes(dt, t, isLogin) {
    const alphaScale = isLogin ? 1 : 0.36;
    const centerX = w * 0.5;
    let bassEnergy = 0, trebleEnergy = 0;

    // Đường quét nhịp nhẹ ở giữa màn hình
    const scanGrad = ctx.createLinearGradient(centerX - 40, 0, centerX + 40, 0);
    scanGrad.addColorStop(0, 'rgba(37, 99, 235, 0)');
    scanGrad.addColorStop(0.5, `rgba(37, 99, 235, ${(0.06 * alphaScale).toFixed(3)})`);
    scanGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
    ctx.fillStyle = scanGrad;
    ctx.fillRect(centerX - 40, 0, 80, h);

    for (const n of notes) {
      const staff = STAVES[n.sIdx];
      n.x -= staff.speed * dt;
      if (n.x < -80) n.x += (notes.length / 2) * 108;

      const cy = staffY(staff, n.x, t);
      const ny = cy + n.pitch * LINE_GAP + Math.sin(t * 2.2 + n.phase) * 1.5;

      // Sáng lên khi đi qua vùng giữa (như đang được đánh đàn) hoặc gần chuột
      const centerDist = Math.abs(n.x - centerX);
      const activePlay = centerDist < 95 ? (1 - centerDist / 95) : 0;
      if (activePlay > 0) {
        if (n.sIdx === 0) trebleEnergy = Math.max(trebleEnergy, activePlay);
        else bassEnergy = Math.max(bassEnergy, activePlay);
      }

      let hover = 0;
      if (mouse.active) {
        const md = Math.hypot(n.x - mouse.x, ny - mouse.y);
        if (md < 120) hover = 1 - md / 120;
      }

      const boost = Math.min(1, activePlay * 0.9 + hover);
      const [r0, g0, b0] = staff.noteColor;
      const [r1, g1, b1] = staff.hiColor;
      const r = Math.round(r0 + (r1 - r0) * boost);
      const g = Math.round(g0 + (g1 - g0) * boost);
      const b = Math.round(b0 + (b1 - b0) * boost);
      const a = (0.30 + boost * 0.55) * alphaScale;
      const colorStr = `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;

      if (boost > 0.15) {
        const halo = ctx.createRadialGradient(n.x, ny, 2, n.x, ny, 22);
        halo.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(boost * 0.28 * alphaScale).toFixed(3)})`);
        halo.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(n.x, ny, 22, 0, Math.PI * 2);
        ctx.fill();
      }

      const stemUp = n.kind === 'beamed' ? (n.pitch + n.pitch2) / 2 >= 0 : n.pitch >= 0;
      const stemH = 26;

      if (n.kind === 'beamed') {
        const x2 = n.x + 24;
        const cy2 = staffY(staff, x2, t);
        const ny2 = cy2 + n.pitch2 * LINE_GAP + Math.sin(t * 2.2 + n.phase + 0.4) * 1.5;
        drawLedger(n.x, cy, n.pitch, colorStr);
        drawLedger(x2, cy2, n.pitch2, colorStr);
        drawNoteHead(n.x, ny, true, colorStr);
        drawNoteHead(x2, ny2, true, colorStr);

        const sx1 = stemUp ? n.x + 5 : n.x - 5;
        const sx2 = stemUp ? x2 + 5 : x2 - 5;
        const tipY1 = stemUp ? ny - stemH : ny + stemH;
        const tipY2 = stemUp ? ny2 - stemH : ny2 + stemH;

        ctx.strokeStyle = colorStr;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(sx1, ny); ctx.lineTo(sx1, tipY1);
        ctx.moveTo(sx2, ny2); ctx.lineTo(sx2, tipY2);
        ctx.stroke();

        // Thanh nối móc đơn (beam) nghiêng theo độ cao trầm/bổng
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(sx1, tipY1);
        ctx.lineTo(sx2, tipY2);
        ctx.stroke();
      } else {
        drawLedger(n.x, cy, n.pitch, colorStr);
        drawNoteHead(n.x, ny, n.kind === 'quarter', colorStr);
        const sx = stemUp ? n.x + 5 : n.x - 5;
        const tipY = stemUp ? ny - stemH : ny + stemH;
        ctx.strokeStyle = colorStr;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(sx, ny);
        ctx.lineTo(sx, tipY);
        ctx.stroke();
      }
    }

    return { bassEnergy, trebleEnergy };
  }

  function drawBottomSpectrum(dt, t, energy, isLogin) {
    const scale = isLogin ? 1 : 0.35;
    const barW = Math.max(4, Math.min(8, w / bars.length * 0.48));
    for (let i = 0; i < bars.length; i++) {
      const bar = bars[i];
      // Nốt trầm ảnh hưởng bên trái, nốt bổng ảnh hưởng bên phải
      const bassWave = (1 - bar.norm) * (0.28 + energy.bassEnergy * 0.65) * (0.6 + 0.4 * Math.sin(t * 2.4 + i * 0.35));
      const trebleWave = bar.norm * (0.26 + energy.trebleEnergy * 0.65) * (0.6 + 0.4 * Math.cos(t * 3.1 - i * 0.45));
      let hover = 0;
      if (mouse.active) {
        const d = Math.abs(bar.x - mouse.x);
        if (d < 120) hover = (1 - d / 120) * 0.55;
      }
      const target = Math.min(1, bassWave + trebleWave + hover);
      bar.val += (target - bar.val) * Math.min(1, dt * 8);

      const bh = (8 + bar.val * (isLogin ? 38 : 22));
      const r = Math.round(37 + bar.norm * 87);
      const g = Math.round(99 - bar.norm * 20);
      const b = Math.round(235);
      const a = (0.10 + bar.val * 0.24) * scale;

      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(bar.x - barW / 2, h - bh, barW, bh, barW / 2);
      else ctx.rect(bar.x - barW / 2, h - bh, barW, bh);
      ctx.fill();
    }
  }

  function drawRipples(dt, isLogin) {
    const scale = isLogin ? 1 : 0.5;
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 140 * dt;
      rp.a -= 0.5 * dt;
      if (rp.a <= 0) { ripples.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(${rp.color[0]}, ${rp.color[1]}, ${rp.color[2]}, ${(rp.a * scale).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function frame(ts) {
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    const t = ts * 0.001;
    const isLogin = !loginPage.hidden;

    ctx.clearRect(0, 0, w, h);
    drawOrbs(dt, isLogin ? 1 : 0.72);
    drawDotGrid(t, isLogin);
    drawStaves(t, isLogin);
    const energy = drawNotes(dt, t, isLogin);
    drawBottomSpectrum(dt, t, energy, isLogin);
    drawRipples(dt, isLogin);

    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; });
  window.addEventListener('pointerleave', () => { mouse.active = false; });
  window.addEventListener('pointerdown', e => {
    if (e.target.closest('.login-card, .card, .sidebar, .topbar, .modal')) return;
    const isHigh = e.clientY < h * 0.5;
    ripples.push({ x: e.clientX, y: e.clientY, r: 8, a: 0.5, color: isHigh ? [37, 99, 235] : [124, 58, 237] });
  });

  resize();
  requestAnimationFrame(frame);
})();
