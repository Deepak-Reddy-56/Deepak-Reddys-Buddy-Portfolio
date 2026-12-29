import type { BuddyLine } from '../../content/buddyLines';
import { soundEngine } from '../audio/soundEngine';

/**
 * Buddy's voice — a pluggable provider behind one small interface.
 *
 * M3 ships a Web Speech API provider (no assets, no keys, no network). Its
 * quality depends on the visitor's OS/browser voices: Chrome desktop offers
 * Google voices, Safari/macOS/iOS offer system voices (often the most natural),
 * Firefox uses OS voices, Android uses Google TTS, and some Linux setups have
 * none — then Buddy just shows the caption. A recorded or custom TTS provider
 * can replace it later without touching callers.
 */
export interface VoiceProvider {
  readonly id: string;
  readonly supported: boolean;
  /** Speak; resolves when finished, failed or cancelled. Never throws. */
  speak(text: string, hooks?: { onStart?: () => void; onWord?: () => void }): Promise<void>;
  cancel(): void;
  /** Optional: called inside a user gesture so later speech is allowed (iOS Safari). */
  prime?(): void;
}

/** Novelty / effect voices that would undercut a friendly character. */
const NOVELTY = /(bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|fred|junior|ralph|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley)/i;

function rankVoice(voice: SpeechSynthesisVoice): number {
  if (!/^en(-|_|$)/i.test(voice.lang) || NOVELTY.test(voice.name)) return -1;
  let score = 0;
  if (/(natural|neural|online|enhanced|premium)/i.test(voice.name)) score += 50; // modern neural voices first
  if (/^en[-_](GB|US|AU|IE|IN)/i.test(voice.lang)) score += 10;
  if (/google/i.test(voice.name)) score += 8;
  if (voice.localService) score += 2; // starts faster, works offline
  return score;
}

class SpeechSynthesisVoiceProvider implements VoiceProvider {
  readonly id = 'web-speech';
  private voices: SpeechSynthesisVoice[] = [];
  private primed = false;
  /** Last failure reported by the engine (e.g. 'not-allowed' without a user gesture). */
  lastError: string | null = null;

  constructor() {
    if (!this.supported) return;
    // Chrome fills the voice list asynchronously; keep a cached copy so the first line gets the good voice.
    const load = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length) this.voices = list;
    };
    load();
    window.speechSynthesis.addEventListener?.('voiceschanged', load);
  }

  /**
   * Call inside a user gesture (sound toggle, running the intro). iOS Safari only
   * lets later, timer-driven speech play once speech has started inside a gesture.
   */
  prime(): void {
    if (!this.supported || this.primed) return;
    try {
      const silent = new SpeechSynthesisUtterance(' ');
      silent.volume = 0;
      window.speechSynthesis.speak(silent);
      this.primed = true;
    } catch {
      /* ignore */
    }
  }

  get supported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  }

  private pick(): SpeechSynthesisVoice | null {
    const voices = this.voices.length ? this.voices : window.speechSynthesis.getVoices();
    let best: SpeechSynthesisVoice | null = null;
    let bestScore = -1;
    for (const voice of voices) {
      const score = rankVoice(voice);
      if (score > bestScore) {
        best = voice;
        bestScore = score;
      }
    }
    return best;
  }

  speak(text: string, hooks: { onStart?: () => void; onWord?: () => void } = {}): Promise<void> {
    if (!this.supported) return Promise.resolve();
    return new Promise((resolve) => {
      try {
        const synth = window.speechSynthesis;
        if (synth.speaking || synth.pending) synth.cancel(); // (cancelling an idle queue can drop the next utterance in Safari)
        const utterance = new SpeechSynthesisUtterance(text);
        const voice = this.pick();
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang;
        } else {
          utterance.lang = 'en-GB';
        }
        // Friendly and a little playful: slightly raised pitch, natural pace.
        utterance.pitch = 1.15;
        utterance.rate = 1.03;
        utterance.volume = 0.9;
        let settled = false;
        const done = () => {
          if (!settled) {
            settled = true;
            window.clearTimeout(watchdog);
            resolve();
          }
        };
        // Some engines never fire events; never leave Buddy "talking" forever.
        const watchdog = window.setTimeout(done, 4000);
        utterance.onstart = () => hooks.onStart?.();
        utterance.onboundary = () => hooks.onWord?.();
        utterance.onend = done;
        utterance.onerror = (event) => {
          this.lastError = event.error; // 'not-allowed' = no user activation; the caption still shows
          done();
        };
        synth.speak(utterance);
      } catch {
        resolve();
      }
    });
  }

  cancel(): void {
    if (this.supported) window.speechSynthesis.cancel();
  }
}

