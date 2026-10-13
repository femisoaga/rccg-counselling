import { useState, useEffect, useRef, type FormEvent } from 'react';
import { PrayerAudio } from './components/PrayerAudio';
import { PrayerCard } from './components/PrayerCard';
import { SanctuaryWelcome, type PastoralTrack } from './components/SanctuaryWelcome';
import { createReference, mapsDirections, mapsSearch, splitTeaching, staggeredTeachings, type SessionRecord } from './features';
import rccgLogo from './assets/rccg-logo.png';
import { message, translate, languageTags, type Language, type LocalizedMessage, type TranslationKey } from './i18n';
import { 
  Sun, Moon, Globe, Send, ShieldCheck, 
  Church, CheckCircle2, RotateCcw, MapPin, Sparkles, ArrowLeft
} from 'lucide-react';

type Step = 'NAME' | 'ADDRESS' | 'PHONE' | 'MENU' | 'KNOW_JESUS_1' | 'KNOW_JESUS_2' | 'SALVATION_PROMPT' | 'SALVATION_PRAYER' | 'PRAYER_INPUT' | 'MEMBER_PROMPT' | 'FINISHED';

interface Parish {
  name: string;
  address: string;
  pastor?: string;
}

interface Message {
  id: string;
  sender: 'bot' | 'user';
  text: string | LocalizedMessage;
  parishes?: Parish[];
  timestamp: string;
  part?: number;
  audio?: boolean;
}

interface ActionOption {
  label: LocalizedMessage;
  action: () => void;
}

const getCurrentTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const createWelcomeMessage = (): Message => ({
  id: 'welcome', sender: 'bot', text: message('welcome'), timestamp: getCurrentTime(),
});

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [view, setView] = useState<'home' | 'session'>('home');
  const [selectedTrack, setSelectedTrack] = useState<PastoralTrack | null>(null);
  const [hasSession, setHasSession] = useState(false);
  const [phoneError, setPhoneError] = useState(false);
  const homeHeadingRef = useRef<HTMLHeadingElement>(null);
  const [language, setLanguage] = useState<Language>('EN');

  const t = (key: TranslationKey, params?: Record<string, string>) => translate(language, message(key, params));

  useEffect(() => {
    document.documentElement.lang = languageTags[language];
    document.title = `RCCG | ${translate(language, message('title'))}`;
  }, [language]);

  // Member details
  const [userName, setUserName] = useState('');
  const sessionDetails = useRef({ name: '', address: '', phone: '', prayer: '', prayed: false });
  const [completedSession, setCompletedSession] = useState<SessionRecord | null>(null);
  const [showPrayerCard, setShowPrayerCard] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Strict step machine
  // 'NAME' -> 'ADDRESS' -> 'PHONE' -> 'MENU' -> 'KNOW_JESUS_1' -> 'KNOW_JESUS_2' -> 'SALVATION_PROMPT' -> 'SALVATION_PRAYER' -> 'PRAYER_INPUT' -> 'MEMBER_PROMPT' -> 'FINISHED'
  const [currentStep, setCurrentStep] = useState<Step>('NAME');
  const [activeOptions, setActiveOptions] = useState<ActionOption[]>([]);
  const [inputValue, setInputValue] = useState('');

  const [messages, setMessages] = useState<Message[]>(() => [createWelcomeMessage()]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pendingResponses = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  useEffect(() => {
    const timers = pendingResponses.current;
    return () => { timers.forEach(clearTimeout); timers.clear(); };
  }, []);

  const scheduleResponse = (callback: () => void, delay: number) => {
    const timer = setTimeout(() => {
      pendingResponses.current.delete(timer);
      callback();
    }, delay);
    pendingResponses.current.add(timer);
  };

  useEffect(() => {
    if (view !== 'session' || showPrayerCard) return;
    const frame = requestAnimationFrame(() => {
      if (!isTyping) inputRef.current?.focus({ preventScroll: true });
      messagesEndRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'end' });
    });
    return () => cancelAnimationFrame(frame);
  }, [messages, isTyping, activeOptions, showPrayerCard, view]);

  useEffect(() => {
    const viewport = window.visualViewport;
    const pinAfterKeyboardResize = () => {
      if (document.activeElement === inputRef.current) messagesEndRef.current?.scrollIntoView({ block: 'end' });
    };
    viewport?.addEventListener('resize', pinAfterKeyboardResize);
    return () => viewport?.removeEventListener('resize', pinAfterKeyboardResize);
  }, []);

  const pushBotResponse = (text: LocalizedMessage, options: ActionOption[] = [], parishes?: Parish[], followup?: LocalizedMessage) => {
    setIsTyping(true);
    setActiveOptions([]);
    // Split using stable message keys; each visible part is translated again on language changes.
    const parts = staggeredTeachings.has(text.key) ? splitTeaching(translate(language, text), language) : [translate(language, text)];
    const sequence = parts.map((_, part) => ({ text, part: parts.length > 1 ? part : undefined,
      parishes: part === parts.length - 1 ? parishes : undefined,
      audio: text.key === 'salvationPrayer' && part === parts.length - 1 }));
    if (followup) sequence.push({ text: followup, part: undefined, parishes: undefined, audio: false });
    sequence.forEach((item, index) => {
      scheduleResponse(() => {
        setMessages(prev => [...prev, { ...item, id: crypto.randomUUID(), sender: 'bot', timestamp: getCurrentTime() }]);
        if (index === sequence.length - 1) {
          setIsTyping(false);
          setActiveOptions(options);
        }
      }, 450 + index * 600);
    });
  };

  const pushUserResponse = (text: string | LocalizedMessage) => {
    setMessages(prev => [
      ...prev,
      {
        id: Math.random().toString(),
        sender: 'user',
        text,
        timestamp: getCurrentTime()
      }
    ]);
  };

  // Text Form Submission
  const handleSubmitText = (e: FormEvent) => {
    e.preventDefault();
    if (isTyping || !inputValue.trim()) return;
    const value = inputValue.trim();
    if (currentStep === 'PHONE' && (!/^[+\d\s().-]+$/.test(value) || value.replace(/\D/g, '').length < 7 || value.replace(/\D/g, '').length > 15)) {
      setPhoneError(true);
      return;
    }
    setPhoneError(false);
    setInputValue('');

    if (currentStep === 'NAME') {
      setUserName(value);
      sessionDetails.current.name = value;
      pushUserResponse(value);
      setCurrentStep('ADDRESS');
      pushBotResponse(
        message('askAddress', { name: value })
      );
    } else if (currentStep === 'ADDRESS') {
      sessionDetails.current.address = value;
      pushUserResponse(value);
      setCurrentStep('PHONE');
      pushBotResponse(
        message('askPhone', { name: userName })
      );
    } else if (currentStep === 'PHONE') {
      sessionDetails.current.phone = value;
      pushUserResponse(value);
      if (selectedTrack === 'salvation') { triggerSalvationDirect(); return; }
      if (selectedTrack === 'prayer') { triggerPrayerRequestFlow(); return; }
      if (selectedTrack === 'jesus') { triggerKnowJesusFlow(); return; }
      setCurrentStep('MENU');
      pushBotResponse(
        message('askHelp', { name: userName }),
        [
          { label: message('giveLife'), action: () => triggerSalvationDirect() },
          { label: message('prayerRequest'), action: () => triggerPrayerRequestFlow() },
          { label: message('knowJesus'), action: () => triggerKnowJesusFlow() }
        ]
      );
    } else if (currentStep === 'PRAYER_INPUT') {
      sessionDetails.current.prayer = value;
      pushUserResponse(value);
      setCurrentStep('MEMBER_PROMPT');
      pushBotResponse(
        message('requestReceived'),
        [
          { label: message('memberYes'), action: () => handleMemberChoice(true) },
          { label: message('memberNo'), action: () => handleMemberChoice(false) }
        ]
      );
    }
  };

  // BRANCH 1: Know More About Jesus
  const triggerKnowJesusFlow = () => {
    pushUserResponse(message('knowJesus'));
    setCurrentStep('KNOW_JESUS_1');
    pushBotResponse(
      message('purpose'),
      [
        { label: message('whyJesus'), action: () => handleWhyJesusCame() }
      ]
    );
  };

  const handleWhyJesusCame = () => {
    pushUserResponse(message('whyJesus'));
    setCurrentStep('KNOW_JESUS_2');
    pushBotResponse(
      message('bridge'),
      [
        { label: message('whatGain'), action: () => handleWhatDoIGain() }
      ]
    );
  };

  const handleWhatDoIGain = () => {
    pushUserResponse(message('whatGain'));
    setCurrentStep('SALVATION_PROMPT');
    pushBotResponse(
      message('newLife'),
      [
        { label: message('wantJesus'), action: () => triggerSalvationDirect() }
      ]
    );
  };

  // BRANCH 2: Send Prayer Request Check
  const triggerPrayerRequestFlow = () => {
    pushUserResponse(message('prayerRequest'));
    setCurrentStep('SALVATION_PROMPT');
    pushBotResponse(
      message('prayerCheck'),
      [
        { label: message('prayFirst'), action: () => triggerSalvationDirect() },
        { label: message('proceedPrayer'), action: () => skipToPrayerInput() }
      ]
    );
  };

  // Salvation Prayer Core
  const triggerSalvationDirect = () => {
    pushUserResponse(message('prayWithPastor'));
    setCurrentStep('SALVATION_PRAYER');
    pushBotResponse(
      message('salvationPrayer'),
      [
        { label: message('prayed'), action: () => confirmSalvationSaid() }
      ]
    );
  };

  const confirmSalvationSaid = () => {
    sessionDetails.current.prayed = true;
    pushUserResponse(message('prayed'));
    setCurrentStep('PRAYER_INPUT');
    pushBotResponse(
      message('welcomeFamily', { name: userName })
    );
  };

  const skipToPrayerInput = () => {
    setCurrentStep('PRAYER_INPUT');
    pushBotResponse(message('askPrayer', { name: userName }));
  };

  // Membership handling
  const handleMemberChoice = (isMember: boolean) => {
    const record: SessionRecord = { ...sessionDetails.current, reference: createReference(), member: isMember, completedAt: new Date().toISOString() };
    setCompletedSession(record);
    setCurrentStep('FINISHED');
    if (isMember) {
      pushUserResponse(message('memberYes'));
      pushBotResponse(
        message('memberBlessing', { name: userName })
      );
    } else {
      pushUserResponse(message('memberNo'));
      pushBotResponse(
        message('parishFollowup', { name: userName }),
        [],
        [
          { name: "RCCG City of David", address: "COD Road, Dideolu Estate, Victoria Island" },
          { name: "RCCG The King's Court", address: "3 Keyamo Close, Victoria Island" },
          { name: "RCCG Jesus Sanctuary", address: "Bode Thomas Street, Surulere" }
        ],
        message('goodbye', { name: userName })
      );
    }
  };

  const handleResetConversation = () => {
    pendingResponses.current.forEach(clearTimeout);
    pendingResponses.current.clear();
    setIsTyping(false);
    setMessages([createWelcomeMessage()]);
    setInputValue('');
    setCurrentStep('NAME');
    setActiveOptions([]);
    setUserName('');
    sessionDetails.current = { name: '', address: '', phone: '', prayer: '', prayed: false };
    setCompletedSession(null);
    setShowPrayerCard(false);
    setPhoneError(false);

  };

  const startSession = (track: PastoralTrack | null) => {
    handleResetConversation();
    setSelectedTrack(track);
    setHasSession(true);
    setView('session');
    window.scrollTo({ top: 0 });
  };

  const returnHome = () => {
    setShowPrayerCard(false);
    setView('home');
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => homeHeadingRef.current?.focus({ preventScroll: true }));
  };

  const isTextInputActive = ['NAME', 'ADDRESS', 'PHONE', 'PRAYER_INPUT'].includes(currentStep);

  return (
    <div className={`sanctuary-app min-h-screen transition-colors duration-300 flex flex-col ${
      darkMode ? 'dark bg-[#0A140E] text-[#E8EFEA]' : 'bg-[#FBF9F4] text-[#14231B]'
    }`}>
      
      {/* Top RCCG Global Header */}
      <header className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${
        darkMode ? 'bg-[#0A140E]/90 border-[#1A3324]' : 'bg-[#FBF9F4]/90 border-[#ECE6D8]'
      }`}>
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-3 min-h-20 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex items-center gap-3.5">
            {/* The Authentic RCCG Emblem */}
            <div className="w-12 h-12 rounded-full shadow-sm flex-shrink-0 bg-white flex items-center justify-center overflow-hidden">
              <img src={rccgLogo} alt={t('logo')} className="w-full h-full object-contain" width={48} height={48} />
            </div>
            
            <div className="leading-tight">
              <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#A67C37] block">
                RCCG
              </span>
              <h1 className="font-serif-title font-bold text-xl sm:text-2xl tracking-tight leading-none mt-0.5">
                {t('title')}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Language Selector */}
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold shadow-xs ${
              darkMode ? 'bg-[#13261C] border-[#1C3829] text-[#D0E2D6]' : 'bg-white border-[#E2DBCB] text-[#2C4A38]'
            }`}>
              <Globe className="w-3.5 h-3.5 text-[#A67C37]" />
              <select 
                aria-label={t('language')}
                value={language} 
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="bg-transparent border-none outline-none cursor-pointer"
              >
                <option value="EN" className="text-slate-900">English</option>
                <option value="YO" className="text-slate-900">Yorùbá</option>
                <option value="HA" className="text-slate-900">Hausa</option>
                <option value="IG" className="text-slate-900">Igbo</option>
              </select>
            </div>

            {/* Day / Night Mode Toggle */}
            <button 
              onClick={() => setDarkMode(!darkMode)}
              className={`w-9 h-9 rounded-full border flex items-center justify-center transition shadow-xs ${
                darkMode ? 'bg-[#13261C] border-[#1C3829] text-amber-300' : 'bg-white border-[#E2DBCB] text-[#2C4A38] hover:bg-[#F3EFE6]'
              }`}
              title={t('theme')}
              aria-label={t('theme')}
              aria-pressed={darkMode}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Reset Altar */}
            {view === 'session' && <button 
              onClick={() => startSession(selectedTrack)}
              className={`w-9 h-9 rounded-full border flex items-center justify-center transition shadow-xs ${
                darkMode ? 'bg-[#13261C] border-[#1C3829] text-slate-300' : 'bg-white border-[#E2DBCB] text-[#2C4A38] hover:bg-[#F3EFE6]'
              }`}
              title={t('reset')}
              aria-label={t('reset')}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>}
          </div>
        </div>
        {view === 'session' && <div className="max-w-3xl mx-auto px-4 pb-3">
          <button type="button" onClick={returnHome} className="home-link"><ArrowLeft size={16} />{t('home')}</button>
        </div>}
      </header>

      {view === 'home' ? <SanctuaryWelcome language={language} headingRef={homeHeadingRef}
        onBegin={startSession} hasSession={hasSession} onResume={() => setView('session')} /> : <>
      {/* Main Altar Screen Container */}
      <main key="session" className="view-enter flex-1 max-w-2xl w-full mx-auto px-4 py-6 flex flex-col justify-between">
        
        <div className="session-intro">
          <p className="sanctuary-eyebrow">{t('sessionTitle')}</p>
          {selectedTrack && <p>{t('selectedTrack')}: <strong>{t(selectedTrack === 'salvation' ? 'salvationTitle' : selectedTrack === 'prayer' ? 'prayerTitle' : 'jesusTitle')}</strong></p>}
        </div>
        {/* Pastoral Altar Trust Pill */}
        <div className={`mb-6 py-2 px-4 rounded-2xl border text-xs flex flex-wrap gap-2 items-center justify-between shadow-xs ${
          darkMode ? 'bg-[#11241A] border-[#1B3A29] text-[#A6C4B2]' : 'bg-[#F2ECE0]/70 border-[#E5DCB9] text-[#3D5C49]'
        }`}>
          <div className="flex items-center gap-2 font-medium">
            <ShieldCheck className="w-4 h-4 text-[#00843D] flex-shrink-0" />
            <span>{t('oversight')} <strong>Pastor E.A. Adeboye (Daddy G.O.)</strong></span>
          </div>
          <span className="font-semibold text-[11px] text-[#A67C37]">
            {t('confidential')}
          </span>
        </div>

        {/* Message Thread */}
        <div role="log" aria-live="polite" aria-relevant="additions text" className="space-y-4 flex-1 pb-6">
          {messages.map((msg) => (
            <div 
              key={msg.id}
              data-message-sender={msg.sender}
              data-message-key={typeof msg.text === 'string' ? undefined : msg.text.key}
              data-message-part={msg.part} 
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} animate-message`}
            >
              <div 
                className={`max-w-[92%] sm:max-w-lg p-5 rounded-3xl text-[16px] wrap-anywhere leading-[1.6] whitespace-pre-line shadow-xs font-normal ${
                  msg.sender === 'user'
                    ? darkMode
                      ? 'bg-[#2D7A5D] text-white rounded-br-sm'
                      : 'bg-[#0F382A] text-white rounded-br-sm'
                    : darkMode
                      ? 'bg-[#13261C] border border-[#1E3B2C] text-[#E4EDE7] rounded-bl-sm'
                      : 'bg-[#EEF4EF] border border-[#DCE8DF] text-[#14231B] rounded-bl-sm'
                }`}
              >
                <span>{msg.part === undefined ? translate(language, msg.text) : splitTeaching(translate(language, msg.text), language)[msg.part]}</span>
                {msg.audio && <PrayerAudio key={language + currentStep} language={language} />}

                {/* Parish Recommendations (If Present) */}
                {msg.parishes && (
                  <div className="mt-4 space-y-2 pt-3 border-t border-black/10 dark:border-white/10 whitespace-normal">
                    <a className="action-secondary" href={mapsSearch('RCCG parishes near ' + (completedSession?.address ?? ''))} target="_blank" rel="noopener noreferrer"><MapPin size={16} />{t('findNearby')}</a>
                    <p className="py-2 text-xs opacity-70">{t('parishExamples')}</p>
                    {msg.parishes.map((parish, i) => (
                      <div 
                        key={i}
                        className={`p-3.5 rounded-2xl border text-xs flex flex-wrap items-start justify-between gap-3 ${
                          darkMode ? 'bg-[#0B1710] border-[#1A3324]' : 'bg-white border-[#E0D9C8]'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="font-bold text-[14px] text-[#00843D] dark:text-[#42BA7A] flex items-center gap-1.5">
                            <Church className="w-3.5 h-3.5" />
                            <span>{parish.name}</span>
                          </div>
                          <div className="text-slate-500 dark:text-slate-400">{parish.address}</div>
                        </div>
                        <a href={mapsDirections(parish.name, parish.address)} target="_blank" rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#A67C37]/40 px-3 font-semibold text-[#866028] dark:text-[#DBB573] hover:bg-[#A67C37]/10">
                          <MapPin size={16} />{t('directions')}
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <span className={`text-[11px] mt-1 px-2 opacity-40 font-mono ${msg.sender === 'user' ? 'text-right' : 'text-left'}`}>
                {msg.timestamp}
              </span>
            </div>
          ))}

          {/* Typing Indicator */}
          {isTyping && (
            <div role="status" aria-label={t('typing')} className="flex items-center gap-2 animate-message">
              <div className={`flex items-center gap-1.5 px-4 py-3 rounded-2xl ${
                darkMode ? 'bg-[#13261C] border border-[#1E3B2C]' : 'bg-[#EEF4EF] border border-[#DCE8DF]'
              }`}>
                <div className="w-2 h-2 rounded-full bg-[#00843D] animate-bounce"></div>
                <div className="w-2 h-2 rounded-full bg-[#00843D] animate-bounce [animation-delay:0.2s]"></div>
                <div className="w-2 h-2 rounded-full bg-[#00843D] animate-bounce [animation-delay:0.4s]"></div>
              </div>
            </div>
          )}


        </div>

        {/* Dynamic Action Zone: Choice Buttons or Text Input */}
        <div className="sticky bottom-4 pt-2">
          
          {/* Option Action Buttons (e.g. Yes/No, Menus) */}
          {activeOptions.length > 0 && !isTyping && (
            <div className="flex flex-col gap-2.5 mb-2 animate-message">
              {activeOptions.map((opt, idx) => (
                <button
                  key={idx}
                  onClick={opt.action}
                  className={`w-full py-4 px-6 rounded-2xl font-bold text-sm sm:text-base tracking-wide transition-all shadow-sm active:scale-[0.99] flex items-center justify-center gap-2 ${
                    darkMode
                      ? 'bg-[#2D7A5D] hover:bg-[#348C6B] text-white shadow-emerald-950/40'
                      : 'bg-[#0F382A] hover:bg-[#144735] text-white shadow-[#0F382A]/20'
                  }`}
                >
                  <span>{translate(language, opt.label)}</span>
                </button>
              ))}
            </div>
          )}

          {/* Text Input Dock */}
          {isTextInputActive && !isTyping && (
            <form 
              onSubmit={handleSubmitText}
              className={`p-1.5 rounded-2xl border shadow-lg flex items-center gap-2 backdrop-blur-md transition-all ${
                darkMode ? 'bg-[#11241A]/95 border-[#1D3C2A]' : 'bg-white/95 border-[#E2DAC8]'
              }`}
            >
              <input
                aria-label={currentStep === 'NAME' ? t('namePlaceholder') : currentStep === 'ADDRESS' ? t('addressPlaceholder') : currentStep === 'PHONE' ? t('phonePlaceholder') : t('prayerPlaceholder')}
                aria-invalid={phoneError}
                aria-describedby={phoneError ? 'phone-error' : undefined}
                autoComplete={currentStep === 'NAME' ? 'name' : currentStep === 'PHONE' ? 'tel' : 'off'}
                ref={inputRef}
                type={currentStep === 'PHONE' ? 'tel' : 'text'}
                enterKeyHint="send"
                maxLength={currentStep === 'PRAYER_INPUT' ? 4000 : 200}
                onKeyDown={event => { if (event.key === 'Enter' && event.nativeEvent.isComposing) event.preventDefault(); }}
                value={inputValue}
                onChange={(e) => { setInputValue(e.target.value); setPhoneError(false); }}
                placeholder={
                  currentStep === 'NAME' ? t('namePlaceholder') :
                  currentStep === 'ADDRESS' ? t('addressPlaceholder') :
                  currentStep === 'PHONE' ? t('phonePlaceholder') :
                  currentStep === 'PRAYER_INPUT' ? t('prayerPlaceholder') :
                  t('responsePlaceholder')
                }
                className={`min-w-0 flex-1 px-4 py-3.5 rounded-xl text-base outline-none transition bg-transparent font-medium ${
                  darkMode ? 'text-white placeholder-[#527763]' : 'text-[#14231B] placeholder-[#8C826F]'
                }`}
              />
              <button
                type="submit"
                aria-label={t('send')}
                disabled={!inputValue.trim()}
                className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all disabled:opacity-30 disabled:scale-95 shadow-sm ${
                  darkMode 
                    ? 'bg-[#2D7A5D] hover:bg-[#348C6B] text-white' 
                    : 'bg-[#0F382A] hover:bg-[#144735] text-white'
                }`}
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          )}

          {phoneError && <p id="phone-error" role="alert" className="mt-2 rounded-xl bg-white p-3 text-base text-red-800 dark:bg-[#13261C] dark:text-red-300">{t('phoneError')}</p>}

          {currentStep === 'FINISHED' && !isTyping && completedSession && (
            <div className="space-y-2.5 animate-message">
            <div className={`p-4 rounded-2xl border text-center text-sm font-semibold flex items-center justify-center gap-2 ${
              darkMode ? 'bg-[#0E2016] border-[#1C3A29] text-[#71CE9C]' : 'bg-[#EBF5EF] border-[#CCE4D5] text-[#0F382A]'
            }`}>
              <CheckCircle2 className="w-4 h-4 text-[#00843D]" />
              <span>{t('complete')}</span>
            </div>
            <button type="button" onClick={() => setShowPrayerCard(true)} className="action-gold w-full"><Sparkles size={18} />{t('downloadCard')}</button>
            </div>
          )}
        </div>
        <div ref={messagesEndRef} className="h-4 scroll-mb-4" />
      </main>
      </>}
      {showPrayerCard && completedSession && <PrayerCard record={completedSession} language={language} onClose={() => setShowPrayerCard(false)} />}

    </div>
  );
}