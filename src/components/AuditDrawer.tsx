import { Download, HeartHandshake, MessageSquare, Users } from 'lucide-react';
import { message, translate, type Language, type TranslationKey } from '../i18n';
import { downloadBlob, sessionsCsv, type SessionRecord } from '../features';
import { Overlay } from './Overlay';

export function AuditDrawer({ records, language, onClose }: { records: SessionRecord[]; language: Language; onClose: () => void }) {
  const t = (key: TranslationKey) => translate(language, message(key));
  return <Overlay title={t('auditTitle')} closeLabel={t('close')} drawer onClose={onClose}>
    <p className="mb-5 rounded-xl border border-[#A67C37]/30 bg-[#A67C37]/10 p-3 text-sm leading-relaxed">{t('auditScope')}</p>
    <div className="grid grid-cols-3 gap-2">
      {[
        { key: 'sessions' as const, value: records.length, Icon: Users },
        { key: 'souls' as const, value: records.filter(record => record.prayed).length, Icon: HeartHandshake },
        { key: 'requests' as const, value: records.filter(record => record.prayer).length, Icon: MessageSquare },
      ].map(({ key, value, Icon }) => <div key={key} className="rounded-2xl border border-current/10 p-3">
        <Icon size={18} className="text-[#A67C37]" />
        <p className="my-2 text-2xl font-bold">{value}</p>
        <p className="text-xs opacity-70">{t(key)}</p>
      </div>)}
    </div>
    <button type="button" disabled={!records.length} className="action-primary my-5 w-full"
      onClick={() => downloadBlob(new Blob([sessionsCsv(records)], { type: 'text/csv;charset=utf-8' }), 'rccg-pastoral-sessions.csv')}>
      <Download size={18} />{t('exportCsv')}
    </button>
    {!records.length && <p className="py-8 text-center text-sm opacity-70">{t('noRecords')}</p>}
    <div className="space-y-4">
      {[...records].reverse().map(record => <article key={record.reference} className="rounded-2xl border border-current/15 p-4 text-sm wrap-anywhere">
        <p className="font-mono text-xs text-[#A67C37]">#{record.reference}</p>
        <h3 className="mt-2 font-serif-title text-xl font-bold">{record.name}</h3>
        <dl className="mt-4 space-y-3">
          <div><dt className="text-xs opacity-60">{t('phoneLabel')}</dt><dd>{record.phone}</dd></div>
          <div><dt className="text-xs opacity-60">{t('areaLabel')}</dt><dd>{record.address}</dd></div>
          <div><dt className="text-xs opacity-60">{t('requests')}</dt><dd className="whitespace-pre-wrap">{record.prayer}</dd></div>
          <div><dt className="text-xs opacity-60">{t('salvationStatus')}</dt><dd>{t(record.prayed ? 'confirmed' : 'notConfirmed')}</dd></div>
          <div><dt className="text-xs opacity-60">RCCG</dt><dd>{t(record.member ? 'memberYes' : 'memberNo')}</dd></div>
        </dl>
        <p className="mt-4 text-xs opacity-60">{new Date(record.completedAt).toLocaleString()}</p>
        <p className="mt-2 text-xs text-[#A67C37]">{t('deliveryPending')}</p>
      </article>)}
    </div>
  </Overlay>;
}
