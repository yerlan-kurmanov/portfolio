// The SVG stays in the layout. Only render the light effects while they are moving.
(() => {
  const home = document.getElementById('home');
  const mark = home.querySelector('.mark');
  const face = mark.querySelector('.mark-face');
  const canvas = mark.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!ctx || typeof Path2D === 'undefined') return;

  // Two closed paths from monogram.svg in its 425 × 425 viewBox.
  function contour(points, start, end) {
    const path = new Path2D();
    path.moveTo(...points[0]);
    let length = 0;
    const edges = [];
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1];
      const dx = points[i][0] - x, dy = points[i][1] - y;
      const size = Math.hypot(dx, dy);
      edges.push({x, y, dx, dy, from: length, size});
      length += size;
      path.lineTo(...points[i]);
    }
    path.closePath();
    return {path, start, end, length, edges};
  }
  const shapes = [
    contour([[283.357,0],[70.8526,212.504],[283.35,425],[0,425],[0,0],[283.357,0]], 340, 2070),
    contour([[319.026,0],[425,0],[425,35.212],[265.852,194.361],[283.863,212.37],
      [425,71.786],[425,177.269],[336.88,265.389],[354.361,282.867],
      [425,212.228],[425,424.998],[318.749,425],[106.387,212.638],[319.026,0]], 2180, 4260)
  ];
  const logo = new Path2D();
  shapes.forEach(shape => logo.addPath(shape.path));
  const clamp = x => Math.max(0, Math.min(1, x));
  function ramp(t, a, b) {
    const x = clamp((t - a) / (b - a));
    return x * x * (3 - 2 * x);
  }
  function tip(shape, time) {
    const progress = clamp((time - shape.start) / (shape.end - shape.start));
    const distance = shape.length * progress;
    const e = shape.edges.find(edge => distance <= edge.from + edge.size) || shape.edges.at(-1);
    const u = clamp((distance - e.from) / e.size);
    return {x: e.x + e.dx * u, y: e.y + e.dy * u, distance,
      flash: Math.max(0, 1 - Math.min(u, 1 - u) * e.size / 40)};
  }

  function stroke(path, color, width, alpha) {
    ctx.globalAlpha = clamp(alpha);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke(path);
  }
  function glow(x, y, rx, ry, power, tint = '42,241,229') {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, 'rgba(' + tint + ',1)');
    light.addColorStop(.26, 'rgba(' + tint + ',.43)');
    light.addColorStop(.59, 'rgba(' + tint + ',.1)');
    light.addColorStop(1, 'rgba(' + tint + ',0)');
    ctx.fillStyle = light;
    ctx.globalAlpha = clamp(power);
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  function flare(x, y, scale, power) {
    glow(x, y, 67 * scale, 65 * scale, .38 * power);
    glow(x, y, 119 * scale, 2.3 * scale, .88 * power, '106,227,255');
    glow(x, y, 47 * scale, 8 * scale, .58 * power);
    glow(x, y, 1.8 * scale, 31 * scale, .66 * power);
    glow(x, y, 15 * scale, 15 * scale, power, '184,255,252');
    glow(x, y, 6 * scale, 6 * scale, power, '255,255,255');
  }
  function projector(x, y, t, power) {
    glow(x, y, 66, 17, power * .48);
    for (let i = 0; i < 3; i++) {
      const ring = new Path2D();
      const radius = 15 + i * 10;
      ring.ellipse(x, y - 4 - i * 1.7, radius, radius * .24, 0, 0, Math.PI * 2);
      ctx.setLineDash(i === 2 ? [3, 5] : [radius * 1.9, radius * .56]);
      ctx.lineDashOffset = t * (i === 1 ? -.064 : .05);
      stroke(ring, '#7afff4', i === 1 ? 1.45 : .9, power * (i === 2 ? .39 : .78));
    }
    ctx.setLineDash([]);
    flare(x, y, .58, power);
  }

  function beam(x, y, p, t, power, active) {
    const ray = new Path2D();
    ray.moveTo(x, y);
    ray.lineTo(p.x, p.y);
    stroke(ray, '#00ddd7', 12, .045 * power);
    stroke(ray, '#00fff1', 4.5, .18 * power);
    stroke(ray, '#acfffb', 1.25 * lineScale, .92 * power);
    // Tiny hot particles cool and fall away from the moving contact point.
    for (let i = 0; i < 32; i++) {
      const age = t / 245 + i * .618;
      const life = age % 1;
      const origin = tip(active, t - 245 * life);
      const angle = i * 2.4 + Math.floor(age) * .93;
      const reach = 30 + (i * 19) % 82;
      const dx = Math.cos(angle) * reach, dy = Math.sin(angle) * reach - 17;
      const px = origin.x + dx * life, py = origin.y + dy * life + life * life * 27;
      const spark = new Path2D();
      spark.moveTo(px, py);
      spark.lineTo(px - dx * .055, py - (dy + 54 * life) * .055);
      stroke(spark, i % 3 ? '#6fffee' : '#eaffff', 1.5, power * (1 - life) ** 1.65);
    }
    flare(p.x, p.y, 1 + p.flash * .48 + .06 * Math.sin(t * .03), power);
  }

  // Clipped light travels diagonally across the finished artwork.
  function sweep(progress, power) {
    const x = -180 + progress * 910;
    ctx.save();
    ctx.clip(logo);
    const band = ctx.createLinearGradient(x - 110, 0, x + 110, 57);
    band.addColorStop(0, '#00cbbc00');
    band.addColorStop(.36, '#31f6e544');
    band.addColorStop(.53, '#b9fffa99');
    band.addColorStop(.56, '#72f7e95c');
    band.addColorStop(1, '#00cbbc00');
    ctx.globalAlpha = power;
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, 425, 425);
    ctx.restore();
    stroke(logo, band, 2.6, power);
    for (const shape of shapes) {
      for (const e of shape.edges) {
        const u = (x + 7 - e.x - e.y * .259) / (e.dx + e.dy * .259);
        if (u > 0 && u < 1) flare(e.x + u * e.dx, e.y + u * e.dy, .48, power * .8);
      }
    }
  }
  function drawIntro(t) {
    const fade = 1 - ramp(t, 4300, 5210);
    const active = t < 2125 ? shapes[0] : shapes[1];
    const p = tip(active, t);
    const power = ramp(t, 120, 340) * (1 - ramp(t, 4280, 4560));
    const x = 214 + 84 * Math.sin(t * .00148 + .35);
    const y = -74 + 8 * Math.cos(t * .0023);
    ctx.globalCompositeOperation = 'source-over';
    for (const shape of shapes) {
      const fill = ramp(t, shape.end - 540, shape.end + 245);
      ctx.globalAlpha = .25 * (.13 * ramp(t, 0, 660) + .87 * fill);
      ctx.fillStyle = '#52afab';
      ctx.fill(shape.path);
      ctx.save();
      ctx.clip(shape.path);
      ctx.globalAlpha = .105 * fade * fill;
      ctx.fillStyle = '#7ffff4';
      for (let i = 0; i < 425; i += 6) ctx.fillRect(0, i, 425, .85);
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const shape of shapes) {
      const at = tip(shape, t);
      if (at.distance <= 0) continue;
      ctx.setLineDash(t < shape.end ? [at.distance, 5000] : []);
      stroke(shape.path, '#00c9bd', 8, .045 * fade);
      stroke(shape.path, '#5cfff1', 1.65 * lineScale, .64 * fade);
      if (t >= shape.end) continue;
      const tail = Math.min(95, at.distance);
      ctx.setLineDash([tail, 5000]);
      ctx.lineDashOffset = tail - at.distance;
      stroke(shape.path, '#53fef2', 4, power * .36);
      stroke(shape.path, '#edffff', 1.65, power);
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
    }
    if (t > 2070 && t < 2180) p.x = 283.357 + 35.669 * ramp(t, 2070, 2180);
    if (t < 4560) {
      beam(x, y, p, t, power, active);
      projector(x, y, t, ramp(t, 0, 260) * (1 - ramp(t, 4250, 4560)));
    }
    if (t > 4210) sweep((t - 4210) / 990, .8);
  }

  // Render the neon tube once, then mask it by distance to the pointer.
  const brand = getComputedStyle(mark).getPropertyValue('--teal').trim() || '#52afab';
  const lightMap = document.createElement('canvas');
  function buildLightMap() {
    if (lightMap.width === canvas.width) return;
    lightMap.width = lightMap.height = canvas.width;
    const light = lightMap.getContext('2d');
    const scale = canvas.width / 680;
    light.setTransform(ctx.getTransform());
    light.lineJoin = 'round';
    light.shadowColor = brand;
    for (const [blur, width, color, alpha] of [
      [38, 8, brand, .42], [18, 4, '#53eadd', .67],
      [7, 2.6, '#61fff0', .94], [2, 1.4, '#ddfffb', 1]
    ]) {
      light.shadowBlur = blur * scale;
      light.strokeStyle = color;
      light.globalAlpha = alpha;
      light.lineWidth = width * lineScale;
      light.stroke(logo);
    }
  }

  // A sparse, fixed set of points keeps the network stable as the light moves.
  const points = [];
  for (let row = 0; row < 10; row++) {
    for (let column = 0; column < 10; column++) {
      const i = row * 10 + column;
      const x = 21 + column * 42 + 15 * Math.sin(i * 79.31);
      const y = 20 + row * 42 + 15 * Math.sin(i * 8.43);
      if (!ctx.isPointInPath(logo, x, y)) continue;
      const neighbors = points.filter(p => Math.hypot(x - p.x, y - p.y) < 66);
      points.push({x, y, neighbors});
    }
  }
  const pointer = {x: 0, y: 0, active: false};
  let x = 0, y = 0, strength = 0, lastTime, touchTimer, depth;

  // Keep the hit area still while the artwork and its light turn together.
  function tilt() {
    const dx = (x / 212.5 - 1) * strength;
    const dy = (y / 212.5 - 1) * strength;
    const angle = Math.min(17, Math.hypot(dx, dy) * 14);
    face.style.transform = `perspective(${depth}px) translate(${dx * 2.4}%, ${dy * 2.4}%) rotate3d(${-dy}, ${dx}, 0, ${angle}deg)`;
  }

  function neon() {
    buildLightMap();
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(lightMap, -127.5, -127.5, 680, 680);
    const focus = ctx.createRadialGradient(x, y, 0, x, y, 276);
    focus.addColorStop(0, '#fff');
    focus.addColorStop(.24, '#fffffff5');
    focus.addColorStop(.7, '#ffffff83');
    focus.addColorStop(1, '#ffffff52');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.globalAlpha = strength;
    ctx.fillStyle = focus;
    ctx.fillRect(-128, -128, 681, 681);
    ctx.globalCompositeOperation = 'lighter';
    ctx.save();
    ctx.clip(logo);
    glow(x, y, 174, 174, .26 * strength, '82,219,209');
    for (const p of points) {
      p.brightness = (1 - ramp(Math.hypot(p.x - x, p.y - y), 15, 162)) * strength;
      if (p.brightness < .01) continue;
      for (const n of p.neighbors) {
        const intensity = Math.min(n.brightness, p.brightness);
        if (intensity < .01) continue;
        const link = new Path2D();
        link.moveTo(p.x, p.y);
        link.lineTo(n.x, n.y);
        stroke(link, '#81fff3', .92 * lineScale, intensity * .54);
      }
      glow(p.x, p.y, 9, 9, .54 * p.brightness);
      ctx.globalAlpha = p.brightness;
      ctx.fillStyle = '#e4fffe';
      ctx.beginPath();
      ctx.arc(p.x, p.y, (1.1 + p.brightness * 1.4) * lineScale, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
    // Highlight the nearest point on each stroke, including the inner cuts.
    for (const shape of shapes) {
      for (const edge of shape.edges) {
        const {x: ax, y: ay, dx, dy, size} = edge;
        const u = clamp(((x - ax) * dx + (y - ay) * dy) / (size * size));
        const px = ax + dx * u, py = ay + dy * u;
        const brightness = (1 - ramp(Math.hypot(px - x, py - y), 0, 126)) * strength;
        if (brightness < .01) continue;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.atan2(dy, dx));
        glow(0, 0, 110, 34, .51 * brightness);
        glow(0, 0, 68, 4, .76 * brightness, '173,255,246');
        ctx.restore();
      }
    }
    ctx.restore();
  }

  let frame, mode, start, lineScale;
  function stop() {
    cancelAnimationFrame(frame);
    frame = null;
    mode = null;
    strength = 0;
    face.style.removeProperty('transform');
    canvas.hidden = true;
    mark.classList.remove('tracing');
  }
  function schedule() {
    if (frame == null) frame = requestAnimationFrame(paint);
  }
  function paint(now) {
    frame = null;
    if (home.hidden || reduced.matches) return stop();
    const t = Math.max(0, now - start);
    if (mode === 'intro' && (t >= 5210 || !home.classList.contains('playing'))) {
      stop();
      if (pointer.active) play('neon');
      return;
    }
    ctx.clearRect(-128, -128, 681, 681);
    if (mode === 'intro') {
      drawIntro(t);
      schedule();
      return;
    }
    const dt = Math.max(1, now - lastTime);
    lastTime = now;
    const follow = 1 - Math.exp(-dt / 58);
    x += (pointer.x - x) * follow;
    y += (pointer.y - y) * follow;
    const target = pointer.active ? 1 : 0;
    strength += (target - strength) * (1 - Math.exp(-dt / (target ? 82 : 115)));
    if (!target && strength < .01) return stop();
    tilt();
    neon();
    // No work while the pointer is still.
    if (Math.abs(target - strength) > .005 || Math.hypot(pointer.x - x, pointer.y - y) > .2) schedule();
  }
  function play(next) {
    if (reduced.matches || home.hidden || mode === 'intro') return;
    if (mode === 'neon') {
      if (frame == null) lastTime = performance.now();
      schedule();
      return;
    }
    mode = next;
    x = pointer.x;
    y = pointer.y;
    depth = Math.max(280, mark.offsetWidth * 2.15);
    lineScale = Math.min(2.5, Math.max(1, 300 / mark.offsetWidth));
    const pixels = Math.max(680, Math.min(1440, Math.round(mark.offsetWidth * 1.6 * Math.min(devicePixelRatio, 2))));
    canvas.width = canvas.height = pixels;
    ctx.setTransform(pixels / 680, 0, 0, pixels / 680, pixels * .1875, pixels * .1875);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.globalCompositeOperation = 'lighter';
    lastTime = start = performance.now();
    canvas.hidden = false;
    mark.classList.toggle('tracing', mode === 'intro');
    schedule();
  }
  function track(event) {
    if (event.pointerType === 'touch' && event.type === 'pointerenter') return;
    clearTimeout(touchTimer);
    const rect = mark.getBoundingClientRect();
    pointer.x = 425 * clamp((event.clientX - rect.left) / rect.width);
    pointer.y = 425 * clamp((event.clientY - rect.top) / rect.height);
    pointer.active = true;
    if (mode === 'intro' && event.type === 'pointerdown') stop();
    play('neon');
  }
  function release() {
    pointer.active = false;
    if (mode === 'neon') play('neon');
  }
  function reset() {
    clearTimeout(touchTimer);
    pointer.active = false;
    stop();
  }
  if (home.classList.contains('playing')) play('intro');
  for (const event of ['pointerenter', 'pointermove', 'pointerdown']) mark.addEventListener(event, track);
  mark.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'touch') release();
  });
  mark.addEventListener('pointerup', event => {
    if (event.pointerType === 'touch') touchTimer = setTimeout(release, 900);
  });
  mark.addEventListener('pointercancel', release);
  window.addEventListener('blur', release);
  window.addEventListener('hashchange', reset);
  reduced.addEventListener('change', reset);
})();
