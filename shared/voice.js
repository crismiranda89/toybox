// Toybox recorded voice: in Portuguese, Toybox.speak(text) plays a recorded pt-PT clip (Duarte) instead of the device's voice.
// Include after remote.js: <script src="../../shared/voice.js"></script> (Atlas imports it in places.js).
// Clips: shared/voice/<name>.mp3, found by their words in shared/voice/index.json; add lines in tools/make-voice-audio.py.
// Also Toybox.hush() stops the voice and Toybox.talking() tells if it is speaking. English still uses the device's voice.
(function () {
  const T = window.Toybox; if (!T || T.hush) return;
  const BASE = document.querySelector('script[src*="shared/remote.js"]').src.replace(/remote\.js.*$/, 'voice/');
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();   // same rule as make-voice-audio.py
  const device = T.speak.bind(T), synth = window.speechSynthesis;
  const clips = fetch(BASE + 'index.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
  let player = null, turn = 0;
  T.hush = () => { turn++; if (player) { player.pause(); player = null; } try { synth.cancel(); } catch (e) { } };
  T.talking = () => !!(player && !player.paused && !player.ended) || !!(synth && (synth.speaking || synth.pending));
  T.speak = (text, lang) => {
    T.hush();
    if ((lang || T.lang) !== 'pt') return device(text, lang);
    const my = turn;
    clips.then(c => {
      if (my !== turn) return;
      const f = c[norm(text)];
      if (f) { player = new Audio(BASE + f); player.play().catch(() => { }); return; }
      console.warn('voice: no recording for', text);
      // a Brazilian accent is worse than silence: only a real pt-PT device voice may read it
      if (synth && synth.getVoices().some(v => v.lang.replace('_', '-') === 'pt-PT')) device(text, 'pt');
    });
  };
})();
