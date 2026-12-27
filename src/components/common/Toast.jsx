import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { LUXE_EASE } from './MotionPrimitives.jsx';

const TONES = {
  success: {
    wrap: 'bg-ivory-50 border-sage-border text-espresso shadow-floating',
    iconWrap: 'bg-sage-soft text-sage',
    icon: CheckCircle2,
  },
  error: {
    wrap: 'bg-ivory-50 border-terracotta-border text-espresso shadow-floating',
    iconWrap: 'bg-terracotta-soft text-terracotta',
    icon: AlertTriangle,
  },
  info: {
    wrap: 'bg-ivory-50 border-copper-200 text-espresso shadow-floating',
    iconWrap: 'bg-copper-50 text-copper-700',
    icon: Info,
  },
};

export function Toast({ toast, onDismiss }) {
  const tone = TONES[toast?.type] || TONES.success;
  const Icon = tone.icon;

  return (
    <div className="fixed bottom-5 right-5 z-[60] max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.28, ease: LUXE_EASE }}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3.5 ${tone.wrap}`}
          >
            <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${tone.iconWrap}`}>
              <Icon className="h-4 w-4" />
            </span>
            <div className="flex-1 min-w-0">
              {toast.title && (
                <p className="text-xs font-bold text-espresso">{toast.title}</p>
              )}
              <p className="text-xs text-roast mt-0.5 leading-relaxed">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              className="text-taupe hover:text-espresso transition-colors shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

