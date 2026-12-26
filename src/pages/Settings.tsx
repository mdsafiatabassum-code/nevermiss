import { useState } from 'react';
import { CheckCircle2, Database, Shield, Trash2 } from 'lucide-react';
import type { UserPreferences } from '../types/domain';

interface SettingsProps {
  preferences: UserPreferences;
  userRecordCount: number;
  onSavePreferences: (prefs: UserPreferences) => void;
  onClearUserRecords: () => void;
  onRestartTour: () => void;
}

export function Settings({
  preferences,
  userRecordCount,
  onSavePreferences,
  onClearUserRecords,
  onRestartTour,
}: SettingsProps) {
  const [analystName, setAnalystName] = useState(preferences.analystName);
  const [organization, setOrganization] = useState(preferences.organization);
  const [ttcThresholdSec, setTtcThresholdSec] = useState(preferences.ttcThresholdSec);
  const [defaultFrameSampleCount, setDefaultFrameSampleCount] = useState(
    preferences.defaultFrameSampleCount
  );
  const [showDemoData, setShowDemoData] = useState(preferences.showDemoData);
  const [savedBanner, setSavedBanner] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePreferences({
      ...preferences,
      analystName: analystName.trim() || 'Road Safety Analyst',
      organization: organization.trim() || 'Municipal Mobility Review Unit',
      ttcThresholdSec: Math.max(0.5, Math.min(5, Number(ttcThresholdSec) || 2)),
      defaultFrameSampleCount: Math.max(2, Math.min(6, Number(defaultFrameSampleCount) || 4)),
      showDemoData,
    });
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 3000);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <section className="rounded-xl border border-[#313935] bg-[#202522] p-6">
        <p className="text-xs text-[#929A94]">Workspace Configuration</p>
        <h1 className="mt-1 font-display text-2xl font-semibold text-[#F4F3ED]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#B4BCB7]">
          Manage analyst profile metadata, demo data visibility, frame extraction defaults, and storage preferences.
        </p>

        <form onSubmit={handleSave} className="mt-6 space-y-5 border-t border-[#2E3632] pt-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-name" className="block text-xs font-medium text-[#C8D0CB]">
                Analyst display name
              </label>
              <input
                id="set-name"
                type="text"
                value={analystName}
                onChange={(e) => setAnalystName(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-sm text-[#F4F3ED] focus:border-[#FFB547] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-org" className="block text-xs font-medium text-[#C8D0CB]">
                Team or unit
              </label>
              <input
                id="set-org"
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-sm text-[#F4F3ED] focus:border-[#FFB547] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-ttc" className="block text-xs font-medium text-[#C8D0CB]">
                Reference TTC threshold (seconds)
              </label>
              <input
                id="set-ttc"
                type="number"
                step="0.1"
                min="0.5"
                max="5"
                value={ttcThresholdSec}
                onChange={(e) => setTtcThresholdSec(Number(e.target.value))}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 font-mono text-sm text-[#F4F3ED] focus:border-[#FFB547] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-frames" className="block text-xs font-medium text-[#C8D0CB]">
                Default extracted frames per video
              </label>
              <select
                id="set-frames"
                value={defaultFrameSampleCount}
                onChange={(e) => setDefaultFrameSampleCount(Number(e.target.value))}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-sm text-[#F4F3ED] focus:border-[#FFB547] focus:outline-none"
              >
                {[2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} frames
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-lg border border-[#2E3632] bg-[#171B1A] p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={showDemoData}
              onChange={(e) => setShowDemoData(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#FFB547]"
            />
            <div>
              <span className="text-xs font-medium text-[#F4F3ED]">
                Show labeled DEMO DATA records
              </span>
              <p className="mt-0.5 text-xs text-[#929A94]">
                Keep illustrative walkthrough investigations visible alongside your uploaded videos. Uncheck to work with an empty or upload-only workspace.
              </p>
            </div>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2 text-xs text-[#C6F36B]">
              {savedBanner && (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Preferences saved.</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onRestartTour}
                className="rounded-lg border border-[#3A433E] px-4 py-2 text-xs font-medium text-[#F4F3ED] hover:bg-[#252B28] cursor-pointer"
              >
                Restart Tour
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#FFB547] px-5 py-2 text-xs font-semibold text-[#171B1A] hover:bg-[#FFC469] cursor-pointer"
              >
                Save Settings
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Firebase Authentication & Cloud Persistence Status */}
      <section className="rounded-xl border border-[#313935] bg-[#202522] p-6">
        <div className="flex items-center gap-2 text-[#FFB547]">
          <Shield className="h-4 w-4" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[#F4F3ED]">
            Authentication & Cloud Storage (Firebase)
          </h2>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#B4BCB7]">
          Firebase Google Sign-In and Firestore cloud sync are intentionally paused until you review and approve the setup permissions. NEVERMISS does not create fake authentication or hardcoded credentials.
        </p>
        <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-[#2E3632] bg-[#171B1A] p-3.5 text-xs text-[#929A94]">
          <Database className="h-4 w-4 shrink-0 text-[#C6F36B]" aria-hidden="true" />
          <span>
            Active persistence: <strong className="text-[#F4F3ED]">Browser session storage</strong> ({userRecordCount} uploaded record{userRecordCount !== 1 ? 's' : ''}). Ask in chat whenever you are ready to enable Firebase Authentication and Firestore.
          </span>
        </div>
      </section>

      {/* Local data management */}
      <section className="rounded-xl border border-[#313935] bg-[#202522] p-6">
        <h2 className="font-display text-base font-semibold text-[#F4F3ED]">
          Local Session Data
        </h2>
        <p className="mt-1 text-xs text-[#929A94]">
          Remove all uploaded investigations saved in this browser session. DEMO DATA records are controlled by the toggle above.
        </p>
        <div className="mt-4 flex items-center gap-3">
          {!confirmClear ? (
            <button
              type="button"
              disabled={userRecordCount === 0}
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3A433E] px-4 py-2 text-xs font-medium text-[#F06464] hover:bg-[#F06464]/10 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear Uploaded Records ({userRecordCount})</span>
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <span className="text-xs text-[#F06464]">Delete all {userRecordCount} uploaded records?</span>
              <button
                type="button"
                onClick={() => {
                  onClearUserRecords();
                  setConfirmClear(false);
                }}
                className="rounded-lg bg-[#F06464] px-3.5 py-1.5 text-xs font-semibold text-[#171B1A] cursor-pointer"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-lg border border-[#3A433E] px-3.5 py-1.5 text-xs text-[#F4F3ED] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
