'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, MapPin, Sparkles } from 'lucide-react';
import { useLanguage, type DictKey } from '@/lib/i18n';
import { geocode, type GeocodeResult } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';

const YEARS = Array.from({ length: 200 }, (_, i) => 2035 - i);
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

export function BirthForm() {
  const { t, lang } = useLanguage();
  const router = useRouter();

  const [name, setName] = useState('');
  const [gender, setGender] = useState('male');
  const now = { y: 1995, m: 1, d: 1 };
  const [year, setYear] = useState(now.y);
  const [month, setMonth] = useState(now.m);
  const [day, setDay] = useState(now.d);
  const [hour, setHour] = useState(9);
  const [minute, setMinute] = useState(30);
  const [timeUnknown, setTimeUnknown] = useState(false);

  const [placeQuery, setPlaceQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GeocodeResult[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<GeocodeResult | null>(null);
  const [searching, setSearching] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [lat, setLat] = useState('');
  const [lon, setLon] = useState('');
  const [error, setError] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  // Debounced geocode.
  useEffect(() => {
    if (selectedPlace && placeQuery === selectedPlace.name) return;
    if (placeQuery.trim().length < 2) { setSuggestions([]); return; }
    const handle = setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setSearching(true);
      try {
        const results = await geocode(placeQuery.trim(), ctrl.signal);
        setSuggestions(results);
        setDropdownOpen(true);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => clearTimeout(handle);
  }, [placeQuery, selectedPlace]);

  function choosePlace(p: GeocodeResult) {
    setSelectedPlace(p);
    setPlaceQuery(p.name);
    setDropdownOpen(false);
    setShowManual(false);
  }

  function submit() {
    setError('');
    const useHour = timeUnknown ? 6 : hour;
    const useMinute = timeUnknown ? 0 : minute;

    let latitude: number | null = null;
    let longitude: number | null = null;
    let placeName = '';

    if (selectedPlace) {
      latitude = selectedPlace.latitude;
      longitude = selectedPlace.longitude;
      placeName = selectedPlace.name;
    } else if (showManual && lat && lon) {
      latitude = Number(lat);
      longitude = Number(lon);
      placeName = `${lat}, ${lon}`;
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)
        || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
        setError(t('form.error.coords'));
        return;
      }
    } else {
      setError(t('form.error.place'));
      return;
    }

    const params = new URLSearchParams({
      name, gender,
      year: String(year), month: String(month), day: String(day),
      hour: String(useHour), minute: String(useMinute),
      place: placeName,
      lat: String(latitude), lon: String(longitude),
      timeUnknown: String(timeUnknown),
    });
    router.push(`/horoscope?${params.toString()}`);
  }

  return (
    <Card className="relative overflow-visible">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-gold">
          <Sparkles className="size-5" /> {t('form.title')}
        </CardTitle>
        <CardDescription>{t('form.subtitle')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* name + gender */}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-sm font-medium">{t('form.name')}</span>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('form.namePlaceholder')} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-medium">{t('form.gender')}</span>
            <Select value={gender} onChange={(e) => setGender(e.target.value)}>
              <option value="male">{t('form.gender.male')}</option>
              <option value="female">{t('form.gender.female')}</option>
              <option value="other">{t('form.gender.other')}</option>
            </Select>
          </label>
        </div>

        {/* date */}
        <div className="space-y-1.5">
          <span className="text-sm font-medium">{t('form.dob')}</span>
          <div className="grid grid-cols-3 gap-3">
            <Select value={day} onChange={(e) => setDay(Number(e.target.value))} aria-label={t('form.day')}>
              {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
            <Select value={month} onChange={(e) => setMonth(Number(e.target.value))} aria-label={t('form.month')}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>{t(`month.${m}` as DictKey)}</option>
              ))}
            </Select>
            <Select value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label={t('form.year')}>
              {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
            </Select>
          </div>
        </div>

        {/* time */}
        <div className="space-y-1.5">
          <span className="text-sm font-medium">{t('form.tob')}</span>
          <div className={cn('grid grid-cols-2 gap-3 transition-opacity', timeUnknown && 'pointer-events-none opacity-40')}>
            <Select value={hour} onChange={(e) => setHour(Number(e.target.value))} aria-label={t('form.hour')}>
              {HOURS.map((h) => <option key={h} value={h}>{String(h).padStart(2, '0')}</option>)}
            </Select>
            <Select value={minute} onChange={(e) => setMinute(Number(e.target.value))} aria-label={t('form.minute')}>
              {MINUTES.map((m) => <option key={m} value={m}>{String(m).padStart(2, '0')}</option>)}
            </Select>
          </div>
          <label className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" checked={timeUnknown} onChange={(e) => setTimeUnknown(e.target.checked)} className="size-4 accent-[hsl(var(--gold))]" />
            {t('form.timeUnknown')}
          </label>
          {timeUnknown && <p className="text-xs text-muted-foreground/80">{t('form.timeUnknownNote')}</p>}
        </div>

        {/* place */}
        <div className="relative space-y-1.5">
          <span className="text-sm font-medium">{t('form.place')}</span>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={placeQuery}
              onChange={(e) => { setPlaceQuery(e.target.value); setSelectedPlace(null); }}
              onFocus={() => suggestions.length > 0 && setDropdownOpen(true)}
              placeholder={t('form.placePlaceholder')}
              className="pl-9"
              autoComplete="off"
            />
            {searching && <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
          </div>

          {dropdownOpen && suggestions.length > 0 && (
            <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-md border border-border bg-popover shadow-xl">
              {suggestions.map((s, i) => (
                <li key={`${s.name}-${i}`}>
                  <button
                    type="button"
                    onClick={() => choosePlace(s)}
                    className="flex w-full items-start gap-2 px-3 py-2 text-left text-sm hover:bg-accent"
                  >
                    <MapPin className="mt-0.5 size-3.5 shrink-0 text-gold" />
                    <span>{s.name}<span className="block text-xs text-muted-foreground">{s.latitude.toFixed(3)}, {s.longitude.toFixed(3)}{s.timezone ? ` · ${s.timezone}` : ''}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {dropdownOpen && !searching && suggestions.length === 0 && placeQuery.trim().length >= 2 && !selectedPlace && (
            <p className="text-xs text-muted-foreground">{t('form.noResults')}</p>
          )}

          <button type="button" onClick={() => setShowManual((v) => !v)} className="text-xs text-gold hover:underline">
            {t('form.manualCoords')}
          </button>
          {showManual && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <Input value={lat} onChange={(e) => { setLat(e.target.value); setSelectedPlace(null); }} placeholder={t('form.latPlaceholder')} inputMode="decimal" aria-label={t('form.latitude')} />
              <Input value={lon} onChange={(e) => { setLon(e.target.value); setSelectedPlace(null); }} placeholder={t('form.lonPlaceholder')} inputMode="decimal" aria-label={t('form.longitude')} />
            </div>
          )}
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button size="lg" className="w-full" onClick={submit}>
          <Sparkles className="size-4" /> {t('form.submit')}
        </Button>
      </CardContent>
    </Card>
  );
}
