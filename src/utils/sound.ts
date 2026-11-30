import { TransactionType } from '../types/finance';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

/**
 * Unlocks Web Audio synchronously inside a user tap/submit gesture so mobile browsers
 * (iOS Safari / Android Chrome) allow playing the confirmation chime after async processing.
 */
export function unlockTransactionAudio(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }

    // Play a silent 1-sample buffer to satisfy strict mobile autoplay policies
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Ignore audio unlock errors
  }
}

function scheduleBellNote(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  peakGain: number
): void {
  const fundamental = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const noteGain = ctx.createGain();
  const harmonicGain = ctx.createGain();

  fundamental.type = 'sine';
  fundamental.frequency.setValueAtTime(freq, startTime);

  // Subtle octave shimmer for a warm, glassy fintech bell tone
  harmonic.type = 'sine';
  harmonic.frequency.setValueAtTime(freq * 2, startTime);

  harmonicGain.gain.setValueAtTime(0.18, startTime);

  noteGain.gain.setValueAtTime(0.0001, startTime);
  noteGain.gain.linearRampToValueAtTime(peakGain, startTime + 0.009);
  noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  fundamental.connect(noteGain);
  harmonic.connect(harmonicGain);
  harmonicGain.connect(noteGain);
  noteGain.connect(ctx.destination);

  fundamental.start(startTime);
  harmonic.start(startTime);
  fundamental.stop(startTime + duration + 0.02);
  harmonic.stop(startTime + duration + 0.02);
}

/**
 * Plays a crisp, GPay-inspired two-note ascending confirmation chime.
 */
export function playTransactionSuccessChime(type: TransactionType = 'expense'): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const triggerChime = () => {
      const now = ctx.currentTime + 0.01;
      if (type === 'income') {
        // Bright ascending fifth: C6 -> G6
        scheduleBellNote(ctx, 1046.5, now, 0.16, 0.13);
        scheduleBellNote(ctx, 1567.98, now + 0.095, 0.44, 0.16);
      } else {
        // Classic crisp ascending fourth: B5 -> E6
        scheduleBellNote(ctx, 987.77, now, 0.15, 0.13);
        scheduleBellNote(ctx, 1318.51, now + 0.09, 0.42, 0.16);
      }
    };

    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(triggerChime)
        .catch(() => undefined);
    } else {
      triggerChime();
    }
  } catch {
    // Ignore audio playback errors
  }
}
