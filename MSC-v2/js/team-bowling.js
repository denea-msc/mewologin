(() => {
  const section = document.getElementById('mscTeamSection');
  const stage = document.getElementById('mscTeamStage');
  const canvas = document.getElementById('mscTeamComposite');
  const toggle = document.getElementById('mscTeamBowling');
  const shuffle = document.getElementById('mscTeamShuffle');
  const status = document.getElementById('mscTeamStatus');
  if (!section || !stage || !canvas || !toggle) return;

  const settings = window.MSC_TEAM.bowling || {};
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const lane = document.createElement('div');
  lane.className = 'msc-bowling-lane';
  lane.hidden = true;
  const ball = document.createElement('button');
  ball.className = 'msc-bowling-ball';
  ball.type = 'button';
  ball.setAttribute('aria-label', 'Roll the bowling ball');
  const frames = Array.from({ length: 6 }, (_, index) => {
    const image = new Image();
    image.alt = '';
    image.draggable = false;
    image.dataset.frame = String(index + 1);
    image.classList.toggle('is-current', index === 0);
    ball.append(image);
    return image;
  });
  const hint = document.createElement('button');
  hint.type = 'button';
  hint.className = 'msc-bowling-hint';
  hint.textContent = 'Click the ball to roll!';
  const replay = document.createElement('button');
  replay.className = 'msc-team-shuffle msc-bowling-replay';
  replay.type = 'button';
  replay.textContent = 'Roll again';
  replay.hidden = true;
  lane.append(ball, hint, replay);
  canvas.after(lane);

  let state = 'off';
  let generation = 0;
  let frameRequest = 0;
  let animations = [];
  let loading;
  const peopleById = new Map(window.MSC_TEAM.members.map(person => [person.id, person]));
  const portraits = () => [...canvas.querySelectorAll('.msc-team-member')];
  function clearReactions() {
    portraits().forEach(portrait => { delete portrait.dataset.bowlingReaction; });
  }
  function react(portrait) {
    if (portrait) portrait.dataset.bowlingReaction = 's';
  }
  function prepareReactions() {
    return Promise.all(portraits().map(portrait => {
      let reaction = portrait.querySelector('.msc-team-reaction');
      if (!reaction) {
        reaction = new Image();
        reaction.className = 'msc-team-reaction';
        reaction.alt = '';
        reaction.draggable = false;
        portrait.append(reaction);
      }
      const person = peopleById.get(portrait.dataset.member);
      reaction.src = person.reactionImage;
      return reaction.decode();
    }));
  }
  const announce = text => { if (status) status.textContent = text; };
  function setState(value) {
    state = value;
    section.dataset.bowlingState = value;
  }
  function cancelAnimations() {
    cancelAnimationFrame(frameRequest);
    animations.forEach(animation => animation.cancel());
    animations = [];
  }
  function animate(element, frames, options) {
    const animation = element.animate(frames, options);
    animations.push(animation);
    return animation;
  }
  function showFrame(index) {
    frames.forEach((image, current) => { image.classList.toggle('is-current', current === index); });
  }
  function measure() {
    if (state !== 'off') {
      // Reference proportions: ball diameter ~19% of the visible team width,
      // with a clear approach gap of ~17% between the portraits and the ball.
      const config = window.MSC_TEAM;
      const canvasRatio = config.width / (config.width + 85);
      const widthLimit = Math.max(240, (innerHeight - 180) /
        (.8 * canvasRatio * (config.height / config.width + .375)));
      stage.style.setProperty('--bowling-width-limit', `${widthLimit}px`);
      const visibleWidth = canvas.offsetWidth * .8;
      stage.style.setProperty('--bowling-ball-size', `${visibleWidth * .21}px`);
      const availableLane = innerHeight - 150 - canvas.offsetHeight * 1.012;
      stage.style.setProperty('--bowling-lane-height', `${Math.max(160, Math.min(visibleWidth * .375, availableLane))}px`);
      stage.style.setProperty('--bowling-shrink-gap', `${canvas.offsetHeight * -.012}px`);
    }
  }
  new ResizeObserver(measure).observe(canvas);

  function resetRound() {
    cancelAnimations();
    clearReactions();
    ball.style.removeProperty('translate');
    portraits().forEach(portrait => { delete portrait.dataset.bowlingRole; });
    showFrame(0);
    ball.disabled = false;
    ball.hidden = false;
    hint.hidden = false;
    hint.disabled = false;
    replay.hidden = true;
    setState('ready');
  }
  function exit() {
    generation++;
    cancelAnimations();
    clearReactions();
    ball.style.removeProperty('translate');
    setState('off');
    section.classList.remove('is-bowling');
    canvas.dataset.bowling = 'false';
    canvas.style.cursor = '';
    stage.style.removeProperty('--bowling-shrink-gap');
    stage.style.removeProperty('--bowling-width-limit');
    stage.style.removeProperty('--bowling-ball-size');
    stage.style.removeProperty('--bowling-lane-height');
    portraits().forEach(portrait => {
      portrait.disabled = false;
      delete portrait.dataset.bowlingRole;
    });
    lane.hidden = true;
    toggle.textContent = 'Bowling';
    toggle.setAttribute('aria-pressed', 'false');
    toggle.removeAttribute('aria-busy');
    if (shuffle) shuffle.disabled = false;
    announce('Team portraits restored.');
  }
  async function enter() {
    const current = ++generation;
    setState('loading');
    toggle.setAttribute('aria-busy', 'true');
    toggle.textContent = 'Loading bowling…';
    toggle.setAttribute('aria-pressed', 'true');
    canvas.dataset.bowling = 'true';
    canvas.dispatchEvent(new Event('msc:bowling'));
    portraits().forEach(portrait => { portrait.disabled = true; });
    if (shuffle) shuffle.disabled = true;
    // Load these six assets only when the game is opened, not on page load.
    if (!loading) {
      frames.forEach((image, index) => { image.src = `assets/team/bowling/ball-${index + 1}.png`; });
      loading = Promise.all(frames.map(image => image.decode())).catch(error => {
        loading = null;
        throw error;
      });
    }
    try {
      await Promise.all([loading, prepareReactions()]);
      if (generation !== current) return;
      toggle.removeAttribute('aria-busy');
      toggle.textContent = 'Exit bowling';
      resetRound();
      measure();
      lane.hidden = false;
      setState('entering');
      ball.disabled = true;
      hint.disabled = true;
      section.classList.add('is-bowling');
      measure();
      const entrance = animate(ball, [{ opacity: 0, translate: '0 28px' }, { opacity: 1, translate: '0 0' }],
        { duration: reducedMotion.matches ? 1 : 600, easing: 'ease-out' });
      const controls = stage.querySelector('.msc-team-controls');
      const playHeight = canvas.offsetHeight * 1.012 + lane.offsetHeight + (controls?.offsetHeight || 0) + 16;
      const topGap = Math.max(90, innerHeight - playHeight - 40);
      window.scrollTo({ top: canvas.getBoundingClientRect().top + scrollY - topGap,
        behavior: reducedMotion.matches ? 'instant' : 'smooth' });
      await entrance.finished;
      if (generation !== current) return;
      setState('ready');
      ball.disabled = false;
      hint.disabled = false;
      announce('Bowling ready. Click the ball to roll.');
    } catch {
      if (generation !== current) return;
      exit();
      announce('The bowling images could not load. Please try Bowling again.');
    }
  }

  function choosePins() {
    const all = portraits();
    const selected = new Set(Array.isArray(settings.hitIds) ? settings.hitIds : []);
    const specified = all.filter(portrait => selected.has(portrait.dataset.member));
    if (specified.length) return specified;
    const escapeRatio = Math.max(0, Math.min(1, settings.escapeRatio ?? .75));
    const count = Math.max(1, all.length - Math.round(all.length * escapeRatio));
    // Consider each local neighbourhood, then randomize among the tightest ones.
    // A distant anchor can no longer leave a loose group spread across the collage.
    const centers = all.map(portrait => {
      const rect = portrait.getBoundingClientRect();
      return { portrait, x: rect.left + rect.width / 2, y: rect.top + rect.height * .35 };
    });
    const unique = new Map();
    for (const anchor of centers) {
      const group = [...centers].sort((a, b) =>
        Math.hypot(a.x - anchor.x, a.y - anchor.y) - Math.hypot(b.x - anchor.x, b.y - anchor.y)).slice(0, count);
      const diameter = Math.max(...group.flatMap(a => group.map(b => Math.hypot(a.x - b.x, a.y - b.y))));
      const key = group.map(item => item.portrait.dataset.member).sort().join(',');
      unique.set(key, { group, diameter });
    }
    const candidates = [...unique.values()].sort((a, b) => a.diameter - b.diameter);
    const compact = candidates.filter(candidate => candidate.diameter <= candidates[0].diameter * 1.15);
    return compact[Math.floor(Math.random() * compact.length)].group.map(item => item.portrait);
  }

  function fall(portrait, index, delay = 0) {
    portrait.dataset.bowlingRole = 'fallen';
    const mirror = portrait.dataset.flip === 'true' ? 'scaleX(-1)' : 'scaleX(1)';
    const lean = index % 2 ? 5 : -5;
    return animate(portrait, [
      { transform: `perspective(700px) rotateX(0deg) rotateZ(0deg) scaleY(1) ${mirror}`, opacity: 1, offset: 0 },
      { transform: `perspective(700px) rotateX(-12deg) rotateZ(${lean / 2}deg) scaleY(1) ${mirror}`, opacity: 1, offset: .18 },
      { transform: `perspective(700px) rotateX(83deg) rotateZ(${lean}deg) scaleY(.65) ${mirror}`, opacity: 1, offset: .8 },
      { transform: `perspective(700px) rotateX(78deg) rotateZ(${lean}deg) scaleY(.65) ${mirror}`, opacity: 1, offset: 1 }
    ], { duration: reducedMotion.matches ? 100 : 720, delay: reducedMotion.matches ? 0 : delay, easing: 'ease-out', fill: 'forwards' });
  }

  function makeRollPath(start, pins, bounds) {
    const rects = pins.map(portrait => portrait.getBoundingClientRect());
    const center = {
      x: (Math.min(...rects.map(rect => rect.left)) + Math.max(...rects.map(rect => rect.right))) / 2,
      y: (Math.min(...rects.map(rect => rect.top)) + Math.max(...rects.map(rect => rect.bottom))) / 2
    };
    const endX = center.x - start.x;
    const endY = center.y - start.y;
    const hook = Math.min(70, bounds.width * .1);
    // Original six-step hook, aimed once at the center of the remaining group.
    const points = [
      [0, 0, 1], [endX * .1 + hook * .45, endY * .2, .88],
      [endX * .3 + hook, endY * .4, .75], [endX * .55 + hook * .8, endY * .6, .62],
      [endX * .8 + hook * .35, endY * .8, .48], [endX, endY, .391]
    ];
    return { center, keyframes: points.map(([x, y, scale], index) => ({
      transform: `translate(${x}px, ${y}px) scale(${scale})`, offset: index / 5
    })) };
  }

  async function roll() {
    if (state !== 'ready') return;
    const current = ++generation;
    cancelAnimations();
    // Preserve the idle sway position so clicking never snaps the ball sideways.
    ball.style.translate = getComputedStyle(ball).translate;
    setState('rolling');
    ball.disabled = true;
    hint.hidden = true;
    const all = portraits();
    const pins = choosePins();
    const pinSet = new Set(pins);
    const bounds = canvas.getBoundingClientRect();
    const ballBounds = ball.getBoundingClientRect();
    const startX = ballBounds.left + ballBounds.width / 2;
    const startY = ballBounds.top + ballBounds.height / 2;
    const path = makeRollPath({ x: startX, y: startY }, pins, bounds);
    const escapees = all.filter(portrait => !pinSet.has(portrait));
    // Keep the last runner beside the pins, randomizing among the closest neighbours.
    const nearby = escapees.map(portrait => {
      const rect = portrait.getBoundingClientRect();
      return { portrait, distance: Math.hypot(rect.left + rect.width / 2 - path.center.x,
        rect.top + rect.height / 2 - path.center.y) };
    }).sort((a, b) => a.distance - b.distance).slice(0, 3);
    const lateRunner = nearby[Math.floor(Math.random() * nearby.length)]?.portrait;
    const firstRunAt = 2500;
    const earlyGoneAt = escapees.length > 1 ? firstRunAt + 1000 : 0;
    const lateStartsAt = earlyGoneAt + 1500;
    const allGoneAt = lateRunner ? lateStartsAt + 1000 : 0;
    const pinsReactAt = allGoneAt;
    const timeScale = reducedMotion.matches ? .1 : 1;
    const duration = Math.max(4000, pinsReactAt + 650) / 1.1 * timeScale;
    function updateReactions(elapsed) {
      escapees.forEach(portrait => {
        if (portrait !== lateRunner || elapsed >= earlyGoneAt) react(portrait);
      });
      if (elapsed >= pinsReactAt) pins.forEach(react);
    }
    updateReactions(0);
    all.forEach(portrait => {
      portrait.dataset.bowlingRole = pinSet.has(portrait) ? 'pin' : 'escape';
      if (pinSet.has(portrait)) return;
      const rect = portrait.getBoundingClientRect();
      const side = rect.left + rect.width / 2 < bounds.left + bounds.width / 2 ? -1 : 1;
      animate(portrait, [
        { translate: '0 0', opacity: 1, rotate: '0deg' },
        { translate: `${side * (bounds.width * .65 + rect.width)}px -12px`, opacity: 0, rotate: `${side * 9}deg` }
      ], { duration: 1000 * timeScale, delay: (portrait === lateRunner ? lateStartsAt : firstRunAt) * timeScale,
        easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    });
    const motion = animate(ball, path.keyframes, { duration, easing: 'linear', fill: 'forwards' });
    function updateFrame() {
      if (generation !== current) return;
      const progress = Math.min(1, Number(motion.currentTime || 0) / duration);
      updateReactions(Number(motion.currentTime || 0) / timeScale);
      showFrame(Math.min(5, Math.floor(progress * 6)));
      if (progress < 1) frameRequest = requestAnimationFrame(updateFrame);
    }
    frameRequest = requestAnimationFrame(updateFrame);
    announce('Rolling! The team is making a run for it.');
    try {
      await motion.finished;
      if (generation !== current) return;
      cancelAnimationFrame(frameRequest);
      showFrame(5);
      updateReactions(duration / timeScale);
      // Contact produces a short chain reaction, not a route between individual faces.
      const orderedPins = [...pins].sort((a, b) => {
        const distance = portrait => {
          const rect = portrait.getBoundingClientRect();
          return Math.hypot(rect.left + rect.width / 2 - path.center.x,
            rect.top + rect.height / 2 - path.center.y);
        };
        return distance(a) - distance(b);
      });
      const hits = orderedPins.map((portrait, index) => fall(portrait, index, index * 20));
      await Promise.all(hits.map(animation => animation.finished));
      if (generation !== current) return;
      ball.hidden = true;
      replay.hidden = false;
      setState('finished');
      announce(`${pins.length} team members stayed behind! Roll again for a new round.`);
      replay.focus({ preventScroll: true });
    } catch { /* Exiting cancels the round and restores every portrait. */ }
  }

  toggle.addEventListener('click', () => { if (state === 'off') enter(); else exit(); });
  ball.addEventListener('click', roll);
  hint.addEventListener('click', roll);
  replay.addEventListener('click', () => { generation++; resetRound(); announce('Ready for another roll.'); ball.focus({ preventScroll: true }); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && state !== 'off') { exit(); toggle.focus({ preventScroll: true }); }
  });
})();
