import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { MAX_CREW_NAME_LENGTH, UserSettings } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  user: User | null;
  authBusy: boolean;
  settings: UserSettings;
  onClose: () => void;
  onSaveSettings: (next: UserSettings) => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onResetDemoData: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  user,
  authBusy,
  settings,
  onClose,
  onSaveSettings,
  onSignInGoogle,
  onSignOut,
  onResetDemoData,
}) => {
  const [crewName, setCrewName] = useState(settings.crewName);
  const [basePay, setBasePay] = useState(String(settings.defaultBasePay));
  const [normalHours, setNormalHours] = useState(settings.defaultNormalHours);
  const [otRate, setOtRate] = useState(String(settings.defaultOtRate));

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      crewName: crewName.trim().slice(0, MAX_CREW_NAME_LENGTH),
      defaultBasePay: Math.max(0, Number(basePay) || 0),
      defaultNormalHours: normalHours,
      defaultOtRate: Math.max(0, Number(otRate) || 0),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="w-full max-w-md bg-surface-container-low border border-outline-variant rounded-t-2xl sm:rounded-2xl p-5 space-y-5 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 id="settings-title" className="text-lg font-bold text-on-surface">
            Tetapan OTKru
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Tetapan"
            className="w-10 h-10 flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Cloud Sync / Google Account Section */}
        <section className="bg-surface-container border border-outline-variant rounded-xl p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <p className="text-sm font-semibold text-on-surface">
                Simpanan Awan (Google)
              </p>
              <p className="text-xs text-on-surface-variant truncate">
                {user
                  ? user.email || user.displayName || 'Akaun disambung'
                  : 'Simpan & segerakkan rekod syif merentas peranti.'}
              </p>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignOut}
              className="w-full h-10 rounded-lg bg-surface-container-high border border-outline-variant text-xs font-semibold text-on-surface hover:text-error transition-colors disabled:opacity-50"
            >
              {authBusy ? 'Memproses...' : 'Log Keluar'}
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignInGoogle}
              className="w-full h-11 rounded-lg bg-primary-container hover:bg-primary text-on-primary-container text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">
                cloud_sync
              </span>
              <span>
                {authBusy ? 'Menyambung...' : 'Log Masuk dengan Google'}
              </span>
            </button>
          )}
        </section>

        {/* Default Rates Form */}
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="crew-name"
              className="block text-xs font-semibold text-on-surface-variant"
            >
              Nama Kru (Untuk Slip WhatsApp)
            </label>
            <input
              id="crew-name"
              type="text"
              maxLength={MAX_CREW_NAME_LENGTH}
              value={crewName}
              onChange={(e) => setCrewName(e.target.value)}
              placeholder="Contoh: Zainal Abidin"
              className="w-full h-11 px-3.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary-container"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="default-base"
                className="block text-xs font-semibold text-on-surface-variant"
              >
                Bayaran Asas Lalai (RM)
              </label>
              <input
                id="default-base"
                type="number"
                min="0"
                step="any"
                value={basePay}
                onChange={(e) => setBasePay(e.target.value)}
                className="w-full h-11 px-3.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface tabular-nums focus:outline-none focus:border-primary-container"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="default-ot"
                className="block text-xs font-semibold text-on-surface-variant"
              >
                Kadar OT Lalai (RM/jam)
              </label>
              <input
                id="default-ot"
                type="number"
                min="0"
                step="any"
                value={otRate}
                onChange={(e) => setOtRate(e.target.value)}
                className="w-full h-11 px-3.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface tabular-nums focus:outline-none focus:border-primary-container"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-on-surface-variant">
              Had Jam Biasa Lalai
            </span>
            <div className="grid grid-cols-3 gap-2">
              {[8, 10, 12].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setNormalHours(h)}
                  className={`h-10 rounded-lg text-xs font-semibold border transition-colors ${
                    normalHours === h
                      ? 'bg-primary-container text-on-primary-container border-primary-container'
                      : 'bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-container-high'
                  }`}
                >
                  {h} Jam
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-primary-container hover:bg-primary text-on-primary-container text-sm font-semibold transition-colors"
            >
              Simpan Tetapan
            </button>
            {!user ? (
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  onClose();
                }}
                className="w-full h-10 rounded-lg text-xs font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
              >
                Pulihkan Rekod Contoh (Disember 2026)
              </button>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
};
