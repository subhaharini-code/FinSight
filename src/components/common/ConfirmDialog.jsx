import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal.jsx';
import { ActionButton } from './MotionPrimitives.jsx';

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Confirm Deletion',
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md" icon={AlertTriangle}>
      <div className="space-y-5">
        <p className="text-sm text-roast leading-relaxed">{message}</p>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-ivory-300">
          <ActionButton variant="secondary" onClick={onClose}>
            {cancelLabel}
          </ActionButton>
          <motion.button
            type="button"
            whileHover={{ y: -1, scale: 1.015 }}
            whileTap={{ scale: 0.975 }}
            onClick={() => {
              onConfirm?.();
              onClose?.();
            }}
            className="inline-flex items-center justify-center rounded-xl bg-terracotta px-4 py-2.5 text-sm font-semibold text-ivory-50 shadow-soft hover:brightness-105 transition-all"
          >
            {confirmLabel}
          </motion.button>
        </div>
      </div>
    </Modal>
  );
}

