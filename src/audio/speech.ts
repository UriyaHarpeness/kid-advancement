import { useEffect, useState } from 'react';

function findHebrewVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices().filter((v) => /^(he|iw)\b/i.test(v.lang));
  // A voice stored on the device also works without internet.
  return voices.find((v) => v.localService) ?? voices[0] ?? null;
}

/** The device's Hebrew voice, or null when it has none. Browsers load voices late. */
export function useHebrewVoice(): SpeechSynthesisVoice | null {
  const [voice, setVoice] = useState(findHebrewVoice);
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const refresh = () => setVoice(findHebrewVoice());
    refresh();
    window.speechSynthesis.addEventListener?.('voiceschanged', refresh);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', refresh);
  }, []);
  return voice;
}

export function speakWord(word: string, voice: SpeechSynthesisVoice): void {
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.rate = 0.75;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}
