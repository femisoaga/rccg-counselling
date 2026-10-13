import { useEffect, useRef, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { languageTags, message, translate, type Language } from '../i18n';

export function PrayerAudio({ language }: { language: Language }) {
  const [playing, setPlaying] = useState(false);
  const [notice, setNotice] = useState<'audioUnavailable' | 'voiceUnavailable' | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const t = (key: 'listenPrayer' | 'stopAudio' | 'audioUnavailable' | 'voiceUnavailable') => translate(language, message(key));

  useEffect(() => {
    if (!supported) return;
    // Prime the list; some browsers load voices asynchronously on first access.
    window.speechSynthesis.getVoices();
    return () => {
      if (utteranceRef.current) {
        utteranceRef.current.onend = null;
        utteranceRef.current.onerror = null;
        window.speechSynthesis.cancel();
      }
    };
  }, [supported]);

  const toggleAudio = () => {
    if (!supported) { setNotice('audioUnavailable'); return; }
    const synth = window.speechSynthesis;
    if (playing) {
      synth.cancel();
      setPlaying(false);
      return;
    }
    const voice = synth.getVoices().find(item => item.lang.toLowerCase().split('-')[0] === languageTags[language]);
    if (!voice) { setNotice('voiceUnavailable'); return; }
    const fullText = translate(language, message('salvationPrayer'));
    const prayer = fullText.match(/“([\s\S]+?)”/)?.[1] ?? fullText;
    const utterance = new SpeechSynthesisUtterance(prayer);
    utterance.lang = voice.lang;
    utterance.voice = voice;
    utterance.rate = 0.85;
    utterance.pitch = 1;
    utterance.onend = () => { setPlaying(false); };
    utterance.onerror = event => {
      setPlaying(false);
      if (event.error !== 'interrupted' && event.error !== 'canceled') setNotice('audioUnavailable');
    };
    utteranceRef.current = utterance;
    setNotice(null);
    setPlaying(true);
    synth.cancel();
    synth.speak(utterance);
  };

  return <div className="mt-4 border-t border-current/10 pt-3 whitespace-normal">
    <button type="button" onClick={toggleAudio} aria-pressed={playing}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-[#007636] dark:text-[#76CE9E] hover:bg-black/5 dark:hover:bg-white/5">
      {playing ? <Square size={16} /> : <Volume2 size={18} />}
      {t(playing ? 'stopAudio' : 'listenPrayer')}
    </button>
    {notice && <p className="mt-2 text-xs opacity-80" role="status">{t(notice)}</p>}
  </div>;
}
