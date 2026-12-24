// Toybox recorded voice: in Portuguese, Toybox.speak(text) plays a recorded pt-PT clip (Duarte) instead of the device's voice.
// Include after remote.js: <script src="../../shared/voice.js"></script> (Atlas imports it in places.js).
// Clips: shared/voice/<name>.mp3, found by their words in shared/voice/index.json; add lines in tools/make-voice-audio.py.
// TVs block sound until a real press (OK / click; resting the pointer is not one), some of them for every single <audio>.
// So clips go through one AudioContext that one press opens for the whole page: Toybox.clip(url) → {play, pause, onended, paused, ended};
// Toybox.soundOn() tells if it is open, and the document gets a 'soundon' event when a press opens it.
// Also Toybox.hush() stops the voice and Toybox.talking() tells if it is speaking. English still uses the device's voice.
(function () {
  const T = window.Toybox; if (!T || T.clip) return;
  const BASE = document.querySelector('script[src*="shared/remote.js"]').src.replace(/remote\.js.*$/, 'voice/');
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();   // same rule as make-voice-audio.py
  const device = T.speak.bind(T), synth = window.speechSynthesis;
  const clips = fetch(BASE + 'index.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
  let player = null, turn = 0;

  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = () => { try { return T._ac || (T._ac = new AC()); } catch (e) { return null; } };
  T.soundOn = () => !AC || ctx()?.state === 'running';
  // wake a sleeping AudioContext; true when it runs (a blocked one never answers, so do not wait for long)
  const awake = () => { const ac = ctx(); if (!ac) return Promise.resolve(false); if (ac.state === 'running') return Promise.resolve(true); return Promise.race([ac.resume(), new Promise(r => setTimeout(r, 400))]).catch(() => { }).then(() => ac.state === 'running'); };
  const press = e => { if (e.isTrusted && !T.soundOn()) awake().then(on => on && document.dispatchEvent(new Event('soundon'))); };
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(n => addEventListener(n, press, { capture: true, passive: true }));
  T.clip = url => {
    let src = null, el = null, off = false, buf = null;
    const bytes = fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }); bytes.catch(() => { });
    const sound = () => buf || (buf = bytes.then(b => new Promise((ok, no) => ctx().decodeAudioData(b, ok, no))));
    const end = () => { if (off || c.ended) return; c.ended = c.paused = true; c.onended?.(); };
    const c = {
      paused: true, ended: false, onended: null,
      pause() { off = c.paused = true; try { src?.stop(); } catch (e) { } el?.pause(); },
      async play() {
        off = c.paused = c.ended = false;
        if (await awake()) try {
          const b = await sound(), ac = ctx(); if (off) return;
          src = ac.createBufferSource(); src.buffer = b; src.connect(ac.destination); src.onended = end; src.start(); return;
        } catch (e) { }
        if (off) return;
        el = new Audio(url); el.onended = end;   // no AudioContext, or it could not read the file
        try { await el.play(); } catch (e) { c.paused = true; throw e; }
      },
    };
    return c;
  };
  T.hush = () => { turn++; if (player) { player.pause(); player = null; } try { synth.cancel(); } catch (e) { } };
  T.talking = () => !!(player && !player.paused && !player.ended) || !!(synth && (synth.speaking || synth.pending));
  T.speak = (text, lang) => {
    T.hush();
    if ((lang || T.lang) !== 'pt') return device(text, lang);
    const my = turn;
    clips.then(c => {
      if (my !== turn) return;
      const f = c[norm(text)];
      if (f) { player = T.clip(BASE + f); player.play().catch(() => { }); return; }
      console.warn('voice: no recording for', text);
      // a Brazilian accent is worse than silence: only a real pt-PT device voice may read it
      if (synth && synth.getVoices().some(v => v.lang.replace('_', '-') === 'pt-PT')) device(text, 'pt');
    });
  };
})();
