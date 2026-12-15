import React, { useMemo, useState } from 'react';
import { ShiftRecord } from '../types';
import {
  buildWhatsAppSlipText,
  formatHours,
  formatMalaySlipRange,
  formatRM,
  formatRMCompact,
} from '../utils/shiftMath';

interface ClaimSlipScreenProps {
  slip: ShiftRecord | null;
  allCompletedShifts: ShiftRecord[];
  crewName: string;
  onSelectSlip: (shift: ShiftRecord) => void;
  onBackHome: () => void;
  onOpenManualCalc: () => void;
  onNotify: (msg: string) => void;
}

export const ClaimSlipScreen: React.FC<ClaimSlipScreenProps> = ({
  slip,
  allCompletedShifts,
  crewName,
  onSelectSlip,
  onBackHome,
  onOpenManualCalc,
  onNotify,
}) => {
  const [showSharePreview, setShowSharePreview] = useState(false);

  const activeSlip = slip || allCompletedShifts[0] || null;

  const whatsappText = useMemo(() => {
    if (!activeSlip) return '';
    return buildWhatsAppSlipText(activeSlip, crewName);
  }, [activeSlip, crewName]);

  const whatsappUrl = useMemo(() => {
    if (!whatsappText) return 'https://wa.me/';
    return `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;
  }, [whatsappText]);

  const handleShareClick = async () => {
    if (!activeSlip) return;
    try {
      await navigator.clipboard.writeText(whatsappText);
      onNotify('Slip disalin ke papan klip untuk WhatsApp.');
    } catch {
      onNotify('Menyediakan slip untuk WhatsApp...');
    }
    setShowSharePreview(true);
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(whatsappText);
      onNotify('Teks slip berjaya disalin!');
    } catch {
      onNotify('Sila pilih dan salin teks di atas.');
    }
  };

  if (!activeSlip) {
    return (
      <div className="flex-1 w-full max-w-md mx-auto px-4 pt-12 pb-28 flex flex-col items-center justify-center">
        <div className="w-full bg-surface-container border border-outline-variant rounded-xl p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-surface-container-high flex items-center justify-center mx-auto text-primary">
            <span className="material-symbols-outlined text-[28px]">
              receipt_long
            </span>
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-on-surface">
              Belum Ada Slip Tuntutan
            </h2>
            <p className="text-sm text-on-surface-variant">
              Selesaikan satu syif atau buat kiraan manual untuk menjana slip tuntutan rasmi anda.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenManualCalc}
            className="w-full h-12 rounded-lg bg-primary-container text-on-primary-container text-sm font-semibold flex items-center justify-center gap-2 active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">
              calculate
            </span>
            <span>Buka Kira Manual</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 w-full max-w-md md:max-w-lg mx-auto px-4 pt-3 pb-28 md:pb-12 flex flex-col justify-between">
      <div>
        {/* Slip Switcher when user has multiple completed shifts */}
        {allCompletedShifts.length > 1 ? (
          <div className="mb-4">
            <label htmlFor="slip-selector" className="sr-only">
              Pilih Rekod Slip
            </label>
            <select
              id="slip-selector"
              value={activeSlip.id}
              onChange={(e) => {
                const found = allCompletedShifts.find(
                  (s) => s.id === e.target.value
                );
                if (found) {
                  setShowSharePreview(false);
                  onSelectSlip(found);
                }
              }}
              className="w-full h-10 px-3 bg-surface-container-low border border-outline-variant rounded-lg text-xs font-medium text-on-surface-variant focus:outline-none focus:border-primary-container"
            >
              {allCompletedShifts.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.eventName} · {formatRM(item.totalPay)}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {/* Status Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-16 h-16 rounded-full bg-secondary/20 flex items-center justify-center mb-3">
            <span className="material-symbols-outlined material-symbols-filled text-secondary text-4xl">
              check_circle
            </span>
          </div>
          <span className="inline-flex items-center px-3 py-1 rounded-lg bg-secondary/20 text-secondary text-xs font-semibold">
            Siap Direkod
          </span>
        </div>

        {/* Official Receipt / Claim Slip Card */}
        <section
          aria-label="Slip Tuntutan Rasmi"
          className="bg-surface-container border border-outline-variant rounded-xl p-5"
        >
          {/* Event Details */}
          <div className="space-y-3 pb-4">
            <div>
              <p className="text-[11px] leading-[14px] font-medium text-on-surface-variant tracking-wider mb-1">
                Nama Event
              </p>
              <h1 className="text-[18px] leading-6 font-semibold text-on-surface text-balance">
                {activeSlip.eventName}
              </h1>
            </div>
            <div>
              <p className="text-[11px] leading-[14px] font-medium text-on-surface-variant tracking-wider mb-1">
                Tempoh
              </p>
              <p className="text-sm text-on-surface flex items-center gap-1.5 tabular-nums">
                <span className="material-symbols-outlined text-on-surface-variant text-base shrink-0">
                  schedule
                </span>
                <span>
                  {formatMalaySlipRange(
                    activeSlip.startTimeMs,
                    activeSlip.endTimeMs
                  )}
                </span>
              </p>
            </div>
          </div>

          {/* Dotted Divider */}
          <div className="border-t border-dashed border-outline-variant my-2" />

          {/* Wage Breakdown */}
          <div className="space-y-3 py-4">
            <div className="flex justify-between items-baseline gap-4">
              <span className="text-sm text-on-surface-variant">
                Bayaran Asas ({formatHours(activeSlip.normalHoursLimit)} jam)
              </span>
              <span className="text-sm font-medium text-on-surface tabular-nums whitespace-nowrap">
                {formatRM(activeSlip.basePay)}
              </span>
            </div>
            <div className="flex justify-between items-baseline gap-4">
              <span className="text-sm text-on-surface-variant">
                Kerja Lebih Masa / OT ({formatHours(activeSlip.otHours)} jam ×{' '}
                {formatRMCompact(activeSlip.otRate)})
              </span>
              <span className="text-sm font-medium text-on-surface tabular-nums whitespace-nowrap">
                {formatRM(activeSlip.otPay)}
              </span>
            </div>
          </div>

          {/* Solid Divider */}
          <div className="border-t border-outline-variant my-2" />

          {/* Total Claim */}
          <div className="pt-3 flex justify-between items-center gap-4">
            <span className="text-sm font-semibold text-on-surface">
              Jumlah Tuntutan
            </span>
            <span className="text-[32px] leading-[40px] font-bold tracking-[-0.02em] text-on-surface tabular-nums">
              {formatRM(activeSlip.totalPay)}
            </span>
          </div>
        </section>

        {/* Subtle Reference Note */}
        <p className="text-center text-xs text-on-surface-variant mt-4">
          Disimpan secara automatik ke dalam rekod syif anda.
        </p>

        {/* Expandable WhatsApp Message Preview */}
        {showSharePreview ? (
          <div className="mt-4 bg-surface-container-low border border-secondary/40 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-secondary">
                Pratonton Mesej WhatsApp
              </span>
              <button
                type="button"
                onClick={() => setShowSharePreview(false)}
                className="text-xs text-on-surface-variant hover:text-on-surface"
              >
                Tutup
              </button>
            </div>
            <pre className="text-xs text-on-surface whitespace-pre-wrap font-mono bg-surface-container-lowest border border-outline-variant rounded-lg p-3 leading-relaxed">
              {whatsappText}
            </pre>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyText}
                className="h-10 rounded-lg bg-surface-container border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container-high flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">
                  content_copy
                </span>
                <span>Salin Teks</span>
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 rounded-lg bg-secondary text-on-secondary text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">
                  open_in_new
                </span>
                <span>Buka WhatsApp</span>
              </a>
            </div>
          </div>
        ) : null}
      </div>

      {/* Bottom Action Area */}
      <div className="pt-6 space-y-3">
        <button
          type="button"
          onClick={handleShareClick}
          className="w-full h-12 rounded-lg bg-secondary hover:bg-secondary-fixed text-on-secondary text-sm font-semibold flex items-center justify-center gap-2 active:scale-95 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
        >
          <span className="material-symbols-outlined text-xl">share</span>
          <span>Share ke WhatsApp</span>
        </button>

        <button
          type="button"
          onClick={onBackHome}
          className="w-full h-11 rounded-lg bg-surface-container border border-outline-variant text-on-surface text-sm font-semibold flex items-center justify-center active:scale-95 transition-all duration-150 hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span>Kembali ke Utama</span>
        </button>
      </div>
    </div>
  );
};
