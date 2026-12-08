/**
 * The sound system: a tiny WebAudio synth for music and blips, plus the mute
 * flag that everything else reads.
 *
 * Rules that keep it safe:
 *  - nothing is created before the first key press / click (browser policy);
 *  - every node is optional, so a browser without WebAudio just stays silent;
 *  - the mute flag is persisted and applied to one master gain, and mirrored
 *    onto `game.sound.mute` so it also silences Phaser's voice lines.
 */

const STORAGE_KEY = 'decodify.audio.v1';

type Listener = (muted: boolean) => void;

/** A minor pentatonic walk, written for this game. No borrowed melody. */
const MELODY: Array<[number, number, number]> = [
  [69, 0, 1],
  [72, 1, 1],
  [76, 2, 1],
  [72, 3, 1],
  [69, 4, 1],
  [67, 5, 1],
  [72, 6, 2],
  [76, 8, 1],
  [79, 9, 1],
  [76, 10, 1],
  [72, 11, 1],
  [69, 12, 2],
  [67, 14, 1],
  [64, 15, 1],
  [69, 16, 2],
  [72, 18, 1],
  [76, 19, 1],
  [74, 20, 2],
  [72, 22, 2],
  [67, 24, 2],
  [69, 26, 1],
  [72, 27, 1],
  [76, 28, 2],
  [69, 30, 2],
];

const BASS: number[] = [45, 45, 43, 41, 45, 43, 40, 45];

class AudioSystem {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private muted = false;
  private ducked = false;
  private indicator: HTMLDivElement | null = null;
  private readonly listeners = new Set<Listener>();

  constructor() {
    this.muted = this.load();
    if (typeof window === 'undefined') return;
    this.ensureIndicator();
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('pointerdown', this.onPointerDown);
  }

  /* ------------------------------------------------------------ state */

  get isMuted(): boolean {
    return this.muted;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    this.persist();
    this.applyMute();
    this.renderIndicator();
    for (const listener of this.listeners) listener(this.muted);
    return this.muted;
  }

