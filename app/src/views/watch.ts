import { startLive, type LiveSnapshot } from '../live';
import { showTokenPrompt } from './tokenPrompt';

export const AUTH_MSG = 'Token rejected by Home Assistant. Paste a new one.';

/** startLive for a screen: a rejected token goes back to the prompt. */
export function watchLive(onUpdate: (s: LiveSnapshot) => void): () => void {
  return startLive((s) => {
    if (s.error === 'auth') {
      showTokenPrompt(AUTH_MSG);
      return;
    }
    onUpdate(s);
  });
}
