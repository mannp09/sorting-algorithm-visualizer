// A soft pluck per step, pitched by value. Off until asked for.

export class Sound {
  on = false;
  last = 0;

  toggle() {
    this.on = !this.on;
    if (this.on) {
      this.audio ??= new AudioContext();
      this.audio.resume();
    }
    return this.on;
  }

  /** t is the value from 0 to 1. */
  pluck(t) {
    if (!this.on || this.audio.currentTime - this.last < 0.035) return;
    const now = (this.last = this.audio.currentTime);
    const scale = [0, 2, 4, 7, 9]; // major pentatonic, so any order sounds fine
    const step = Math.round(t * 19);
    const semitones = Math.floor(step / 5) * 12 + scale[step % 5];
    const tone = this.audio.createOscillator();
    const gain = this.audio.createGain();
    tone.type = 'sine';
    tone.frequency.value = 196 * 2 ** (semitones / 12);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    tone.connect(gain).connect(this.audio.destination);
    tone.start(now);
    tone.stop(now + 0.2);
  }
}
