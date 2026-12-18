import { PersonaMode } from "@/types/wrapped";

/**
 * Hybrid Audio Engine:
 * 1. If a chapter has a real audioUrl (MP3/WAV/OGG from /public/media or user upload),
 *    it plays that snippet cleanly with fade-in/fade-out.
 * 2. If audioUrl is null, it synthesizes an atmospheric lo-fi / editorial ambient pad
 *    via Web Audio API tailored to the persona ("boy" = nocturne minor9, "girl" = muse maj7).
 */
class WrappedAudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private masterGain: GainNode | null = null;
  private htmlAudio: HTMLAudioElement | null = null;
  private isPlaying = false;
  private synthTimer: number | null = null;
  private activeOscillators: OscillatorNode[] = [];
  private currentPersona: PersonaMode = "boy";
  private currentChapterIndex = 0;
  private currentAudioUrl: string | null = null;
  private frequencyData: Uint8Array<ArrayBuffer> | null = null;

  private ensureContext() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.28;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.frequencyData = new Uint8Array(
        new ArrayBuffer(this.analyser.frequencyBinCount)
      );

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
  }

  public start(
    audioUrl: string | null,
    persona: PersonaMode,
    chapterIndex: number
  ) {
    this.ensureContext();
    this.currentPersona = persona;
    this.currentChapterIndex = chapterIndex;
    this.currentAudioUrl = audioUrl;
    this.isPlaying = true;

    this.stopAllSources();

    if (audioUrl) {
      this.playHtmlAudio(audioUrl);
    } else {
      this.startAmbientSynth(persona, chapterIndex);
    }
  }

  public switchTrack(
    audioUrl: string | null,
    persona: PersonaMode,
    chapterIndex: number
  ) {
    const changed =
      audioUrl !== this.currentAudioUrl ||
      persona !== this.currentPersona ||
      chapterIndex !== this.currentChapterIndex;

    this.currentPersona = persona;
    this.currentChapterIndex = chapterIndex;
    this.currentAudioUrl = audioUrl;

    if (!this.isPlaying || !changed) return;

    this.stopAllSources();
    if (audioUrl) {
      this.playHtmlAudio(audioUrl);
    } else {
      this.startAmbientSynth(persona, chapterIndex);
    }
  }

  public pause() {
    this.isPlaying = false;
    this.stopAllSources();
  }

  public getPlayingState() {
    return this.isPlaying;
  }

  private playHtmlAudio(url: string) {
    if (typeof window === "undefined") return;
    const audio = new Audio(url);
    audio.crossOrigin = "anonymous";
    audio.loop = true;
    audio.volume = 0.72;
    this.htmlAudio = audio;

    if (this.ctx && this.masterGain) {
      try {
        const src = this.ctx.createMediaElementSource(audio);
        src.connect(this.masterGain);
      } catch {
        // External URL without CORS still plays cleanly via HTMLAudioElement directly
      }
    }

    audio.play().catch(() => {
      // Fallback to ambient synth if external URL fails to play
      if (this.isPlaying) {
        this.startAmbientSynth(this.currentPersona, this.currentChapterIndex);
      }
    });
  }

  private startAmbientSynth(persona: PersonaMode, chapterIndex: number) {
    if (!this.ctx || !this.masterGain) return;

    // Boy = moody minor 9 / dorian chords; Girl = lush maj7 / lydian shimmer
    const boyChords = [
      [130.81, 155.56, 196.0, 233.08, 293.66], // Cm9
      [116.54, 138.59, 174.61, 207.65, 261.63], // Bbm9
      [146.83, 174.61, 220.0, 261.63, 329.63], // Dm9
      [110.0, 130.81, 164.81, 196.0, 246.94], // Am9
    ];

    const girlChords = [
      [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
      [146.83, 185.0, 220.0, 277.18, 329.63], // Dmaj9
      [164.81, 207.65, 246.94, 311.13, 369.99], // Emaj9
      [130.81, 164.81, 196.0, 246.94, 293.66], // Cmaj9
    ];

    const progression = persona === "girl" ? girlChords : boyChords;
    let step = chapterIndex % progression.length;

    const triggerChord = () => {
      if (!this.ctx || !this.masterGain || !this.isPlaying) return;
      const now = this.ctx.currentTime;
      const notes = progression[step % progression.length];
      step += 1;

      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const env = this.ctx.createGain();

        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now);
        // Subtle tape detune
        osc.detune.setValueAtTime((idx % 2 === 0 ? 1 : -1) * 4.5, now);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(persona === "girl" ? 1350 : 950, now);

        const peak = idx === 0 ? 0.14 : 0.065;
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(peak, now + 0.65);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);

        osc.connect(filter);
        filter.connect(env);
        env.connect(this.masterGain);

        osc.start(now);
        osc.stop(now + 3.7);
        this.activeOscillators.push(osc);
      });
    };

    triggerChord();
    this.synthTimer = window.setInterval(triggerChord, 3200);
  }

  private stopAllSources() {
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }

    for (const osc of this.activeOscillators) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Already stopped
      }
    }
    this.activeOscillators = [];

    if (this.htmlAudio) {
      this.htmlAudio.pause();
      this.htmlAudio.src = "";
      this.htmlAudio = null;
    }
  }

  public getSpectrumBars(barCount = 16): number[] {
    if (!this.isPlaying) {
      return Array.from({ length: barCount }, () => 0.12);
    }

    if (this.analyser && this.frequencyData) {
      this.analyser.getByteFrequencyData(this.frequencyData);
      const bars: number[] = [];
      const stride = Math.max(
        1,
        Math.floor(this.frequencyData.length / barCount)
      );
      let energySum = 0;
      for (let i = 0; i < barCount; i++) {
        const val = this.frequencyData[Math.min(i * stride, this.frequencyData.length - 1)] / 255;
        energySum += val;
        bars.push(Math.max(0.14, val));
      }
      if (energySum > 0.05) {
        return bars;
      }
    }

    // Smooth fallback pulse when playing CORS-restricted external audio
    const t = Date.now() / 220;
    return Array.from({ length: barCount }, (_, i) => {
      return 0.25 + 0.55 * Math.abs(Math.sin(t + i * 0.45));
    });
  }
}

export const audioEngine = new WrappedAudioEngine();
