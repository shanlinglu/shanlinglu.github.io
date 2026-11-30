interface CollisionState {
  x: number;
  X: number;
  v: number;
  V: number;
  time: number;
  displayTime: number;
  kind: string;
}

const lightWidth = 0.4;
const initialHeavy = 2.6; // Effective coordinate: heavy left edge minus light width.

function collisions(mass: number) {
  const states: CollisionState[] = [{x: 1, X: initialHeavy, v: 0, V: -1, time: 0, displayTime: 0, kind: '初始状态'}];
  while (true) {
    const current = states[states.length - 1];
    const wall = current.v < 0 ? current.x / -current.v : Infinity;
    const blocks = current.v > current.V ? Math.max(0, current.X - current.x) / (current.v - current.V) : Infinity;
    const dt = Math.min(wall, blocks);
    if (!Number.isFinite(dt)) return states;
    const next = {...current, x: current.x + dt * current.v, X: current.X + dt * current.V,
      time: current.time + dt, displayTime: current.displayTime + Math.max(110, Math.min(1600, dt * 900))};
    if (wall < blocks) {
      next.x = 0;
      next.v = -current.v;
      next.kind = '轻块撞墙';
    } else {
      next.X = next.x;
      next.v = ((1 - mass) * current.v + 2 * mass * current.V) / (1 + mass);
      next.V = (2 * current.v + (mass - 1) * current.V) / (1 + mass);
      next.kind = '两块相撞';
    }
    states.push(next);
  }
}

