import { AuthError, fetchStates as defaultFetchStates } from './ha';
import { airStatus, readingsFrom, type HaState, type Reading, type Status } from './quality';
import type { ReadingKey } from './sensors';

export const POLL_MS = 30_000;

export interface LiveSnapshot {
  readings: Record<ReadingKey, Reading>;
  status: Status;
  error: 'auth' | 'network' | null;
  checkedAt: Date;
}

export function startLive(
  onUpdate: (s: LiveSnapshot) => void,
  deps: {
    fetchStates?: typeof defaultFetchStates;
    now?: () => Date;
    setInterval?: typeof setInterval;
    clearInterval?: typeof clearInterval;
  } = {},
): () => void {
  const fetchStates = deps.fetchStates ?? defaultFetchStates;
  const now = deps.now ?? (() => new Date());
  const setIv = deps.setInterval ?? ((...a: Parameters<typeof setInterval>) => setInterval(...a));
  const clearIv = deps.clearInterval ?? ((id: Parameters<typeof clearInterval>[0]) => clearInterval(id));

  let states: HaState[] = [];
  let stopped = false;
  let inFlight = false;
  let timer: ReturnType<typeof setInterval> | undefined;

  const emit = (error: LiveSnapshot['error']) => {
    if (stopped) return;
    const checkedAt = now();
    const readings = readingsFrom(states, checkedAt);
    onUpdate({ readings, status: airStatus(readings), error, checkedAt });
  };
  const onVisible = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') void tick();
  };
  const stop = () => {
    stopped = true;
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible);
    if (timer !== undefined) clearIv(timer);
    timer = undefined;
  };

  const tick = async () => {
    if (inFlight || stopped) return;
    inFlight = true;
    try {
      states = await fetchStates();
      emit(null);
    } catch (e) {
      if (e instanceof AuthError) {
        emit('auth');
        stop();
      } else {
        emit('network');
      }
    } finally {
      inFlight = false;
    }
  };

  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible);
  timer = setIv(() => void tick(), POLL_MS);
  void tick();
  return stop;
}
