'use client';

import { useLanguage } from '@/lib/i18n';

export interface PlanetRow {
  label: string;
  sign: string;
  degree: string;
  nakshatra: string;
  pada: number;
  retro: boolean;
}

export function PlanetTable({ rows }: { rows: PlanetRow[] }) {
  const { t } = useLanguage();
  return (
    <div className="overflow-x-auto rounded-xl border border-border/70">
      <table className="w-full min-w-[32rem] text-sm">
        <thead>
          <tr className="border-b border-border/70 bg-card/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th className="px-4 py-2.5 font-medium">{t('result.planet')}</th>
            <th className="px-4 py-2.5 font-medium">{t('result.sign')}</th>
            <th className="px-4 py-2.5 font-medium">{t('result.degree')}</th>
            <th className="px-4 py-2.5 font-medium">{t('result.star')}</th>
            <th className="px-4 py-2.5 text-center font-medium">{t('result.pada')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-border/40 last:border-0 hover:bg-accent/30">
              <td className="px-4 py-2.5 font-medium">
                {r.label}
                {r.retro && <span className="ml-1 text-xs text-destructive" title="Retrograde">{t('result.retro')}</span>}
              </td>
              <td className="px-4 py-2.5">{r.sign}</td>
              <td className="px-4 py-2.5 font-mono text-xs">{r.degree}</td>
              <td className="px-4 py-2.5">{r.nakshatra}</td>
              <td className="px-4 py-2.5 text-center">{r.pada}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
