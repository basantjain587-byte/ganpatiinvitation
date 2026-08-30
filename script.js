(() => {
  "use strict";

  const doors      = document.getElementById('doors');
  const bellBtn    = document.getElementById('bellBtn');
  const site       = document.getElementById('site');
  const bgMusic    = document.getElementById('bgMusic');
  const muteBtn    = document.getElementById('muteBtn');
  const scrollCue  = document.getElementById('scrollCue');
  const timelineEl = document.getElementById('timeline');
  const scroller   = document.getElementById('timelineScroller');
  const dotsWrap   = document.getElementById('timelineDots');
  const cards      = Array.from(document.querySelectorAll('.timeline-card'));
  const petalField = document.getElementById('petalField');

  let opened = false;

  /* ---------- deep, resonant synthesized temple-bell strike (no external audio file needed) ----------
     Modelled on a real bell's inharmonic partial structure (approx ratios of a struck bronze bell)
     with a short bright strike transient and a long natural exponential decay + a touch of reverb. */
  function playBellChime(){
    try{
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      const now = ctx.currentTime;

      const master = ctx.createGain();
      master.gain.value = 0.30; // similar loudness to before — richness comes from the tail, not volume
      master.connect(ctx.destination);

      // two layered convolver reverbs: a short "room" for early reflections (proximity/body)
      // and a longer "hall" tail for the deep, lingering resonance of a temple bell
      const roomConv = ctx.createConvolver();
      const roomLen = Math.floor(ctx.sampleRate * 0.5);
      const roomBuffer = ctx.createBuffer(2, roomLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++){
        const d = roomBuffer.getChannelData(ch);
        for (let i = 0; i < roomLen; i++){
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / roomLen, 1.8);
        }
      }
      roomConv.buffer = roomBuffer;
      const roomGain = ctx.createGain();
      roomGain.gain.value = 0.20;
      roomConv.connect(roomGain).connect(master);

      const hallConv = ctx.createConvolver();
      const hallLen = Math.floor(ctx.sampleRate * 3.2);
      const hallBuffer = ctx.createBuffer(2, hallLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++){
        const d = hallBuffer.getChannelData(ch);
        for (let i = 0; i < hallLen; i++){
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / hallLen, 3.4);
        }
      }
      hallConv.buffer = hallBuffer;
      const hallGain = ctx.createGain();
      hallGain.gain.value = 0.30;
      hallConv.connect(hallGain).connect(master);

      const dry = ctx.createGain();
      dry.gain.value = 0.92;
      dry.connect(master);
      dry.connect(roomConv);
      dry.connect(hallConv);

      // fundamental + inharmonic partials typical of a struck bronze temple bell,
      // with a low sub-partial added beneath the fundamental for extra body/weight
      const partials = [
        { ratio: 0.50, gain: 0.30, decay: 4.2 },
        { ratio: 1.00, gain: 1.00, decay: 4.0 },
        { ratio: 1.99, gain: 0.58, decay: 3.4 },
        { ratio: 2.42, gain: 0.38, decay: 2.8 },
        { ratio: 3.01, gain: 0.24, decay: 2.3 },
        { ratio: 4.12, gain: 0.16, decay: 1.7 },
        { ratio: 5.43, gain: 0.09, decay: 1.2 }
      ];
      const fundamental = 196; // deep G3-ish strike, "large brass bell" register

      partials.forEach(p => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = fundamental * p.ratio;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(p.gain, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
        osc.connect(g).connect(dry);
        osc.start(now);
        osc.stop(now + p.decay + 0.1);
      });

      // bright metallic strike transient (filtered noise burst)
      const noise = ctx.createBufferSource();
      const nBuf = ctx.createBuffer(1, ctx.sampleRate * 0.09, ctx.sampleRate);
      const nData = nBuf.getChannelData(0);
      for (let i = 0; i < nData.length; i++) nData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / nData.length, 1.4);
      noise.buffer = nBuf;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'highpass';
      noiseFilter.frequency.value = 1400;
      const noiseGain = ctx.createGain();
      noiseGain.gain.value = 0.16;
      noise.connect(noiseFilter).connect(noiseGain).connect(dry);
      noise.start(now);

      setTimeout(() => ctx.close().catch(()=>{}), 6000);
    }catch(e){ /* audio not available — silently skip */ }
  }

  /* ---------- gentle marigold petals for the door-opening moment ---------- */
  function releasePetals(){
    if (!petalField) return;
    const count = 16;
    for (let i = 0; i < count; i++){
      const p = document.createElement('span');
      p.className = 'petal';
      const left = Math.random() * 100;
      const size = 7 + Math.random() * 7;
      const duration = 3.2 + Math.random() * 2.2;
      const delay = Math.random() * 0.9;
      p.style.left = left + '%';
      p.style.width = size + 'px';
      p.style.height = size + 'px';
      p.style.animationDuration = duration + 's';
      p.style.animationDelay = delay + 's';
      petalField.appendChild(p);
      setTimeout(() => p.remove(), (duration + delay) * 1000 + 200);
    }
  }

  /* ---------- open sequence: tap → ring → pause → warm glow → doors open + petals → reveal ---------- */
  function openDoors(){
    if (opened) return;
    opened = true;

    // 1. the bell is struck
    doors.classList.add('is-ringing');
    playBellChime();

    // 2. a brief anticipation, then warm light begins in the seam
    setTimeout(() => {
      doors.classList.add('is-glowing');
    }, 650);

    // 3. the doors begin opening, with petals gently released
    setTimeout(() => {
      doors.classList.add('is-opening');
      releasePetals();
    }, 1150);

    // 4. the invitation is revealed
    setTimeout(() => {
      doors.classList.add('is-open');
      doors.setAttribute('aria-hidden', 'true');
      site.removeAttribute('aria-hidden');
      site.classList.add('is-visible');
      document.body.style.overflow = '';
      startMusic();
      initReveals();
    }, 1150 + 1600);
  }

  document.body.style.overflow = 'hidden';

  bellBtn.addEventListener('click', (e) => { e.stopPropagation(); openDoors(); });
  doors.addEventListener('click', openDoors);
  doors.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); openDoors(); }
  });

  /* ---------- background music ---------- */
  let musicMuted = false;
  function startMusic(){
    bgMusic.volume = 0.16;
    const p = bgMusic.play();
    if (p && p.catch) p.catch(() => { /* will resume on next user tap if blocked */ });
  }
  muteBtn.addEventListener('click', () => {
    musicMuted = !musicMuted;
    bgMusic.muted = musicMuted;
    muteBtn.setAttribute('aria-pressed', String(musicMuted));
    if (!musicMuted && bgMusic.paused) bgMusic.play().catch(()=>{});
  });

  /* ---------- scroll cue ---------- */
  scrollCue.addEventListener('click', () => {
    timelineEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- reveal-on-scroll ---------- */
  function initReveals(){
    document.querySelectorAll('.panel').forEach(p => p.classList.add('reveal'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting){
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  }

  /* ---------- timeline: dots + active card tracking ---------- */
  cards.forEach((card, i) => {
    const dot = document.createElement('button');
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', 'Year ' + card.dataset.year);
    dot.addEventListener('click', () => card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }));
    dotsWrap.appendChild(dot);
  });
  const dots = Array.from(dotsWrap.children);

  function setActive(index){
    cards.forEach((c, i) => c.classList.toggle('is-active', i === index));
    dots.forEach((d, i) => d.classList.toggle('is-active', i === index));
  }
  setActive(0);

  let scrollTimeout;
  scroller.addEventListener('scroll', () => {
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      const center = scroller.scrollLeft + scroller.clientWidth / 2;
      let closest = 0, minDist = Infinity;
      cards.forEach((c, i) => {
        const cCenter = c.offsetLeft + c.offsetWidth / 2;
        const dist = Math.abs(cCenter - center);
        if (dist < minDist){ minDist = dist; closest = i; }
      });
      setActive(closest);
    }, 60);
  }, { passive: true });

})();
