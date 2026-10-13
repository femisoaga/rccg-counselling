import { useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import rccgLogo from '../assets/rccg-logo.png';
import { message, translate, type Language, type TranslationKey } from '../i18n';
import { downloadBlob, type SessionRecord } from '../features';
import { Overlay } from './Overlay';

export function PrayerCard({ record, language, onClose }: { record: SessionRecord; language: Language; onClose: () => void }) {
  const [scripture, setScripture] = useState<'scripturePeace' | 'scriptureHelp'>('scripturePeace');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<TranslationKey | null>(null);
  const t = (key: TranslationKey) => translate(language, message(key));
  const verse = scripture === 'scripturePeace' ? 'Philippians 4:6–7' : 'Psalm 121:2';

  const createImage = async (): Promise<Blob> => {
    await document.fonts.ready;
    const logo = new Image();
    logo.src = rccgLogo;
    await logo.decode();
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    canvas.width = 1000;
    const wrap = (text: string, font: string) => {
      context.font = font;
      const lines: string[] = [];
      let line = '';
      for (const word of text.split(/\s+/)) {
        if (context.measureText(`${line} ${word}`.trim()).width <= 780) {
          line = `${line} ${word}`.trim();
        } else {
          if (line) lines.push(line);
          line = '';
          // Even very long names without spaces must stay inside the card.
          for (const char of word) {
            if (context.measureText(line + char).width > 780) { lines.push(line); line = ''; }
            line += char;
          }
        }
      }
      if (line) lines.push(line);
      return lines;
    };
    const blocks = [
      { text: t('altarCard'), font: 'bold 36px Georgia', lineHeight: 48, color: '#A67C37' },
      { text: record.name, font: 'bold 48px Georgia', lineHeight: 60, color: '#0F382A' },
      { text: `#${record.reference}`, font: '24px monospace', lineHeight: 34, color: '#59685F' },
      { text: t(scripture), font: '32px Georgia', lineHeight: 46, color: '#0F382A' },
      { text: verse, font: 'bold 24px sans-serif', lineHeight: 34, color: '#A67C37' },
      { text: t('deliveryPending'), font: '24px sans-serif', lineHeight: 36, color: '#59685F' },
    ].map(block => ({ ...block, lines: wrap(block.text, block.font) }));
    canvas.height = 320 + blocks.reduce((height, block) => height + block.lines.length * block.lineHeight + 34, 0);
    context.fillStyle = '#FBF9F4';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = '#A67C37';
    context.lineWidth = 2;
    context.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);
    context.drawImage(logo, 430, 64, 140, 140);
    context.textAlign = 'center';
    let y = 270;
    for (const block of blocks) {
      context.font = block.font;
      context.fillStyle = block.color;
      for (const line of block.lines) { context.fillText(line, 500, y); y += block.lineHeight; }
      y += 34;
    }
    return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Export failed')), 'image/png'));
  };

  const exportCard = async (share: boolean) => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const blob = await createImage();
      const filename = `${record.reference}.png`;
      const file = new File([blob], filename, { type: 'image/png' });
      if (share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: t('altarCard') });
        setNotice('shared');
      } else {
        downloadBlob(blob, filename);
        setNotice(share ? 'shareFallback' : 'downloaded');
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setNotice('exportError');
    } finally { setBusy(false); }
  };

  return <Overlay title={t('altarCard')} closeLabel={t('close')} onClose={onClose}>
    <label className="mb-4 block text-sm font-semibold">
      {t('chooseScripture')}
      <select value={scripture} onChange={event => setScripture(event.target.value as typeof scripture)}
        className="mt-2 w-full rounded-xl border border-[#A67C37]/40 bg-transparent p-3">
        <option value="scripturePeace" className="text-slate-900">Philippians 4:6–7</option>
        <option value="scriptureHelp" className="text-slate-900">Psalm 121:2</option>
      </select>
    </label>
    <article data-testid="prayer-card" className="rounded-2xl border border-[#A67C37]/60 bg-[#FBF9F4] p-6 text-center text-[#14231B] shadow-sm">
      <img src={rccgLogo} alt={t('logo')} width={72} height={72} className="mx-auto mb-4" />
      <p className="text-xs font-bold uppercase tracking-widest text-[#936D2E]">RCCG · {t('altarCard')}</p>
      <h3 className="my-5 font-serif-title text-3xl font-bold wrap-anywhere">{record.name}</h3>
      <p className="text-xs font-mono text-[#59685F] wrap-anywhere">#{record.reference}</p>
      <blockquote className="my-6 font-serif-title text-xl leading-relaxed">“{t(scripture)}”</blockquote>
      <p className="text-sm font-bold text-[#936D2E]">{verse}</p>
      <p className="mt-6 border-t border-[#A67C37]/30 pt-4 text-xs leading-relaxed text-[#59685F]">{t('deliveryPending')}</p>
    </article>
    <div className="mt-5 grid gap-2 sm:grid-cols-2">
      <button type="button" disabled={busy} onClick={() => void exportCard(false)} className="action-primary"><Download size={18} />{t(busy ? 'preparing' : 'downloadPng')}</button>
      <button type="button" disabled={busy} onClick={() => void exportCard(true)} className="action-secondary"><Share2 size={18} />{t('shareCard')}</button>
    </div>
    {notice && <p role="status" className="mt-3 text-sm">{t(notice)}</p>}
  </Overlay>;
}
