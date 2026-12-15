import React, { useState } from 'react';
import { MAX_EVENT_NAME_LENGTH, UserSettings } from '../types';
import { formatRMCompact } from '../utils/shiftMath';

interface NewShiftScreenProps {
  defaultSettings: UserSettings;
  onClockIn: (payload: {
    eventName: string;
    basePay: number;
    normalHoursLimit: number;
    otRate: number;
  }) => void;
}

const HOUR_OPTIONS = [8, 10, 12];

export const NewShiftScreen: React.FC<NewShiftScreenProps> = ({
  defaultSettings,
  onClockIn,
}) => {
  const [eventName, setEventName] = useState('Majlis Makan Malam Korporat KL');
  const [basePayText, setBasePayText] = useState(
    String(defaultSettings.defaultBasePay)
  );
  const [normalHours, setNormalHours] = useState<number>(
    HOUR_OPTIONS.includes(defaultSettings.defaultNormalHours)
      ? defaultSettings.defaultNormalHours
      : 8
  );
  const [otRateText, setOtRateText] = useState(
    String(defaultSettings.defaultOtRate)
  );
  const [errorMsg, setErrorMsg] = useState('');

  const parsedBase = Math.max(0, Number(basePayText) || 0);
  const parsedOt = Math.max(0, Number(otRateText) || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = eventName.trim();
    if (!trimmed) {
      setErrorMsg('Sila masukkan nama event sebelum Clock-In.');
      return;
    }
    setErrorMsg('');
    onClockIn({
      eventName: trimmed.slice(0, MAX_EVENT_NAME_LENGTH),
      basePay: parsedBase,
      normalHoursLimit: normalHours,
      otRate: parsedOt,
    });
  };

  return (
    <div className="flex-1 w-full max-w-md md:max-w-xl mx-auto px-4 pt-6 pb-28">
      <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
        {/* Nama Event */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="nama-event"
            className="text-sm font-semibold text-on-surface"
          >
            Nama Event
          </label>
          <input
            id="nama-event"
            type="text"
            maxLength={MAX_EVENT_NAME_LENGTH}
            value={eventName}
            onChange={(e) => {
              setEventName(e.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            placeholder="Contoh: Konsert Malam Merdeka"
            className="w-full h-12 px-3.5 bg-surface-container-low border border-outline-variant rounded-lg text-base text-on-surface placeholder:text-outline focus:outline-none focus:border-2 focus:border-primary-container transition-colors"
          />
          {errorMsg ? (
            <p className="text-xs text-error font-medium">{errorMsg}</p>
          ) : null}
        </div>

        {/* Bayaran Asas (RM) */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="bayaran-asas"
            className="text-sm font-semibold text-on-surface"
          >
            Bayaran Asas (RM)
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3.5 text-sm font-semibold text-on-surface-variant select-none">
              RM
            </span>
            <input
              id="bayaran-asas"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={basePayText}
              onChange={(e) => setBasePayText(e.target.value)}
              className="w-full h-12 pl-12 pr-3.5 bg-surface-container-low border border-outline-variant rounded-lg text-base text-on-surface tabular-nums focus:outline-none focus:border-2 focus:border-primary-container transition-colors"
            />
          </div>
        </div>

        {/* Had Jam Biasa */}
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-on-surface">
            Had Jam Biasa
          </span>
          <div
            role="radiogroup"
            aria-label="Had Jam Biasa"
            className="grid grid-cols-3 gap-2.5"
          >
            {HOUR_OPTIONS.map((hours) => {
              const isSelected = normalHours === hours;
              return (
                <button
                  key={hours}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setNormalHours(hours)}
                  className={`h-12 rounded-lg text-sm font-semibold border active:scale-95 transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isSelected
                      ? 'bg-primary-container text-on-primary-container border-primary-container'
                      : 'bg-surface-container-low text-on-surface border-outline-variant hover:bg-surface-container-high'
                  }`}
                >
                  {hours} Jam
                </button>
              );
            })}
          </div>
        </div>

        {/* Kadar OT Sejam (RM) */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="kadar-ot"
            className="text-sm font-semibold text-on-surface"
          >
            Kadar OT Sejam (RM)
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3.5 text-sm font-semibold text-on-surface-variant select-none">
              RM
            </span>
            <input
              id="kadar-ot"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={otRateText}
              onChange={(e) => setOtRateText(e.target.value)}
              className="w-full h-12 pl-12 pr-14 bg-surface-container-low border border-outline-variant rounded-lg text-base text-on-surface tabular-nums focus:outline-none focus:border-2 focus:border-primary-container transition-colors"
            />
            <span className="absolute right-3.5 text-xs text-on-surface-variant select-none">
              / jam
            </span>
          </div>
        </div>

        {/* Ringkasan Pantas Card */}
        <div className="mt-1 p-4 bg-surface-container rounded-xl border border-outline-variant flex items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-xs font-semibold text-on-surface-variant">
              Anggaran Syif Biasa
            </span>
            <span className="text-xs text-outline tabular-nums">
              Had {normalHours} Jam · OT {formatRMCompact(parsedOt)}/jam
            </span>
          </div>
          <span className="text-[20px] leading-7 font-semibold text-primary tabular-nums shrink-0">
            {formatRMCompact(parsedBase)}
          </span>
        </div>

        {/* Sticky Bottom Action Bar */}
        <div className="fixed bottom-0 left-0 w-full bg-surface-container-lowest/95 backdrop-blur-sm border-t border-outline-variant/60 px-4 py-3 z-40">
          <div className="max-w-md md:max-w-xl mx-auto">
            <button
              type="submit"
              className="w-full h-12 bg-primary-container hover:bg-primary text-on-primary-container text-sm font-semibold rounded-lg flex items-center justify-center gap-2 active:scale-95 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="material-symbols-outlined text-[20px]">timer</span>
              <span>Clock-In Sekarang</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