export function mountCollisionLab(lab: HTMLElement) {
  const find = <T extends Element = HTMLElement>(name: string) => lab.querySelector<T>('[data-' + name + ']')!;
  const ratio = find<HTMLSelectElement>('ratio');
  const speed = find<HTMLSelectElement>('speed');
  const play = find<HTMLButtonElement>('play');
  const step = find<HTMLButtonElement>('step');
  const finish = find<HTMLButtonElement>('finish');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const format = (n: number) => Number(n.toPrecision(6)).toString().replace('-', '−');
  const coordinates = (x: number, y: number) => x.toFixed(3) + ' ' + y.toFixed(3);
  const setPath = (name: string, d: string) => find(name).setAttribute('d', d);
  const dotAt = (name: string, x: number, y: number) => find(name).setAttribute('transform', 'translate(' + coordinates(x, y) + ')');
  let states: CollisionState[] = [];
  let index = 0;
  let progress = 0;
  let mass = Number(ratio.value);
  let wantsPlay = !reducedMotion.matches;
  let visible = false;
  let raf = 0;
  let previousFrame = 0;
  let drawnIndex = -1;
  let velocityPoints: string[] = [];
  let mirrorRays: string[] = [];
  let mirrorStride = 1;

  // Equal units in q and Q. Unfolding keeps q = 1, at x = 34 + 30.
  const mirrorTop = 12, mirrorBottom = 172, originX = 34, originY = 92, mirrorScale = 30;
  const pathX = originX + mirrorScale;
  const mirrorY = (time: number) => originY - mirrorScale * Math.sqrt(mass) * (initialHeavy - time);
  const inFrame = (y: number) => y >= mirrorTop && y <= mirrorBottom;
  const clampY = (y: number) => Math.max(mirrorTop, Math.min(mirrorBottom, y));

  const velocityPixel = (s: CollisionState) => coordinates(95 + 65 * s.v / Math.sqrt(mass), 94 - 65 * s.V);
  function ray(theta: number) {
    const dx = Math.sin(theta), dy = -Math.cos(theta);
    const toRight = dx > 0 ? (176 - originX) / dx : Infinity;
    const toHorizontal = dy < 0 ? (mirrorTop - originY) / dy : (mirrorBottom - originY) / dy;
    const length = Math.min(toRight, toHorizontal);
    return 'M' + coordinates(originX, originY) + 'L' + coordinates(originX + length * dx, originY + length * dy);
  }

  function restart(autoplay: boolean) {
    mass = Number(ratio.value);
    states = collisions(mass);
    index = 0;
    progress = 0;
    drawnIndex = -1;
    wantsPlay = autoplay;
    velocityPoints = states.map(velocityPixel);
    const alpha = Math.atan(1 / Math.sqrt(mass));
    mirrorRays = states.map((_, k) => ray(k * alpha));
    mirrorStride = Math.max(1, Math.ceil((states.length - 1) / 32));
    setPath('contact-axis', 'M' + coordinates(95 - 68 * Math.sin(alpha), 94 + 68 * Math.cos(alpha)) +
      'L' + coordinates(95 + 68 * Math.sin(alpha), 94 - 68 * Math.cos(alpha)));
    render();
    updatePlayback();
  }

  function render() {
    while (index + 1 < states.length && states[index + 1].displayTime <= progress) index++;
    const last = index === states.length - 1;
    const state = states[index], next = states[index + 1];
    const fraction = last ? 0 : (progress - state.displayTime) / (next.displayTime - state.displayTime);
    const time = last ? state.time : state.time + fraction * (next.time - state.time);
    const x = state.x + state.v * (time - state.time), X = state.X + state.V * (time - state.time);

    // Magnify both free distances by the same continuously varying scale near the wall.
    const zoom = 355 / Math.max(0.025, 1.25 * X + 0.25);
    const lightLeft = 32 + zoom * x;
    const heavyLeft = 32 + 40 + zoom * X;
    dotAt('light', lightLeft, 0);
    dotAt('heavy', heavyLeft, 0);
    find('scale').textContent = format(80 / zoom) + ' 长度单位';
    find('time').textContent = format(time);
    find('light-position').textContent = format(x);
    find('heavy-position').textContent = format(X + lightWidth);

    const positionY = mirrorY(time);
    const visibleY = clampY(positionY);
    dotAt('position-dot', pathX, visibleY);
    find('position-dot').setAttribute('visibility', inFrame(positionY) ? 'visible' : 'hidden');
    setPath('travelled', 'M' + coordinates(pathX, clampY(mirrorY(0))) + 'V' + visibleY.toFixed(3));
    const offscreen = positionY < mirrorTop ? 'M59 11l5 -5 5 5' : positionY > mirrorBottom ? 'M59 173l5 5 5 -5' : '';
    setPath('offscreen', offscreen);
    const location = positionY < mirrorTop ? '光点在画面上方，向下驶入。' :
      positionY > mirrorBottom ? '光点已从画面下方驶出。' : '光点沿竖线向下。';
    const note = location + (mirrorStride > 1 ? '较早的镜面每 ' + mirrorStride + ' 面留一线。' :
      last ? '所有镜面均已展开。' : '灰虚线是下一面镜子。');
    if (find('fan-note').textContent !== note) find('fan-note').textContent = note;
    const hitType = index === 0 ? '初始状态' : state.kind;
    find('event').textContent = last ? hitType + ' · 后续无碰撞' : hitType;

    if (drawnIndex !== index) {
      const rootMass = Math.sqrt(mass);
      find('count').textContent = String(index);
      find('light-velocity').textContent = format(state.v);
      find('heavy-velocity').textContent = format(state.V);
      find('estimate').textContent = last ? 'π 估值 ' + format(index / rootMass) : '终值待定';
      const points = velocityPoints.slice(Math.max(0, index - 8), index + 1);
      setPath('velocity-trail', 'M' + points.join('L'));
      dotAt('velocity-dot', 95 + 65 * state.v / rootMass, 94 - 65 * state.V);
      const crossedRays = mirrorRays.slice(0, index).filter((_, k) => k % mirrorStride === 0 || k >= index - 3);
      setPath('fan', crossedRays.length ? crossedRays.join(' ') : mirrorRays[0]);
      setPath('selected-ray', index ? mirrorRays[index] : '');
      setPath('next-ray', mirrorRays[index + 1] ?? '');
      const hitY = mirrorY(state.time);
      find('last-hit').setAttribute('cy', clampY(hitY).toFixed(3));
      find('last-hit').setAttribute('visibility', index && inFrame(hitY) ? 'visible' : 'hidden');
      const motion = (v: number, start: number, y: number) => v === 0 ? '' : 'M' + start + ' ' + y +
        'h' + 20 * Math.sign(v) + 'm' + (-5 * Math.sign(v)) + ' -4l' + 5 * Math.sign(v) + ' 4l' + (-5 * Math.sign(v)) + ' 4';
      setPath('light-arrow', motion(state.v, 20, 72));
      setPath('heavy-arrow', motion(state.V, 35, 41));
      step.disabled = finish.disabled = last;
      drawnIndex = index;
    }
    if (last) wantsPlay = false;
    play.textContent = last ? '从头播放' : wantsPlay && visible ? '暂停' : '播放';
  }

  function ready() {
    return wantsPlay && visible && !document.hidden && !lab.closest('details:not([open])');
  }

  function tick(now: number) {
    raf = 0;
    if (!ready()) return;
    if (previousFrame) progress = Math.min(states[states.length - 1].displayTime, progress + Math.min(75, now - previousFrame) * Number(speed.value));
    previousFrame = now;
    render();
    if (ready()) raf = requestAnimationFrame(tick);
  }

  function updatePlayback() {
    if (!states.length && visible && !document.hidden && !lab.closest('details:not([open])')) {
      restart(!reducedMotion.matches);
      return;
    }
    if (!states.length) return;
    if (raf) cancelAnimationFrame(raf);
    raf = previousFrame = 0;
    render();
    if (ready()) raf = requestAnimationFrame(tick);
  }

  for (const details of document.querySelectorAll('details')) {
    if (details.contains(lab)) details.addEventListener('toggle', updatePlayback);
  }
  document.addEventListener('visibilitychange', updatePlayback);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) { wantsPlay = false; updatePlayback(); }
  });
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; updatePlayback(); });
  observer.observe(lab);
  play.addEventListener('click', () => {
    if (!states.length || index === states.length - 1) restart(true);
    else { wantsPlay = !wantsPlay; updatePlayback(); }
  });
  function goTo(target: number) {
    wantsPlay = false;
    progress = states[target].displayTime;
    updatePlayback();
  }
  step.addEventListener('click', () => { if (states.length) goTo(Math.min(index + 1, states.length - 1)); });
  finish.addEventListener('click', () => { if (states.length) goTo(states.length - 1); });
  find('reset').addEventListener('click', () => restart(false));
  ratio.addEventListener('change', () => restart(false));
}