/**
 * Buddy's voice service: provider + "say once" guard + a talk envelope the
 * renderers read every frame to move the mouth.
 */

/** Recorded dialogue plays at the original speed, with its own natural pauses. */
export const SPEECH_RATE = 1;

type ActiveLine = {
  line: BuddyLine;
  audio: HTMLAudioElement | null;
  /** True only once this particular playback has actually started. */
  started: boolean;
  /** Position in the recording, seconds. */
  media: number;
  last: number;
  raf: number;
  finish: () => void;
  completion: Promise<void>;
};

class BuddyVoice {
  private provider: VoiceProvider = new SpeechSynthesisVoiceProvider();
  private active: ActiveLine | null = null;
  private readonly clips = new Map<string, HTMLAudioElement>();
  private said = new Set<string>();
  private speakingSince = 0;
  private lastWordAt = 0;
  private speaking = false;

  use(provider: VoiceProvider): void {
    this.provider = provider;
  }

  get supported(): boolean {
    return this.provider.supported;
  }

  /** Call from a user gesture (sound toggle, running the intro). */
  prime(): void {
    if (soundEngine.isEnabled) this.provider.prime?.();
  }

  /** Speak `text` once per `key` (e.g. one intro run). Respects the sound preference. */
  sayOnce(key: string, text: string): void {
    if (this.said.has(key) || !soundEngine.isEnabled || !this.provider.supported) return;
    this.said.add(key);
    this.speaking = false;
    void this.provider
      .speak(text, {
        onStart: () => {
          this.speaking = true;
          this.speakingSince = performance.now();
          this.lastWordAt = this.speakingSince;
        },
        onWord: () => {
          this.lastWordAt = performance.now();
        },
      })
      .then(() => {
        this.speaking = false;
      });
  }

  /** Fetch line audio ahead of time (call at the start of the intro). */
  preload(lines: readonly BuddyLine[]): void {
    for (const line of lines) {
      if (!line.src || this.clips.has(line.src)) continue;
      const audio = new Audio();
      audio.preload = 'auto';
      audio.src = line.src;
      this.clips.set(line.src, audio);
    }
  }

