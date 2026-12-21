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
    image.hidden = index !== 0;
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
  const portraits = () => [...canvas.querySelectorAll('.msc-team-member')];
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
    frames.forEach((image, current) => { image.hidden = current !== index; });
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
      stage.style.setProperty('--bowling-lane-height', `${visibleWidth * .375}px`);
      stage.style.setProperty('--bowling-shrink-gap', `${canvas.offsetHeight * .2}px`);
    }
  }
  new ResizeObserver(measure).observe(canvas);

  function resetRound() {
    cancelAnimations();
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
    toggle.textContent = 'Exit bowling';
    toggle.setAttribute('aria-pressed', 'true');
    canvas.dataset.bowling = 'true';
    canvas.dispatchEvent(new Event('msc:bowling'));
    portraits().forEach(portrait => { portrait.disabled = true; });
    if (shuffle) shuffle.disabled = true;
    // Load these six assets only when the game is opened, not on page load.
    if (!loading) {
      frames.forEach((image, index) => { image.src = `assets/bowling/ball-${index + 1}.png`; });
      loading = Promise.all(frames.map(image => image.decode())).catch(error => {
        loading = null;
        throw error;
      });
    }
    try {
      await loading;
      if (generation !== current) return;
      toggle.removeAttribute('aria-busy');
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
      const playHeight = canvas.offsetHeight * .8 + lane.offsetHeight + (controls?.offsetHeight || 0) + 16;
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

  function randomOrder(values) {
    const result = [...values];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  function choosePins() {
    const all = portraits();
    const selected = new Set(Array.isArray(settings.hitIds) ? settings.hitIds : []);
    const specified = all.filter(portrait => selected.has(portrait.dataset.member));
    if (specified.length) return specified;
    const escapeRatio = Math.max(0, Math.min(1, settings.escapeRatio ?? .75));
    return randomOrder(all).slice(0, Math.max(1, all.length - Math.round(all.length * escapeRatio)));
  }
  async function roll() {
    if (state !== 'ready') return;
    const current = ++generation;
    cancelAnimations();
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
    // Aim at an actual remaining portrait, so shuffled rounds still connect.
    const target = [...pins].sort((a, b) => {
      const ar = a.getBoundingClientRect(), br = b.getBoundingClientRect();
      return Math.abs(ar.left + ar.width / 2 - startX) - Math.abs(br.left + br.width / 2 - startX);
    })[0].getBoundingClientRect();
    const endX = target.left + target.width / 2 - startX;
    const endY = target.top + target.height * .55 - startY;
    const hook = Math.min(70, bounds.width * .1);
    const duration = reducedMotion.matches ? 180 : 1800;
    all.forEach((portrait, index) => {
      portrait.dataset.bowlingRole = pinSet.has(portrait) ? 'pin' : 'escape';
      if (pinSet.has(portrait)) return;
      const rect = portrait.getBoundingClientRect();
      const side = rect.left + rect.width / 2 < bounds.left + bounds.width / 2 ? -1 : 1;
      animate(portrait, [
        { translate: '0 0', opacity: 1, rotate: '0deg' },
        { translate: `${side * (bounds.width * .65 + rect.width)}px -12px`, opacity: 0, rotate: `${side * 9}deg` }
      ], { duration: reducedMotion.matches ? 150 : 880, delay: reducedMotion.matches ? 0 : (index % 5) * 24,
        easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    });
    const path = [
      [0, 0, 1], [endX * .1 + hook * .45, endY * .2, .88],
      [endX * .3 + hook, endY * .4, .75], [endX * .55 + hook * .8, endY * .6, .62],
      [endX * .8 + hook * .35, endY * .8, .48], [endX, endY, .34]
    ];
    const motion = animate(ball, path.map(([x, y, scale], index) => ({
      transform: `translate(${x}px, ${y}px) scale(${scale})`, offset: index / 5
    })), { duration, easing: 'linear', fill: 'forwards' });
    function updateFrame() {
      if (generation !== current) return;
      const progress = Math.min(1, Number(motion.currentTime || 0) / duration);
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
      const hits = pins.map((portrait, index) => {
        portrait.dataset.bowlingRole = 'fallen';
        const mirror = portrait.dataset.flip === 'true' ? 'scaleX(-1)' : 'scaleX(1)';
        const lean = index % 2 ? 5 : -5;
        return animate(portrait, [
          { transform: `perspective(700px) rotateX(0deg) rotateZ(0deg) scaleY(1) ${mirror}`, opacity: 1, offset: 0 },
          { transform: `perspective(700px) rotateX(-12deg) rotateZ(${lean / 2}deg) scaleY(1) ${mirror}`, opacity: 1, offset: .18 },
          { transform: `perspective(700px) rotateX(83deg) rotateZ(${lean}deg) scaleY(.65) ${mirror}`, opacity: 1, offset: .8 },
          { transform: `perspective(700px) rotateX(78deg) rotateZ(${lean}deg) scaleY(.65) ${mirror}`, opacity: 1, offset: 1 }
        ], { duration: reducedMotion.matches ? 100 : 720, easing: 'ease-out', fill: 'forwards' });
      });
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
