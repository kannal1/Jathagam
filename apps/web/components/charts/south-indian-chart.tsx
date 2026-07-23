'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface ChartCellPlanet {
  label: string;
  degree?: string;
  retro?: boolean;
}

export interface SouthChartProps {
  ascendantRasi: number;
  /** rasi index (0..11) -> planets to render in that sign. */
  occupants: Record<number, ChartCellPlanet[]>;
  /** 12 localized sign short-labels. */
  rasiLabels: string[];
  title?: string;
  subtitle?: string;
  className?: string;
}

// Fixed South-Indian layout: rasi index -> [row, col] on a 4x4 grid.
const POS: Record<number, [number, number]> = {
  11: [0, 0], 0: [0, 1], 1: [0, 2], 2: [0, 3],
  10: [1, 0], 3: [1, 3],
  9: [2, 0], 4: [2, 3],
  8: [3, 0], 7: [3, 1], 6: [3, 2], 5: [3, 3],
};

export function SouthIndianChart({
  ascendantRasi, occupants, rasiLabels, title, subtitle, className,
}: SouthChartProps) {
  const cells = Array.from({ length: 12 }, (_, rasi) => {
    const [row, col] = POS[rasi];
    return { rasi, row, col };
  });

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4 }}
      className={cn('mx-auto w-full max-w-md', className)}
    >
      <div className="grid aspect-square grid-cols-4 grid-rows-4 gap-1 rounded-xl border-2 border-gold/50 bg-card/40 p-1.5">
        {/* center panel spans the middle 2x2 */}
        <div className="col-start-2 col-end-4 row-start-2 row-end-4 grid place-items-center rounded-lg border border-border/50 bg-background/30 text-center">
          <div>
            <div className="text-sm font-semibold text-gold">{title}</div>
            {subtitle && <div className="mt-1 text-xs text-muted-foreground">{subtitle}</div>}
          </div>
        </div>

        {cells.map(({ rasi, row, col }) => {
          const isLagna = rasi === ascendantRasi;
          const planets = occupants[rasi] ?? [];
          return (
            <div
              key={rasi}
              style={{ gridRow: row + 1, gridColumn: col + 1 }}
              className={cn(
                'relative flex min-h-[64px] flex-col rounded-lg border p-1.5 text-[0.68rem] leading-tight',
                isLagna ? 'border-gold bg-gold/10' : 'border-border/60 bg-background/20',
              )}
            >
              {isLagna && (
                <span className="absolute left-1 top-1 h-3 w-3 border-l-2 border-t-2 border-gold" aria-hidden />
              )}
              <span className="mb-0.5 text-right text-[0.6rem] font-medium text-muted-foreground">
                {rasiLabels[rasi]}
              </span>
              <div className="flex flex-wrap gap-x-1.5 gap-y-0.5">
                {planets.map((p, i) => (
                  <span key={i} className="font-semibold text-foreground" title={`${p.label} ${p.degree ?? ''}`}>
                    {p.label}
                    {p.retro && <sup className="text-destructive">℞</sup>}
                    {p.degree && <sub className="ml-0.5 text-[0.55rem] font-normal text-muted-foreground">{p.degree}</sub>}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