  private applyMute(): void {
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.9, this.ctx.currentTime, 0.02);
    }
    // Voice lines play through Phaser's sound manager, not our WebAudio graph.
    this.syncGameMute();
  }

  /** Keep Phaser's sound manager in step with the M key. */
  private syncGameMute(): void {
    if (typeof window === 'undefined') return;
    const game = window.__DECODIFY__;
    if (game) game.sound.mute = this.muted;
  }

  private load(): boolean {
    try {
      if (typeof localStorage === 'undefined') return false;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as { muted?: unknown };
      return parsed.muted === true;
    } catch {
      return false;
    }
  }

  private persist(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ muted: this.muted }));
      }
    } catch {
      // Private mode: the preference just will not survive a reload.
    }
  }

  /* --------------------------------------------------------- indicator */

  /**
   * A tiny DOM badge over the canvas. Living in the DOM (rather than a Phaser
   * object) means it is visible in *every* scene without each scene having to
   * draw it, and it survives scene restarts.
   */
  private ensureIndicator(): void {
    if (this.indicator || typeof document === 'undefined' || !document.body) return;

    const badge = document.createElement('div');
    badge.id = 'decodify-sound';
    badge.setAttribute('aria-live', 'polite');
    Object.assign(badge.style, {
      position: 'fixed',
      left: '50%',
      bottom: '6px',
      transform: 'translateX(-50%)',
      zIndex: '10',
      padding: '2px 8px',
      borderRadius: '6px',
      background: '#0b1220aa',
      color: '#dbe7ff',
      font: '12px ui-monospace, Menlo, monospace',
      letterSpacing: '0.02em',
      pointerEvents: 'none',
      userSelect: 'none',
      transition: 'opacity 150ms ease',
    });

    document.body.appendChild(badge);
    this.indicator = badge;
    this.renderIndicator();
  }

  private renderIndicator(): void {
    if (!this.indicator) return;
    this.indicator.textContent = this.muted ? 'M: sound off' : 'M: sound on';
    this.indicator.style.opacity = this.muted ? '0.95' : '0.55';
    this.indicator.style.color = this.muted ? '#ffb4b4' : '#dbe7ff';
  }

  /* ----------------------------------------------------------- unlock */

  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.code === 'KeyM' && !event.repeat) {
      // Unlock first so unmuting is audible immediately on the very first press.
      this.unlock();
      this.toggleMute();
      return;
    }
    this.unlock();
  };

  private onPointerDown = (): void => {
    this.unlock();
  };

  /** Create/resume the context. Safe to call on every input event. */
  unlock(): void {
    if (typeof window === 'undefined') return;
    this.ensureIndicator();
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }

    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;

    try {
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.ducked ? 0.05 : 0.18;
      this.musicGain.connect(this.master);
    } catch {
      this.ctx = null;
      this.master = null;
      this.musicGain = null;
      return;
    }

    this.syncGameMute();
    // The first gesture is also the moment music is allowed to start.
    this.startMusic();
  }

  /* ------------------------------------------------------------ music */

  /** Idempotent: calling it twice never stacks a second loop. */
  startMusic(): void {
    if (!this.ctx || this.musicTimer !== null) return;
    this.restoreMusicGain();
    this.scheduleLoop();
  }

  /** Lower the music while paused; effects keep their level. */
  duck(on: boolean): void {
    this.ducked = on;
    if (!this.musicGain || !this.ctx) return;
    this.musicGain.gain.setTargetAtTime(on ? 0.05 : 0.18, this.ctx.currentTime, 0.05);
  }

  private restoreMusicGain(): void {
    if (!this.musicGain || !this.ctx) return;
    this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.musicGain.gain.setTargetAtTime(this.ducked ? 0.05 : 0.18, this.ctx.currentTime, 0.05);
  }

  private scheduleLoop(): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;

    const beat = 60 / 100;
    const t0 = ctx.currentTime + 0.15;

    for (const [midi, offset, length] of MELODY) {
      this.tone(midi, t0 + offset * beat, length * beat, 'triangle', 0.09);
    }
    BASS.forEach((midi, bar) => {
      this.tone(midi, t0 + bar * 4 * beat, 3.4 * beat, 'sine', 0.07);
    });

    const loopMs = 32 * beat * 1000;
    this.musicTimer = window.setTimeout(() => {
      this.musicTimer = null;
      if (this.musicGain) this.scheduleLoop();
    }, loopMs - 120);
  }

  private tone(
    midi: number,
    when: number,
    duration: number,
    type: OscillatorType,
    peak: number,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(peak, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(when);
    osc.stop(when + duration + 0.05);
  }

  /* -------------------------------------------------------------- sfx */

  private blip(from: number, to: number, duration: number, type: OscillatorType, peak: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    osc.type = type;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, to), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  sfxJump(): void {
    this.blip(520, 780, 0.11, 'square', 0.07);
  }

  sfxCoin(): void {
    this.blip(900, 1340, 0.08, 'square', 0.06);
  }

  sfxTender(): void {
    this.blip(620, 930, 0.1, 'triangle', 0.09);
    window.setTimeout(() => this.blip(930, 1240, 0.12, 'triangle', 0.08), 90);
  }

  /** A short rising chime when a checkpoint lights up. */
  sfxCheckpoint(): void {
    window.setTimeout(() => this.blip(392, 392, 0.14, 'triangle', 0.07), 0);
    window.setTimeout(() => this.blip(587, 587, 0.2, 'triangle', 0.08), 100);
  }

  sfxStomp(): void {
    this.blip(190, 70, 0.1, 'square', 0.1);
  }

  sfxHurt(): void {
    this.blip(340, 90, 0.22, 'sawtooth', 0.07);
  }

  /** A low, falling hum when the lights go out. */
  sfxBlackout(): void {
    this.blip(180, 55, 0.4, 'sawtooth', 0.07);
  }

  sfxWin(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((frequency, index) => {
      window.setTimeout(() => this.blip(frequency, frequency, 0.18, 'triangle', 0.09), index * 110);
    });
  }
}

export const audio = new AudioSystem();
