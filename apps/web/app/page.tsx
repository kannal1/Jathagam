'use client';

import { motion } from 'framer-motion';
import {
  CalendarClock, Compass, Heart, Orbit, Stars, Sun,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { BirthForm } from '@/components/birth-form';
import { Card, CardContent } from '@/components/ui/card';
import type { DictKey } from '@/lib/dictionaries/en';

const FEATURES: { icon: typeof Stars; title: DictKey; desc: DictKey }[] = [
  { icon: Stars, title: 'features.rasi.title', desc: 'features.rasi.desc' },
  { icon: Orbit, title: 'features.navamsa.title', desc: 'features.navamsa.desc' },
  { icon: CalendarClock, title: 'features.dasa.title', desc: 'features.dasa.desc' },
  { icon: Heart, title: 'features.porutham.title', desc: 'features.porutham.desc' },
  { icon: Sun, title: 'features.panchangam.title', desc: 'features.panchangam.desc' },
  { icon: Compass, title: 'features.muhurtham.title', desc: 'features.muhurtham.desc' },
];

export default function HomePage() {
  const { t, lang } = useLanguage();

  return (
    <div className="container py-10 sm:py-16">
      {/* Hero + form */}
      <section className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="space-y-6"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/5 px-4 py-1.5 text-xs uppercase tracking-[0.25em] text-gold">
            <Stars className="size-3.5" /> {t('hero.eyebrow')}
          </span>
          <h1 className="max-w-xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            {t('hero.title')}
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
            {t('hero.subtitle')}
          </p>
          <div className="relative hidden h-40 w-40 lg:block">
            <div className="mandala absolute inset-0 animate-[spin_60s_linear_infinite]" />
            <div className="absolute inset-0 grid place-items-center">
              <span className="text-6xl text-gold/80">{lang === 'ta' ? 'ஜ' : '✶'}</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15, ease: 'easeOut' }}
          id="chart"
        >
          <BirthForm />
        </motion.div>
      </section>

      {/* Features */}
      <section id="features" className="mt-24 scroll-mt-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs uppercase tracking-[0.25em] text-gold">{t('features.eyebrow')}</span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight">{t('features.title')}</h2>
          <p className="mt-3 text-muted-foreground">{t('features.subtitle')}</p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.45, delay: i * 0.05 }}
              >
                <Card className="h-full transition-colors hover:border-gold/50">
                  <CardContent className="space-y-3 p-6">
                    <span className="grid size-11 place-items-center rounded-xl border border-gold/40 text-gold">
                      <Icon className="size-5" />
                    </span>
                    <h3 className="text-lg font-semibold">{t(f.title)}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{t(f.desc)}</p>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
