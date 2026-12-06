// Tiny WebAudio sound effects for WORDWELL — no audio files, every blip is
// an oscillator, so the game stays a handful of static files with no network.
// All sounds are best-effort: if the browser blocks audio, the game plays on
// silently.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function blip(frequency, seconds, type, gainValue, delay) {
    if (muted) return;
    const audio = ensure();
    if (audio === null) return;
    try {
      if (audio.state === 'suspended') void audio.resume();
      const start = audio.currentTime + (delay ?? 0);
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = type ?? 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(gainValue ?? 0.12, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + seconds + 0.05);
    } catch {
      // Audio is decoration; never let it break the game.
    }
  }

  return {
    collect() {
      blip(660, 0.09, 'sine', 0.1);
    },
    wrong() {
      blip(140, 0.16, 'sawtooth', 0.06);
    },
    word() {
      blip(523, 0.1, 'sine', 0.12);
      blip(659, 0.1, 'sine', 0.12, 0.09);
      blip(784, 0.16, 'sine', 0.12, 0.18);
    },
    round() {
      blip(523, 0.12, 'triangle', 0.12);
      blip(659, 0.12, 'triangle', 0.12, 0.1);
      blip(784, 0.12, 'triangle', 0.12, 0.2);
      blip(1047, 0.22, 'triangle', 0.12, 0.3);
    },
    overflow() {
      blip(330, 0.12, 'sawtooth', 0.08);
      blip(220, 0.2, 'sawtooth', 0.08, 0.1);
    },
    over() {
      blip(392, 0.2, 'triangle', 0.1);
      blip(311, 0.2, 'triangle', 0.1, 0.18);
      blip(233, 0.4, 'triangle', 0.1, 0.36);
    },
    win() {
      blip(523, 0.14, 'triangle', 0.12);
      blip(659, 0.14, 'triangle', 0.12, 0.12);
      blip(784, 0.14, 'triangle', 0.12, 0.24);
      blip(1047, 0.3, 'triangle', 0.12, 0.36);
    },
    setMuted(value) {
      muted = value;
    },
    isMuted() {
      return muted;
    },
  };
}
