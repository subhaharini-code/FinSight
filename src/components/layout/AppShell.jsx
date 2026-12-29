import React, { useState } from 'react';
import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';
import { DemoDataBadge } from '../common/DemoDataBadge.jsx';

export function AppShell({
  activePage,
  onNavigate,
  pageTitle,
  pageSubtitle,
  searchQuery,
  onSearchChange,
  companies,
  onSelectCompany,
  user = null,
  isAuthenticated = false,
  isAuthInitializing = false,
  onOpenAuth = null,
  onLogout = null,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-warm-canvas">
      <Sidebar
        activePage={activePage}
        onNavigate={onNavigate}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 lg:pl-[264px]">
        <Topbar
          pageTitle={pageTitle}
          pageSubtitle={pageSubtitle}
          onOpenMobileMenu={() => setMobileOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          onNavigate={onNavigate}
          companies={companies}
          onSelectCompany={onSelectCompany}
          user={user}
          isAuthenticated={isAuthenticated}
          isAuthInitializing={isAuthInitializing}
          onOpenAuth={onOpenAuth}
          onLogout={onLogout}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        <footer className="px-4 sm:px-6 lg:px-8 py-5 border-t border-sand/60 max-w-[1440px] w-full mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-taupe">
            <div className="flex items-center gap-2.5">
              <span className="font-display font-semibold text-espresso">FinSight</span>
              <span>·</span>
              <span>Corporate Financial Analysis &amp; Credit Risk Intelligence (Phase 7)</span>
            </div>
            <DemoDataBadge
              label={
                isAuthenticated
                  ? 'PostgreSQL Companies · Demo Mode Preserved'
                  : 'LocalStorage Persisted · Sample Data Labeled'
              }
              compact
            />
          </div>
        </footer>
      </div>
    </div>
  );
}

