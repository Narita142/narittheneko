class DCLogic {
  setState(o) { Object.assign(this.state, o); this.render(); }
  render() { const v = this.renderVals(); this.vals = v; this.binds.forEach((b) => b(v)); }
  mount(root) {
    this.binds = [];
    const fill = (t, v) => t.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => v[k] ?? '');
    const first = this.renderVals();
    root.querySelectorAll('*').forEach((el) => {
      [...el.attributes].forEach((a) => {
        if (!a.value.includes('{{')) return;
        const name = a.name, t = a.value;
        el.removeAttribute(name);
        if (name.startsWith('on')) {
          const key = t.replace(/[{}\s]/g, ''), type = name === 'onchange' ? 'input' : name.slice(2);
          el.addEventListener(type, (e) => this.vals[key] && this.vals[key](e));
        } else this.binds.push((v) => { const x = fill(t, v); if (el.getAttribute(name) !== x) el.setAttribute(name, x); if (name === 'value') el.value = x; });
      });
      el.childNodes.forEach((n) => {
        if (n.nodeType !== 3 || !n.nodeValue.includes('{{')) return;
        const t = n.nodeValue;
        this.binds.push((v) => { const x = fill(t, v); if (n.nodeValue !== x) n.nodeValue = x; });
      });
    });
    this.vals = first; this.render();
    if (this.componentDidMount) this.componentDidMount();
  }
}
class Component extends DCLogic {
state = { lang: 'vi', started: false, typing: false, muted: false, vol: 20, clock: '', view: '', pic: '1', card: '', copied: false, min: '', loop: '1', t: 0, d: 0, pop: '', playing: false, tab: 'm' };
tone(f, at, len, type, to) {
  if (this.state.muted) return;
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    const c = this.ac || (this.ac = new C());
    if (c.state !== 'running') { c.resume(); return; }
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + len);
  } catch (e) {}
}
play(notes, type) { notes.forEach(([f, at]) => this.tone(f, at, .14, type)); }
audio(on) {
  const a = document.querySelector('audio');
  if (!a) return;
  if (!on) { a.pause(); this.setState({ playing: false }); return; }
  a.volume = this.state.vol / 100;
  const p = a.play();
  if (p) p.then(() => this.setState({ playing: true })).catch(() => { this.tried = false; });
}
watch() {
  const els = [...document.querySelectorAll('.bg .pair>div, .bg section>div')];
  els.forEach((w) => { w.dataset.w = '1'; });
  this.fold = () => {
    const y = window.scrollY || 0;
    if (y > 80 && !this.folded) { this.folded = true; this.setState({ min: '1' }); }
    else if (y <= 20 && this.folded) { this.folded = false; this.setState({ min: '' }); }
  };
  window.addEventListener('scroll', this.fold, { passive: true });
  this.check = () => els.forEach((w) => {
    let top = -(window.scrollY || 0);
    for (let n = w; n; n = n.offsetParent) top += n.offsetTop;
    const h = w.offsetHeight;
    const view = window.innerHeight - 56;
    const r = (Math.min(top + h, view) - Math.max(top, 0)) / Math.min(h, view);
    if (r >= 0.3 && w.dataset.w !== '2') {
      w.dataset.w = '2';
      const now = Date.now();
      if (window.scrollY > 0 && now - (this.snd || 0) > 600) { this.snd = now; this.tone(420, 0, .12, 'sine', 700); }
    } else if (r < 0.15 && w.dataset.w === '2') w.dataset.w = '3';
  });
  window.addEventListener('scroll', this.check, { passive: true });
  window.addEventListener('resize', this.check);
  this.check();
}
componentWillUnmount() { clearInterval(this.timer); window.removeEventListener('scroll', this.check); window.removeEventListener('scroll', this.fold); window.removeEventListener('resize', this.check); }
componentDidMount() {
  const tick = () => this.setState({ clock: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) });
  tick(); this.timer = setInterval(tick, 20000);
  const m = document.querySelector('audio');
  if (m) m.onended = () => this.setState({ playing: false });
  if (m) m.ontimeupdate = m.onloadedmetadata = () => this.setState({ t: m.currentTime, d: m.duration || 0 });
}
drag(e) {
  if (e.target.closest('button')) return;
  const box = e.currentTarget.parentElement, r = box.getBoundingClientRect();
  const dx = e.clientX - r.left, dy = e.clientY - r.top;
  box.style.animation = 'none';
  const move = (ev) => {
    box.style.right = 'auto';
    box.style.left = Math.max(0, Math.min(window.innerWidth - r.width, ev.clientX - dx)) + 'px';
    box.style.top = Math.max(0, Math.min(window.innerHeight - 36, ev.clientY - dy)) + 'px';
  };
  const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
}
signIn() {
  if (this.state.typing) return;
  this.tried = true;
  this.audio(true);
  this.setState({ typing: true });
  for (let i = 0; i < 8; i++) this.tone(900 + i * 40, i * .15, .06, 'square');
  this.play([[523, 1.8], [659, 1.92], [784, 2.04], [1047, 2.16]], 'triangle');
  setTimeout(() => this.setState({ started: true }), 1400);
  setTimeout(() => this.watch(), 4400);
}
scramble(lang) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  clearInterval(this.scr);
  if (this.words) this.words.forEach(([n, t]) => { n.nodeValue = t; });
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&$@?<>/=+*';
  this.words = [...document.querySelectorAll('.bg span.' + lang)].map((el) => el.firstChild).filter((n) => n && n.nodeType === 3).map((n) => [n, n.nodeValue]);
  let step = 0;
  const draw = () => {
    const p = step / 22;
    this.words.forEach(([n, t]) => {
      const done = Math.floor(t.length * p);
      n.nodeValue = t.slice(0, done) + [...t.slice(done)].map((c) => c === ' ' ? ' ' : chars[Math.floor(Math.random() * chars.length)]).join('');
    });
    if (step % 3 === 0) this.tone(600 + Math.random() * 900, 0, .04, 'square');
    if (step++ >= 22) clearInterval(this.scr);
  };
  draw();
  this.scr = setInterval(draw, 40);
}
goTo(id) {
  if (id === 'about') { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
renderVals() {
  const fmt = (x) => Math.floor(x / 60) + ':' + String(Math.floor(x % 60)).padStart(2, '0');
  const { lang, started, muted } = this.state, vi = lang === 'vi';
  return {
    drag: (e) => this.drag(e), typing: this.state.typing ? 'typing' : '', signIn: () => this.signIn(), toTop: () => this.goTo('about'), clock: this.state.clock, view: this.state.view, pic: this.state.pic, view1: () => this.setState({ view: '1', pic: '1' }), view2: () => this.setState({ view: '1', pic: '2' }), closeView: () => this.setState({ view: '0' }),
    card: this.state.card, cardTitle: this.state.card + '.txt',
    cardText: this.state.card === 'discord' ? 'narisnowhair' : 'khanhnguyenn953@gmail.com',
    copyLabel: this.state.copied ? '✓' : (vi ? 'Sao chép' : 'Copy'),
    open_discord: () => this.setState({ card: 'discord', copied: false }),
    open_email: () => this.setState({ card: 'email', copied: false }),
    closeCard: () => this.setState({ card: '' }),
    copy: () => { const t = this.state.card === 'discord' ? 'narisnowhair' : 'khanhnguyenn953@gmail.com'; try { navigator.clipboard.writeText(t).then(() => this.setState({ copied: true }), () => {}); } catch (e) {} }, min: this.state.min, loop: this.state.loop, miniIcon: this.state.min ? '□' : '−',
    shrink: () => this.setState({ min: this.state.min ? '' : '1' }),
    toggleLoop: () => { const on = !this.state.loop; document.querySelector('audio').loop = on; this.setState({ loop: on ? '1' : '' }); }, openMusic: () => this.setState({ pop: this.state.pop === '1' ? '0' : '1' }), closeMusic: () => this.setState({ pop: '0' }),
    spin: this.state.playing ? 'on' : '', cur: Math.floor(this.state.t), dur: Math.floor(this.state.d), curText: fmt(this.state.t), durText: fmt(this.state.d), vol: this.state.vol,
    seek: (e) => { const a = document.querySelector('audio'); a.currentTime = +e.target.value; this.setState({ t: a.currentTime }); },
    setVol: (e) => { const v = +e.target.value; document.querySelector('audio').volume = v / 100; this.setState({ vol: v }); },
    play1: () => { this.tried = true; this.audio(true); }, pause1: () => { this.tried = true; this.audio(false); },
    stop1: () => { this.tried = true; this.audio(false); document.querySelector('audio').currentTime = 0; }, lang, tab: this.state.tab, tab_d: () => this.setState({ tab: 'm' }), tab_m: () => this.setState({ tab: 'm' }), tab_v: () => this.setState({ tab: 'v' }), go: started ? 'go' : '', on: started ? 'on' : '',
    label: vi ? 'English' : 'Tiếng Việt', sound: muted ? '◇' : '◆',
    toggle: () => { const next = vi ? 'en' : 'vi'; this.setState({ lang: next }); this.scramble(next); },
    mute: () => this.setState({ muted: !muted }),
    click: (e) => {
      if (!this.tried && !e.target.closest('[data-music]')) { this.tried = true; this.audio(true); }
      const el = e.target.closest('a,button');
      if (!el) return;
      const href = el.getAttribute('href') || '';
      if (href.startsWith('#')) { e.preventDefault(); this.goTo(href.slice(1)); }
      if (href === '#about') this.play([[392,0],[523,.07]], 'triangle');
      else if (href === '#work') this.play([[523,0],[659,.06],[784,.12]], 'square');
      else if (href === '#contact') this.play([[880,0],[660,.1],[880,.2]], 'sine');
      else if (href.startsWith('mailto')) this.play([[660,0],[990,.08],[1320,.16]], 'triangle');
      else if (el.tagName === 'BUTTON') this.tone(300, 0, .18, 'sawtooth', 1200);
      else this.tone(700, 0, .09, 'square', 1400);
    },
    hover: (e) => {
      const i = e.target.closest('svg[width]');
      if (i && i !== this.last) this.tone(500 + Math.random() * 700, 0, .12, 'sine', 1500);
      this.last = i;
    }
  };
}
}

new Component().mount(document.getElementById('app'));
