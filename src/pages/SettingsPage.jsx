import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, RotateCcw, Settings2 } from 'lucide-react';
import { DemoDataBadge } from '../components/common/DemoDataBadge.jsx';
import { ActionButton, LUXE_EASE } from '../components/common/MotionPrimitives.jsx';

export function SettingsPage({ onResetDemo }) {
  const [currency, setCurrency] = useState('INR (₹ Cr)');
  const [compactNumbers, setCompactNumbers] = useState(true);
  const [covenantAlerts, setCovenantAlerts] = useState(true);
  const [digestEmail, setDigestEmail] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const Toggle = ({ enabled, onToggle }) => (
    <button
      type="button"
      onClick={onToggle}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
        enabled ? 'bg-copper-500' : 'bg-sand-dark'
      }`}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        className={`inline-block h-5 w-5 rounded-full bg-ivory-50 shadow-soft ${
          enabled ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <DemoDataBadge label="Local UI Preferences (No Backend)" />
        <p className="text-sm text-taupe mt-2">
          Customize display formatting and alert preferences for this Phase 1 workspace session.
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: LUXE_EASE }}
        className="rounded-3xl card-surface p-6 space-y-6"
      >
        <div className="flex items-center gap-2.5 pb-4 border-b border-ivory-300">
          <span className="h-9 w-9 rounded-xl bg-copper-50 border border-copper-200/70 flex items-center justify-center text-copper-600">
            <Settings2 className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-espresso">Display &amp; Alert Preferences</h2>
            <p className="text-xs text-taupe">Changes persist for the current browser session</p>
          </div>
        </div>

        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-espresso">Reporting Currency</p>
              <p className="text-xs text-taupe">Default scale for portfolio figures</p>
            </div>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="rounded-xl border border-sand bg-ivory-50 px-3.5 py-2 text-sm font-semibold text-espresso focus:border-copper-400 focus:outline-none"
            >
              <option>INR (₹ Cr)</option>
              <option>USD ($ Mn)</option>
              <option>EUR (€ Mn)</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-4 pt-4 border-t border-ivory-300/70">
            <div>
              <p className="text-sm font-bold text-espresso">Compact KPI Formatting</p>
              <p className="text-xs text-taupe">Abbreviate large currency figures on summary cards</p>
            </div>
            <Toggle enabled={compactNumbers} onToggle={() => setCompactNumbers((v) => !v)} />
          </div>

          <div className="flex items-center justify-between gap-4 pt-4 border-t border-ivory-300/70">
            <div>
              <p className="text-sm font-bold text-espresso">Covenant Watch Alerts</p>
              <p className="text-xs text-taupe">Highlight entities below 1.35x liquidity thresholds</p>
            </div>
            <Toggle enabled={covenantAlerts} onToggle={() => setCovenantAlerts((v) => !v)} />
          </div>

          <div className="flex items-center justify-between gap-4 pt-4 border-t border-ivory-300/70">
            <div>
              <p className="text-sm font-bold text-espresso">Weekly Executive Digest</p>
              <p className="text-xs text-taupe">Placeholder preference for future Phase 2 scheduling</p>
            </div>
            <Toggle enabled={digestEmail} onToggle={() => setDigestEmail((v) => !v)} />
          </div>
        </div>

        <div className="pt-4 border-t border-ivory-300 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {onResetDemo && (
              <ActionButton
                variant="secondary"
                onClick={onResetDemo}
                className="text-xs py-2 px-3.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Sample Data
              </ActionButton>
            )}
            <span className="text-xs text-sage font-semibold">
              {saved ? (
                <span className="inline-flex items-center gap-1">
                  <Check className="h-3.5 w-3.5" /> Preferences updated locally
                </span>
              ) : (
                ''
              )}
            </span>
          </div>
          <ActionButton onClick={handleSave}>Save Preferences</ActionButton>
        </div>
      </motion.div>
    </div>
  );
}

