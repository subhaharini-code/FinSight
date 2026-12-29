// Warm Luxury Fintech Authentication Modal (Phase 8C.3)
// Supports Sign In & Create Account using existing AuthContext (no duplicated auth logic).
// Never logs or persists passwords. Preserves offline demo mode when dismissed.

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import {
  getPasswordStrengthChecks,
  validateLoginForm,
  validateRegisterForm,
} from '../../utils/authValidation.js';
import { ActionButton, LUXE_EASE } from '../common/MotionPrimitives.jsx';

export function AuthModal({ open, initialMode = 'login', onClose, onAuthSuccess }) {
  const { login, register, isLoading } = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [infoBanner, setInfoBanner] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  const resetSensitiveFields = () => {
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirm(false);
    setErrors({});
    setApiError(null);
  };

  useEffect(() => {
    if (!open) {
      resetSensitiveFields();
      setInfoBanner(null);
      return;
    }
    setMode(initialMode === 'register' ? 'register' : 'login');
    setErrors({});
    setApiError(null);
    setInfoBanner(null);
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !submitting) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, submitting, onClose]);

  const switchMode = (nextMode) => {
    if (submitting || nextMode === mode) return;
    setMode(nextMode);
    resetSensitiveFields();
    setInfoBanner(null);
  };

  const handleFieldChange = (field, setter) => (e) => {
    setter(e.target.value);
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    if (apiError) setApiError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || submitting || isLoading) return;

    const cleanEmail = email.trim();
    const validationErrors =
      mode === 'register'
        ? validateRegisterForm({ name, email: cleanEmail, password, confirmPassword })
        : validateLoginForm({ email: cleanEmail, password });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    setApiError(null);
    setInfoBanner(null);

    try {
      if (mode === 'login') {
        const session = await login({ email: cleanEmail, password });
        resetSensitiveFields();
        onAuthSuccess?.({ mode: 'login', user: session.user });
        onClose?.();
      } else {
        const createdUser = await register({
          name: name.trim(),
          email: cleanEmail,
          password,
        });

        // Follow-up login via standard JWT endpoint (backend /register returns UserResponse without token)
        try {
          const session = await login({ email: cleanEmail, password });
          resetSensitiveFields();
          setName('');
          onAuthSuccess?.({ mode: 'register', user: session.user || createdUser });
          onClose?.();
        } catch {
          resetSensitiveFields();
          setMode('login');
          setInfoBanner('Account created! Please sign in with your password to start your session.');
        }
      }
    } catch (err) {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        setErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
      setApiError(err?.message || 'Authentication failed. Please try again.');
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const passwordChecks = getPasswordStrengthChecks(password);
  const busy = submitting || isLoading;

  const inputClass = (field) =>
    `w-full rounded-xl border bg-ivory-50 pl-10 pr-4 py-2.5 text-sm text-espresso placeholder:text-taupe-light focus:outline-none focus:ring-2 transition-all ${
      errors[field]
        ? 'border-terracotta focus:border-terracotta focus:ring-terracotta-border/60'
        : 'border-sand focus:border-copper-400 focus:ring-copper-200/60'
    }`;

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="finsight-auth-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => { if (!busy) onClose?.(); }}
            className="absolute inset-0 bg-espresso/35 backdrop-blur-[3px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.3, ease: LUXE_EASE }}
            className="relative z-10 w-full max-w-3xl overflow-hidden rounded-3xl border border-sand bg-[#FFFDFA] shadow-floating grid grid-cols-1 md:grid-cols-12"
          >
            {/* Close button */}
            <button
              type="button"
              onClick={() => { if (!busy) onClose?.(); }}
              disabled={busy}
              aria-label="Close authentication modal"
              className="absolute right-4 top-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sand/80 bg-ivory-50/90 text-taupe hover:text-espresso hover:border-copper-300 transition-colors disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Left Editorial Brand Panel */}
            <div className="hidden md:flex md:col-span-5 flex-col justify-between bg-copper-hero p-7 text-ivory-50 relative overflow-hidden">
              <svg
                className="absolute -bottom-8 -right-10 w-64 h-48 opacity-20 pointer-events-none"
                viewBox="0 0 240 160"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M0 120 C45 60, 95 140, 145 72 C175 30, 205 55, 240 18"
                  stroke="#FFF6EC"
                  strokeWidth="3"
                />
                <path
                  d="M0 140 C55 82, 108 152, 155 95 C186 58, 212 72, 240 42"
                  stroke="#FDE7D4"
                  strokeWidth="1.8"
                />
              </svg>

              <div className="relative z-10 space-y-5">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-ivory-50/20 border border-ivory-50/30 flex items-center justify-center">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M4 17L9 11.5L13 14.5L20 7"
                        stroke="#FFFDFA"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M15.5 7H20V11.5"
                        stroke="#FDE7D4"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <span className="font-display text-2xl font-semibold tracking-tight text-ivory-50">
                    FinSight
                  </span>
                </div>

                <div className="space-y-2">
                  <h2 className="font-display text-2xl font-semibold leading-tight text-ivory-50">
                    Corporate Financial Analysis &amp; Credit Risk Intelligence
                  </h2>
                  <p className="text-xs leading-relaxed text-copper-100/95">
                    Sign in to sync your corporate entities securely with PostgreSQL and manage isolated per-user workspaces.
                  </p>
                </div>
              </div>

              <div className="relative z-10 rounded-2xl bg-espresso/20 border border-ivory-50/20 p-3.5 text-[11px] leading-relaxed text-copper-50/95 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-ivory-50 text-[10px]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Isolated Workspace
                </div>
                <p>
                  Offline demo portfolios stay preserved separately. Sign out anytime to return to demo mode without losing either dataset.
                </p>
              </div>
            </div>

            {/* Right Form Panel */}
            <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
              <div className="mb-5 pr-8">
                <h3 id="finsight-auth-title" className="font-display text-2xl font-semibold text-espresso">
                  {mode === 'login' ? 'Welcome back' : 'Create your account'}
                </h3>
                <p className="text-xs text-taupe mt-1">
                  {mode === 'login'
                    ? 'Sign in with your FinSight credentials to access your synced companies.'
                    : 'Register a private FinSight analyst workspace backed by PostgreSQL.'}
                </p>
              </div>

              {/* Animated Mode Switcher */}
              <div className="inline-flex w-full rounded-xl bg-ivory-200 p-1 border border-sand/80 mb-5">
                {[
                  { id: 'login', label: 'Sign In' },
                  { id: 'register', label: 'Create Account' },
                ].map((tab) => {
                  const active = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => switchMode(tab.id)}
                      disabled={busy}
                      className={`relative flex-1 rounded-lg py-2 text-xs font-bold transition-colors disabled:opacity-60 ${
                        active ? 'text-copper-800' : 'text-taupe hover:text-espresso'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="authModePill"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className="absolute inset-0 rounded-lg bg-ivory-50 shadow-soft border border-copper-200/70"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Info / API Error banners */}
              <AnimatePresence mode="wait">
                {infoBanner && (
                  <motion.div
                    key="auth-info"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="mb-4 rounded-xl border border-sage-border bg-sage-soft px-3.5 py-2.5 flex items-start gap-2 text-xs font-semibold text-sage"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{infoBanner}</span>
                  </motion.div>
                )}
                {apiError && (
                  <motion.div
                    key="auth-error"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="mb-4 rounded-xl border border-terracotta-border bg-terracotta-soft px-3.5 py-2.5 flex items-start gap-2 text-xs font-semibold text-terracotta"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{apiError}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleSubmit} noValidate>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={mode}
                    initial={{ opacity: 0, x: mode === 'register' ? 10 : -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: mode === 'register' ? -10 : 10 }}
                    transition={{ duration: 0.2, ease: LUXE_EASE }}
                    className="space-y-3.5"
                  >
                    {mode === 'register' && (
                      <div>
                        <label
                          htmlFor="auth-name"
                          className="block text-[11px] font-bold uppercase tracking-wider text-taupe mb-1"
                        >
                          Full Name
                        </label>
                        <div className="relative">
                          <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-taupe-light" />
                          <input
                            id="auth-name"
                            type="text"
                            autoComplete="name"
                            value={name}
                            onChange={handleFieldChange('name', setName)}
                            placeholder="e.g., Ananya Deshmukh"
                            className={inputClass('name')}
                            disabled={busy}
                          />
                        </div>
                        {errors.name && (
                          <p className="mt-1 text-xs font-medium text-terracotta">{errors.name}</p>
                        )}
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="auth-email"
                        className="block text-[11px] font-bold uppercase tracking-wider text-taupe mb-1"
                      >
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-taupe-light" />
                        <input
                          id="auth-email"
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={handleFieldChange('email', setEmail)}
                          placeholder="you@company.com"
                          className={inputClass('email')}
                          disabled={busy}
                        />
                      </div>
                      {errors.email && (
                        <p className="mt-1 text-xs font-medium text-terracotta">{errors.email}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="auth-password"
                        className="block text-[11px] font-bold uppercase tracking-wider text-taupe mb-1"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-taupe-light" />
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                          value={password}
                          onChange={handleFieldChange('password', setPassword)}
                          placeholder={mode === 'login' ? 'Enter your password' : 'Create a strong password'}
                          className={`${inputClass('password')} pr-10`}
                          disabled={busy}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-taupe-light hover:text-espresso transition-colors"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      {errors.password && (
                        <p className="mt-1 text-xs font-medium text-terracotta">{errors.password}</p>
                      )}

                      {mode === 'register' && (
                        <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1">
                          {passwordChecks.map((check) => (
                            <li
                              key={check.id}
                              className={`flex items-center gap-1.5 text-[11px] font-medium transition-colors ${
                                check.met ? 'text-sage' : 'text-taupe-light'
                              }`}
                            >
                              <Check className={`h-3 w-3 shrink-0 ${check.met ? 'opacity-100' : 'opacity-35'}`} />
                              <span>{check.label}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {mode === 'register' && (
                      <div>
                        <label
                          htmlFor="auth-confirm-password"
                          className="block text-[11px] font-bold uppercase tracking-wider text-taupe mb-1"
                        >
                          Confirm Password
                        </label>
                        <div className="relative">
                          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-taupe-light" />
                          <input
                            id="auth-confirm-password"
                            type={showConfirm ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={handleFieldChange('confirmPassword', setConfirmPassword)}
                            placeholder="Re-enter your password"
                            className={`${inputClass('confirmPassword')} pr-10`}
                            disabled={busy}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirm((v) => !v)}
                            aria-label={showConfirm ? 'Hide password confirmation' : 'Show password confirmation'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-taupe-light hover:text-espresso transition-colors"
                          >
                            {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                        {errors.confirmPassword && (
                          <p className="mt-1 text-xs font-medium text-terracotta">
                            {errors.confirmPassword}
                          </p>
                        )}
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>

                <div className="pt-5 space-y-3">
                  <ActionButton type="submit" disabled={busy} className="w-full justify-center py-2.5">
                    {busy ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        {mode === 'login' ? 'Signing In...' : 'Creating Account...'}
                      </>
                    ) : mode === 'login' ? (
                      'Sign In'
                    ) : (
                      'Create Account'
                    )}
                  </ActionButton>

                  <p className="text-center text-[11px] text-taupe">
                    {mode === 'login' ? (
                      <>
                        New to FinSight?{' '}
                        <button
                          type="button"
                          onClick={() => switchMode('register')}
                          disabled={busy}
                          className="font-bold text-copper-700 hover:text-copper-800"
                        >
                          Create an account
                        </button>
                      </>
                    ) : (
                      <>
                        Already have an account?{' '}
                        <button
                          type="button"
                          onClick={() => switchMode('login')}
                          disabled={busy}
                          className="font-bold text-copper-700 hover:text-copper-800"
                        >
                          Sign in
                        </button>
                      </>
                    )}
                    <span className="mx-1.5">·</span>
                    <button
                      type="button"
                      onClick={() => { if (!busy) onClose?.(); }}
                      disabled={busy}
                      className="font-semibold text-taupe hover:text-espresso"
                    >
                      Continue in demo mode
                    </button>
                  </p>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
