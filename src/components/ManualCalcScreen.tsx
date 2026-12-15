import React, { useMemo, useState } from 'react';
import { MAX_EVENT_NAME_LENGTH, UserSettings } from '../types';
import {
  calculateShiftPay,
  formatHours,
  formatMalayFullDateTime,
  formatRM,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from '../utils/shiftMath';

interface ManualCalcScreenProps {
  defaultSettings: UserSettings;
  onGenerateSlip: (payload: {
    eventName: string;
    startTimeMs: number;
    endTimeMs: number;
    basePay: number;
    normalHoursLimit: number;
    otRate: number;
  }) => void;
}

export const ManualCalcScreen: React.FC<ManualCalcScreenProps> = ({
  defaultSettings,
  onGenerateSlip,
}) => {
  const [eventName, setEventName] = useState('Konsert Akhir Tahun KLCC');
  const [startValue, setStartValue] = useState(() =>
    toDateTimeLocalValue(new Date(2026, 11, 14, 14, 0, 0).getTime())
  );
  const [endValue, setEndValue] = useState(() =>
    toDateTimeLocalValue(new Date(2026, 11, 15, 2, 30, 0).getTime())
  );
  const [basePayText, setBasePayText] = useState(
    String(defaultSettings.defaultBasePay)
  );
  const [normalHoursText, setNormalHoursText] = useState(
    String(defaultSettings.defaultNormalHours)
  );
  const [otRateText, setOtRateText] = useState(
    String(defaultSettings.defaultOtRate)
  );
  const [errorMsg, setErrorMsg] = useState('');

  const startMs = fromDateTimeLocalValue(startValue);
  const endMs = fromDateTimeLocalValue(endValue);
  const basePay = Math.max(0, Number(basePayText) || 0);
  const normalHoursLimit = Math.max(
    1,
    Math.min(24, Number(normalHoursText) || 8)
  );
  const otRate = Math.max(0, Number(otRateText) || 0);

  const isRangeValid = Boolean(startMs && endMs && endMs > startMs);

  const previewCalc = useMemo(() => {
    if (!startMs || !endMs || endMs <= startMs) {
      return null;
    }
    return calculateShiftPay(
      startMs,
      endMs,
      basePay,
      normalHoursLimit,
      otRate
    );
  }, [startMs, endMs, basePay, normalHoursLimit, otRate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = eventName.trim();
    if (!trimmed) {
      setErrorMsg('Sila masukkan nama event.');
      return;
    }
    if (!startMs || !endMs || endMs <= startMs) {
      setErrorMsg('Tarikh & masa tamat mestilah selepas masa mula.');
      return;
    }
    setErrorMsg('');
    onGenerateSlip({
      eventName: trimmed.slice(0, MAX_EVENT_NAME_LENGTH),
      startTimeMs: startMs,
      endTimeMs: endMs,
      basePay,
      normalHoursLimit,
      otRate,
    });
  };

  return (
    <div className="flex-1 w-full max-w-2xl mx-auto px-4 pt-6 pb-32">
      <form className="space-y-6" onSubmit={handleSubmit}>
        {/* Nama Event */}
        <div>
          <label
            htmlFor="manual-event-name"
            className="block text-sm font-semibold text-on-surface mb-2"
          >
            Nama Event
          </label>
          <input
            id="manual-event-name"
            type="text"
            maxLength={MAX_EVENT_NAME_LENGTH}
            value={eventName}
            onChange={(e) => {
              setEventName(e.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            placeholder="Masukkan nama event"
            className="w-full h-12 px-4 bg-surface-container-lowest border border-outline-variant rounded-lg text-base text-on-surface focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-colors"
          />
        </div>

        {/* Masa Mula & Tamat */}
        <div className="bg-surface-container border border-outline-variant rounded-xl p-4 space-y-4">
          {/* Tarikh & Masa Mula */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="start-time"
                className="block text-xs font-semibold text-on-surface-variant"
              >
                Tarikh &amp; Masa Mula
              </label>
              {startMs ? (
                <span className="text-xs text-outline tabular-nums">
                  {formatMalayFullDateTime(startMs)}
                </span>
              ) : null}
            </div>
            <div className="relative flex items-center">
              <span className="material-symbols-outlined text-on-surface-variant absolute left-3.5 pointer-events-none text-[20px]">
                schedule
              </span>
              <input
                id="start-time"
                type="datetime-local"
                value={startValue}
                onChange={(e) => {
                  setStartValue(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                className="w-full h-12 pl-11 pr-4 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm font-medium text-on-surface tabular-nums focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-colors"
              />
            </div>
          </div>

          {/* Tarikh & Masa Tamat */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="end-time"
                className="block text-xs font-semibold text-on-surface-variant"
              >
                Tarikh &amp; Masa Tamat
              </label>
              {endMs ? (
                <span className="text-xs text-outline tabular-nums">
                  {formatMalayFullDateTime(endMs)}
                </span>
              ) : null}
            </div>
            <div className="relative flex items-center">
              <span className="material-symbols-outlined text-on-surface-variant absolute left-3.5 pointer-events-none text-[20px]">
                event_available
              </span>
              <input
                id="end-time"
                type="datetime-local"
                value={endValue}
                onChange={(e) => {
                  setEndValue(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                className="w-full h-12 pl-11 pr-4 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm font-medium text-on-surface tabular-nums focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-colors"
              />
            </div>

            {/* Info Tag: Lajak Tengah Malam / Tempoh */}
            {previewCalc ? (
              <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-surface-container-highest text-primary border border-primary/20">
                <span className="material-symbols-outlined text-[16px]">
                  {previewCalc.isOvernight ? 'dark_mode' : 'schedule'}
                </span>
                <span className="text-xs font-semibold tabular-nums">
                  {previewCalc.isOvernight
                    ? `Lajak Tengah Malam · ${formatHours(previewCalc.totalHours)} Jam`
                    : `Jumlah Tempoh · ${formatHours(previewCalc.totalHours)} Jam`}
                </span>
              </div>
            ) : (
              <p className="mt-2 text-xs text-error font-medium">
                Masa tamat mestilah selepas masa mula.
              </p>
            )}
          </div>
        </div>

        {/* Tetapan Kadar (Grid Kemas) */}
        <div>
          <h2 className="text-sm font-semibold text-on-surface mb-2">
            Tetapan Kadar
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Bayaran Asas */}
            <div className="bg-surface-container border border-outline-variant rounded-xl p-4">
              <label
                htmlFor="manual-base-pay"
                className="block text-xs font-semibold text-on-surface-variant mb-1.5"
              >
                Bayaran Asas (RM)
              </label>
              <input
                id="manual-base-pay"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={basePayText}
                onChange={(e) => setBasePayText(e.target.value)}
                className="w-full h-12 px-3.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-lg font-semibold text-on-surface tabular-nums focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-colors"
              />
            </div>

            {/* Had Jam Biasa */}
            <div className="bg-surface-container border border-outline-variant rounded-xl p-4">
              <label
                htmlFor="manual-normal-hours"
                className="block text-xs font-semibold text-on-surface-variant mb-1.5"
              >
                Had Jam Biasa (Jam)
              </label>
              <input
                id="manual-normal-hours"
                type="number"
                inputMode="decimal"
                min="1"
                max="24"
                step="0.5"
                value={normalHoursText}
                onChange={(e) => setNormalHoursText(e.target.value)}
                className="w-full h-12 px-3.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-lg font-semibold text-on-surface tabular-nums focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-colors"
              />
            </div>

            {/* Kadar OT */}
            <div className="bg-surface-container border border-outline-variant rounded-xl p-4">
              <label
                htmlFor="manual-ot-rate"
                className="block text-xs font-semibold text-on-surface-variant mb-1.5"
              >
                Kadar OT (RM/jam)
              </label>
              <input
                id="manual-ot-rate"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={otRateText}
                onChange={(e) => setOtRateText(e.target.value)}
                className="w-full h-12 px-3.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-lg font-semibold text-on-surface tabular-nums focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Live Calculation Summary */}
        {previewCalc ? (
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex items-center justify-between gap-4">
            <div className="text-xs text-on-surface-variant tabular-nums space-y-0.5">
              <p className="font-semibold text-on-surface">Anggaran Tuntutan</p>
              <p>
                {formatHours(previewCalc.otHours)} Jam OT · Bayaran OT{' '}
                {formatRM(previewCalc.otPay)}
              </p>
            </div>
            <p className="text-xl font-bold text-primary tabular-nums shrink-0">
              {formatRM(previewCalc.totalPay)}
            </p>
          </div>
        ) : null}

        {errorMsg ? (
          <p className="text-xs text-error font-semibold">{errorMsg}</p>
        ) : null}

        {/* Sticky Bottom Action Bar */}
        <div className="fixed bottom-0 left-0 w-full bg-surface-container-low/95 backdrop-blur-sm border-t border-outline-variant px-4 py-3 z-40">
          <div className="max-w-2xl mx-auto">
            <button
              type="submit"
              disabled={!isRangeValid}
              className="w-full h-12 bg-primary-container hover:bg-primary disabled:opacity-50 disabled:pointer-events-none text-on-primary rounded-lg text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.99] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="material-symbols-outlined text-[20px]">
                receipt_long
              </span>
              <span>Kira &amp; Jana Slip</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