  /**
   * Play one of Buddy's recorded lines. With sound on, the audio plays (it was
   * unlocked by the visitor's Enter / click); with sound off — or if the browser
   * refuses playback — the line still runs on its own clock, so the caption and
   * the mouth stay in step. Resolves when the line has finished (or was cancelled).
   */
  playLine(line: BuddyLine): Promise<void> {
    // Speech has one owner at a time. Incidental requests must not interrupt
    // an active sentence. Intro callers await completion; personality callers
    // also guard against overlapping speech before changing captions.
    if (this.active) return this.active.completion;

    let resolve!: () => void;
    const completion = new Promise<void>((done) => { resolve = done; });
    let done = false;
    const audio = soundEngine.isEnabled && line.src
      ? (this.clips.get(line.src) ?? new Audio(line.src))
      : null;
    const finish = () => {
      if (done) return;
      done = true;
      window.cancelAnimationFrame(entry.raf);
      if (entry.audio) {
        entry.audio.onended = null;
        entry.audio.onplaying = null;
        entry.audio.onerror = null;
        if (!entry.audio.ended) entry.audio.pause();
      }
      if (this.active === entry) this.active = null;
      resolve();
    };
    const entry: ActiveLine = {
      line, audio, started: false, media: 0, last: performance.now(), raf: 0, finish, completion,
    };
    this.active = entry;

    const fallback = () => {
      if (done || !entry.audio) return;
      if (entry.started && !entry.audio.seeking) {
        entry.media = Math.max(entry.media, entry.audio.currentTime || 0);
      }
      entry.audio.onended = null;
      entry.audio.onplaying = null;
      entry.audio.onerror = null;
      entry.audio.pause();
      entry.audio = null;
      entry.last = performance.now();
    };
    let lastProgressAt = performance.now();
    const tick = (now: number) => {
      if (done) return;
      const elapsed = Math.max(0, now - entry.last);
      entry.last = now;
      // Background tabs and slow frames can suspend rAF while media continues.
      // Don't confuse that suspension with a media stall.
      if (document.hidden || elapsed > 1000) lastProgressAt = now;
      if (entry.audio) {
        // A reused element can briefly report the previous run's ended state
        // while it seeks back to zero. Wait for this playback to really begin.
        if (entry.started && !entry.audio.seeking) {
          const current = entry.audio.currentTime;
          if (current > entry.media + 0.001) lastProgressAt = now;
          entry.media = current;
          if (entry.audio.ended) { finish(); return; }
        }
        // Only recover from a prolonged, visible lack of media progress.
        // There is deliberately no deadline based on the estimated clip length.
        if (!document.hidden && now - lastProgressAt > 15000) fallback();
      } else if (!document.hidden) {
        entry.media += Math.min(elapsed, 250) / 1000;
        if (entry.media >= line.duration) { finish(); return; }
      }
      entry.raf = window.requestAnimationFrame(tick);
    };

    if (audio) {
      audio.onplaying = () => {
        if (done || entry.audio !== audio) return;
        entry.started = true;
        lastProgressAt = performance.now();
      };
      audio.onended = () => {
        if (entry.audio === audio && entry.started && audio.ended && !audio.seeking) finish();
      };
      audio.onerror = fallback;
      try {
        audio.currentTime = 0;
        audio.defaultPlaybackRate = SPEECH_RATE;
        audio.playbackRate = SPEECH_RATE;
        void audio.play().then(() => {
          if (done || entry.audio !== audio) return;
          entry.started = true;
          lastProgressAt = performance.now();
        }).catch(fallback);
      } catch {
        fallback();
      }
    }
    entry.raf = window.requestAnimationFrame(tick);
    return completion;
  }

  private stopLine(): void {
    const current = this.active;
    if (!current) return;
    current.finish();
  }

  cancel(): void {
    this.speaking = false;
    this.provider.cancel();
    this.stopLine();
  }

  /** How far through the current recorded line he is (0..1), or null when not speaking one. */
  progress(lineId?: string): number | null {
    const active = this.active;
    if (!active || (lineId && active.line.id !== lineId)) return null;
    const audio = active.audio;
    const t = audio && active.started && !audio.paused && !audio.seeking ? audio.currentTime : active.media;
    return clamp01(t / active.line.duration);
  }

  /** Subtitles follow speech with a small reading delay, without speeding
   * through the recording's natural silences. Word timings are estimated
   * from voiced frames; the actual audio clock still drives the mouth. */
  captionProgress(): number | null {
    const active = this.active;
    if (!active) return null;
    const audio = active.audio;
    const t = audio && active.started && !audio.paused && !audio.seeking ? audio.currentTime : active.media;
    const frame = Math.max(0, Math.floor((t - 0.24) * 60));
    const envelope = active.line.envelope;
    let voiced = 0;
    let elapsed = 0;
    for (let i = 0; i < envelope.length; i++) {
      if (envelope[i] >= 0.06) {
        voiced++;
        if (i < frame) elapsed++;
      }
    }
    return voiced ? clamp01(elapsed / voiced) : clamp01((t - 0.24) / active.line.duration);
  }

  get isSpeaking(): boolean {
    return this.speaking || this.active !== null;
  }

  /** Mouth opening 0..1 for the current moment (syllable-ish flutter, accented on word starts). */
  talk(now: number): number {
    const active = this.active;
    if (active) {
      const audio = active.audio;
      const t = audio && active.started && !audio.paused && !audio.seeking ? audio.currentTime : active.media;
      const env = active.line.envelope;
      const i = Math.floor(t * 60);
      if (i < 0 || i >= env.length) return 0;
      return Math.min(1, env[i] * 1.1);
    }
    if (!this.speaking) return 0;
    const t = (now - this.speakingSince) / 1000;
    const accent = Math.exp(-(now - this.lastWordAt) / 140);
    const flutter = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 5.5) * Math.sin(t * Math.PI * 2 * 1.7 + 0.6);
    return Math.min(1, 0.25 + 0.55 * flutter + 0.35 * accent);
  }
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const buddyVoice = new BuddyVoice();
