// Synth engine using Web Audio API for game events
// No external audio files are required.

class AudioEngine {
  private ctx: AudioContext | null = null;
  private volumeNode: GainNode | null = null;
  private bgmInterval: ReturnType<typeof setTimeout> | null = null;
  private bgmPlaying: boolean = false;
  private currentBgmOscillators: { osc: OscillatorNode; gain: GainNode }[] = [];
  public volume: number = 0.2; // 0 to 1
  public muted: boolean = false;

  private init() {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    try {
      const ctx = new AudioContextClass();
      if (ctx) {
        this.ctx = ctx;
        const volumeNode = ctx.createGain();
        this.volumeNode = volumeNode;
        volumeNode.gain.setValueAtTime(this.muted ? 0 : this.volume, ctx.currentTime);
        volumeNode.connect(ctx.destination);
      }
    } catch (e) {
      console.warn("Failed to initialize Web Audio context:", e);
    }
  }

  public resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(e => console.warn("Failed to resume audio context:", e));
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.volumeNode && this.ctx) {
      this.volumeNode.gain.setValueAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime);
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.volumeNode && this.ctx) {
      this.volumeNode.gain.setValueAtTime(muted ? 0 : this.volume, this.ctx.currentTime);
    }
    // Resume context in case it was suspended, so audio state reflects changes
    if (!muted) {
      this.resume();
    }
  }

  public playJump() {
    this.resume();
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(650, t + 0.16);
      
      gain.gain.setValueAtTime(0.4, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.16);
      
      osc.connect(gain);
      gain.connect(this.volumeNode!);
      osc.start(t);
      osc.stop(t + 0.16);
    } catch (e) {
      console.error(e);
    }
  }

  public playCoin() {
    this.resume();
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77, t); // B5
      osc.frequency.setValueAtTime(1318.51, t + 0.08); // E6
      
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.setValueAtTime(0.25, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.28);
      
      osc.connect(gain);
      gain.connect(this.volumeNode!);
      osc.start(t);
      osc.stop(t + 0.28);
    } catch (e) {
      console.error(e);
    }
  }

  public playPowerup() {
    this.resume();
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const notes = [330, 392, 660, 784, 1320]; // E4, G4, E5, G5, E6
      const step = 0.06;
      notes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t + idx * step);
        gain.gain.setValueAtTime(0.2, t + idx * step);
        gain.gain.exponentialRampToValueAtTime(0.01, t + idx * step + 0.18);
        osc.connect(gain);
        gain.connect(this.volumeNode!);
        osc.start(t + idx * step);
        osc.stop(t + idx * step + 0.18);
      });
    } catch (e) {
      console.error(e);
    }
  }

  public playStomp() {
    this.resume();
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(40, t + 0.1);
      
      gain.gain.setValueAtTime(0.4, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
      
      osc.connect(gain);
      gain.connect(this.volumeNode!);
      osc.start(t);
      osc.stop(t + 0.1);
    } catch (e) {
      console.error(e);
    }
  }

  public playBlockBump() {
    this.resume();
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(100, t);
      osc.frequency.setValueAtTime(60, t + 0.05);
      
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
      
      osc.connect(gain);
      gain.connect(this.volumeNode!);
      osc.start(t);
      osc.stop(t + 0.1);
    } catch (e) {
      console.error(e);
    }
  }

  public playFireball() {
    this.resume();
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(400, t);
      osc.frequency.exponentialRampToValueAtTime(800, t + 0.08);
      
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.08);
      
      osc.connect(gain);
      gain.connect(this.volumeNode!);
      osc.start(t);
      osc.stop(t + 0.08);
    } catch (e) {
      console.error(e);
    }
  }

  public playGameOver() {
    this.resume();
    if (!this.ctx || this.muted) return;
    this.stopBgm();
    try {
      const t = this.ctx.currentTime;
      const notes = [392, 349, 311, 261]; // G4, F4, D#4, C4
      const step = 0.18;
      notes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t + idx * step);
        gain.gain.setValueAtTime(0.25, t + idx * step);
        gain.gain.exponentialRampToValueAtTime(0.01, t + idx * step + 0.3);
        osc.connect(gain);
        gain.connect(this.volumeNode!);
        osc.start(t + idx * step);
        osc.stop(t + idx * step + 0.3);
      });
    } catch (e) {
      console.error(e);
    }
  }

  public playVictory() {
    this.resume();
    if (!this.ctx || this.muted) return;
    this.stopBgm();
    try {
      const t = this.ctx.currentTime;
      // Triumphant arpeggio
      const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C4, E4, G4, C5, E5, G5, C6
      const durations = [0.08, 0.08, 0.08, 0.08, 0.08, 0.08, 0.6];
      let accum = 0;
      notes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t + accum);
        gain.gain.setValueAtTime(0.25, t + accum);
        const dur = durations[idx];
        gain.gain.exponentialRampToValueAtTime(0.01, t + accum + dur);
        osc.connect(gain);
        gain.connect(this.volumeNode!);
        osc.start(t + accum);
        osc.stop(t + accum + dur);
        accum += dur * 0.8;
      });
    } catch (e) {
      console.error(e);
    }
  }

  public startBgm() {
    this.resume();
    if (!this.ctx) return;
    if (this.bgmPlaying) return;
    this.bgmPlaying = true;
    
    // Looping retro Mario-style bassline and melody
    let stepIdx = 0;
    const melody = [
      // Section 1
      659.25, 659.25, 0, 659.25, 0, 523.25, 659.25, 0,
      783.99, 0, 0, 0, 392.00, 0, 0, 0,
      // Section 2
      523.25, 0, 0, 392.00, 0, 0, 329.63, 0,
      440.00, 0, 493.88, 0, 466.16, 440.00, 0, 392.00,
      // Section 3
      392.00, 659.25, 783.99, 880.00, 0, 698.46, 783.99, 0,
      659.25, 0, 523.25, 587.33, 493.88, 0, 0, 0
    ];
    const tempo = 120; // BPM
    const stepTime = 60 / tempo / 2; // eighth notes (0.25s)
    
    const playStep = () => {
      if (!this.bgmPlaying || !this.ctx || this.muted) return;
      
      const freq = melody[stepIdx % melody.length];
      if (freq > 0) {
        try {
          const t = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          
          // Triangle wave is softer and sounds very clean/retro
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t);
          
          gain.gain.setValueAtTime(0.08, t);
          gain.gain.exponentialRampToValueAtTime(0.005, t + stepTime * 0.95);
          
          osc.connect(gain);
          gain.connect(this.volumeNode!);
          
          osc.start(t);
          osc.stop(t + stepTime);
          
          const oscRef = { osc, gain };
          this.currentBgmOscillators.push(oscRef);
          setTimeout(() => {
            this.currentBgmOscillators = this.currentBgmOscillators.filter(x => x !== oscRef);
          }, stepTime * 1000 + 100);
        } catch (e) {
          console.warn("BGM play error:", e);
        }
      }
      
      // Play a parallel retro synth bass every other step
      if (stepIdx % 2 === 0) {
        const bassNotes = [
          130.81, 130.81, 130.81, 130.81, 196.00, 196.00, 196.00, 196.00,
          174.61, 174.61, 174.61, 174.61, 196.00, 196.00, 196.00, 196.00
        ];
        const bassFreq = bassNotes[Math.floor(stepIdx / 2) % bassNotes.length];
        try {
          const t = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(bassFreq, t);
          
          gain.gain.setValueAtTime(0.05, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + stepTime * 1.8);
          
          osc.connect(gain);
          gain.connect(this.volumeNode!);
          
          osc.start(t);
          osc.stop(t + stepTime * 2);
          
          const oscRef = { osc, gain };
          this.currentBgmOscillators.push(oscRef);
          setTimeout(() => {
            this.currentBgmOscillators = this.currentBgmOscillators.filter(x => x !== oscRef);
          }, stepTime * 2000 + 100);
        } catch {
          // ignore
        }
      }

      stepIdx++;
      this.bgmInterval = setTimeout(playStep, stepTime * 1000);
    };
    
    playStep();
  }

  public stopBgm() {
    this.bgmPlaying = false;
    if (this.bgmInterval) {
      clearTimeout(this.bgmInterval);
      this.bgmInterval = null;
    }
    this.currentBgmOscillators.forEach(item => {
      try {
        item.osc.stop();
      } catch {}
    });
    this.currentBgmOscillators = [];
  }
}

export const gameAudio = new AudioEngine();
