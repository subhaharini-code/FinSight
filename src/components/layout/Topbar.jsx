import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  ChevronDown,
  Database,
  LogIn,
  LogOut,
  Menu,
  Search,
  Sparkles,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { NOTIFICATIONS } from '../../data/mockData.js';
import { getUserInitials } from '../../utils/authValidation.js';
import { LUXE_EASE } from '../common/MotionPrimitives.jsx';

export function Topbar({
  pageTitle,
  pageSubtitle,
  onOpenMobileMenu,
  searchQuery,
  onSearchChange,
  onNavigate,
  companies,
  onSelectCompany,
  user = null,
  isAuthenticated = false,
  isAuthInitializing = false,
  onOpenAuth = null,
  onLogout = null,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const unreadCount = NOTIFICATIONS.filter((n) => n.unread).length;

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const searchResults =
    searchQuery.trim().length > 0
      ? companies.filter(
          (c) =>
            c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            c.sector.toLowerCase().includes(searchQuery.toLowerCase()) ||
            c.ticker.toLowerCase().includes(searchQuery.toLowerCase())
        )
      : [];

  return (
    <header className="sticky top-0 z-20 glass-cream px-4 sm:px-6 lg:px-8 py-3.5">
      <div className="flex items-center justify-between gap-4">
        {/* Left: mobile menu + page title */}
        <div className="flex items-center gap-3 min-w-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={onOpenMobileMenu}
            className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sand bg-ivory-50 text-espresso hover:bg-ivory-200 transition-colors shrink-0"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </motion.button>

          <div className="min-w-0">
            <motion.h1
              key={pageTitle}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: LUXE_EASE }}
              className="text-lg sm:text-xl font-bold tracking-tight text-espresso truncate"
            >
              {pageTitle}
            </motion.h1>
            {pageSubtitle && (
              <p className="hidden sm:block text-xs text-taupe truncate mt-0.5">{pageSubtitle}</p>
            )}
          </div>
        </div>

        {/* Right: search + notifications + profile */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Search input */}
          <div className="relative hidden md:block">
            <Search
              className={`absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 transition-colors ${
                searchFocused ? 'text-copper-600' : 'text-taupe-light'
              }`}
            />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search companies, sectors..."
              className="w-56 xl:w-72 rounded-xl border border-sand bg-ivory-50/90 pl-10 pr-8 py-2 text-sm text-espresso placeholder:text-taupe-light focus:border-copper-400 focus:bg-ivory-50 focus:outline-none focus:ring-2 focus:ring-copper-200/60 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-taupe hover:text-espresso"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            <AnimatePresence>
              {searchFocused && searchQuery.trim().length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.18 }}
                  className="absolute right-0 mt-2 w-72 rounded-2xl border border-sand bg-ivory-50 p-2 shadow-floating z-40"
                >
                  {searchResults.length > 0 ? (
                    searchResults.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onMouseDown={() => {
                          onSelectCompany(c.id);
                          onNavigate('overview');
                          onSearchChange('');
                        }}
                        className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-copper-50 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-espresso truncate">
                            {c.shortName}
                          </p>
                          <p className="text-[11px] text-taupe truncate">{c.sector}</p>
                        </div>
                        <span className="rounded bg-ivory-200 px-1.5 py-0.5 text-[10px] font-bold text-espresso-700">
                          {c.creditRating}
                        </span>
                      </button>
                    ))
                  ) : (
                    <p className="px-3 py-2.5 text-xs text-taupe">
                      No matching entities found in demo portfolio.
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                setNotifOpen((p) => !p);
                setProfileOpen(false);
              }}
              className="relative h-10 w-10 rounded-xl border border-sand bg-ivory-50 flex items-center justify-center text-espresso-700 hover:border-copper-300 hover:text-copper-700 transition-colors shadow-soft"
              aria-label="Notifications"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-copper-500 ring-2 ring-ivory-50" />
              )}
            </motion.button>

            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.2, ease: LUXE_EASE }}
                  className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-sand bg-ivory-50 p-3 shadow-floating z-40"
                >
                  <div className="flex items-center justify-between px-1 pb-2.5 border-b border-ivory-300">
                    <span className="text-xs font-bold uppercase tracking-[0.12em] text-espresso">
                      Alerts & Updates
                    </span>
                    <span className="rounded-full bg-copper-50 px-2 py-0.5 text-[10px] font-bold text-copper-700">
                      {unreadCount} New
                    </span>
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {NOTIFICATIONS.map((n) => (
                      <div
                        key={n.id}
                        className={`rounded-xl p-2.5 transition-colors ${
                          n.unread ? 'bg-copper-50/70' : 'hover:bg-ivory-200/70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-espresso">{n.title}</p>
                          <span className="text-[10px] text-taupe shrink-0">{n.time}</span>
                        </div>
                        <p className="text-[11px] text-taupe mt-1 leading-relaxed">{n.detail}</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Visible Sign In action when logged out */}
          {!isAuthenticated && !isAuthInitializing && onOpenAuth && (
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => onOpenAuth('login')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-copper-hero px-3.5 py-2 text-xs font-bold text-ivory-50 shadow-copper hover:brightness-105 transition-all shrink-0"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign In</span>
            </motion.button>
          )}

          {/* Profile menu */}
          <div className="relative" ref={profileRef}>
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                setProfileOpen((p) => !p);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2.5 rounded-xl border border-sand bg-ivory-50 pl-1.5 pr-3 py-1.5 shadow-soft hover:border-copper-300 transition-colors"
            >
              <div className="h-7 w-7 rounded-lg bg-copper-hero text-ivory-50 flex items-center justify-center text-xs font-bold">
                {isAuthenticated ? getUserInitials(user?.name, user?.email) : 'AD'}
              </div>
              <div className="hidden sm:block text-left leading-tight max-w-[140px]">
                <p className="text-xs font-bold text-espresso truncate">
                  {isAuthenticated ? user?.name || user?.email : 'Demo Analyst'}
                </p>
                <p className="text-[10px] text-taupe truncate">
                  {isAuthInitializing
                    ? 'Checking session...'
                    : isAuthenticated
                    ? 'Synced Account'
                    : 'Offline Demo Mode'}
                </p>
              </div>
              <ChevronDown className="hidden sm:block h-3.5 w-3.5 text-taupe" />
            </motion.button>

            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.2, ease: LUXE_EASE }}
                  className="absolute right-0 mt-2 w-64 rounded-2xl border border-sand bg-ivory-50 p-2 shadow-floating z-40"
                >
                  <div className="px-3 py-2.5 border-b border-ivory-300">
                    <div className="flex items-center gap-2">
                      <UserCheck className="h-3.5 w-3.5 text-copper-600 shrink-0" />
                      <p className="text-xs font-bold text-espresso truncate">
                        {isAuthenticated ? user?.name || 'Authenticated User' : 'Analyst Workspace'}
                      </p>
                    </div>
                    <p className="text-[11px] text-taupe mt-0.5 truncate">
                      {isAuthenticated ? user?.email : 'Demo Profile · Offline LocalStorage'}
                    </p>
                  </div>
                  <div className="p-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('reports');
                        setProfileOpen(false);
                      }}
                      className="w-full text-left rounded-lg px-3 py-2 text-xs font-semibold text-espresso-700 hover:bg-ivory-200 transition-colors"
                    >
                      Saved Credit Memos
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('settings');
                        setProfileOpen(false);
                      }}
                      className="w-full text-left rounded-lg px-3 py-2 text-xs font-semibold text-espresso-700 hover:bg-ivory-200 transition-colors"
                    >
                      Workspace Preferences
                    </button>

                    {isAuthenticated ? (
                      <>
                        <div className="flex items-center gap-1.5 rounded-lg bg-sage-soft border border-sage-border px-3 py-1.5 text-[11px] font-semibold text-sage mt-1">
                          <Database className="h-3 w-3 shrink-0" />
                          PostgreSQL Synced
                        </div>
                        {onLogout && (
                          <button
                            type="button"
                            onClick={() => {
                              setProfileOpen(false);
                              onLogout();
                            }}
                            className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-terracotta hover:bg-terracotta-soft transition-colors mt-1"
                          >
                            <LogOut className="h-3.5 w-3.5" />
                            Sign Out (Return to Demo)
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="flex items-center gap-1.5 rounded-lg bg-copper-50 px-3 py-1.5 text-[11px] font-semibold text-copper-700 mt-1">
                          <Sparkles className="h-3 w-3 shrink-0" />
                          Offline Demo Mode
                        </div>
                        {onOpenAuth && (
                          <div className="pt-1 space-y-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setProfileOpen(false);
                                onOpenAuth('login');
                              }}
                              className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-copper-700 hover:bg-copper-50 transition-colors"
                            >
                              <LogIn className="h-3.5 w-3.5" />
                              Sign In to Account
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setProfileOpen(false);
                                onOpenAuth('register');
                              }}
                              className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-espresso-700 hover:bg-ivory-200 transition-colors"
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              Create Account
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}

