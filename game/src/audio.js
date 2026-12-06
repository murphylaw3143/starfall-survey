// Synthesised WebAudio bleeps — no audio files, nothing over the network.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    blip() { tone(660, 0.07, 'square', 0.04); },
    scan() { tone(520, 0.16, 'sine', 0.07, 1040); },
    found() { tone(523, 0.12, 'triangle', 0.09); setTimeout(() => tone(784, 0.18, 'triangle', 0.09), 110); },
    thud() { tone(140, 0.18, 'sawtooth', 0.1, 60); },
    alarm() { tone(880, 0.12, 'square', 0.05, 440); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.09), i * 130)); },
  };
}
