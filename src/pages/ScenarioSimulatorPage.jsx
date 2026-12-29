import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookmarkPlus,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Database,
  Pencil,
  RefreshCw,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CompanySelector } from '../components/common/CompanySelector.jsx';
import { DemoDataBadge } from '../components/common/DemoDataBadge.jsx';
import { BlueprintModelSketch } from '../components/common/FinanceSketchArt.jsx';
import {
  ActionButton,
  LUXE_EASE,
  ScrollReveal,
} from '../components/common/MotionPrimitives.jsx';
import { BAND_COLORS } from '../components/risk/RiskScoreGauge.jsx';
import {
  DEFAULT_SCENARIO_INPUTS,
  SCENARIO_ASSUMPTION_NOTES,
  SCENARIO_PRESETS,
  runScenarioSimulation,
} from '../utils/scenarioEngine.js';
import {
  createSavedScenario,
  deleteSavedScenario,
  loadSavedScenarios,
  renameSavedScenario,
} from '../services/scenarioRepository.js';
import { normalizeBackendFiscalYear } from '../services/financialYearMapper.js';
import { formatCr } from '../utils/threeStatements.js';

const SLIDER_DEFS = [
  { key: 'revenueGrowthPct', label: 'Revenue Growth / Decline', min: -40, max: 40, step: 1, unit: '%' },
  { key: 'cogsShiftPct', label: 'Cost of Goods Sold Shift', min: -30, max: 30, step: 1, unit: '%' },
  { key: 'opexShiftPct', label: 'Operating Expenses Shift', min: -30, max: 30, step: 1, unit: '%' },
  { key: 'financeCostShiftPct', label: 'Finance Costs / Interest Shift', min: -50, max: 80, step: 2, unit: '%' },
  { key: 'debtChangePct', label: 'Total Debt Change', min: -50, max: 60, step: 2, unit: '%' },
  { key: 'currentAssetsChangePct', label: 'Non-Cash Current Assets', min: -40, max: 40, step: 1, unit: '%' },
  { key: 'currentLiabilitiesChangePct', label: 'Operating Current Liabilities', min: -40, max: 40, step: 1, unit: '%' },
  { key: 'capexChangePct', label: 'Capital Expenditure (CapEx)', min: -50, max: 80, step: 2, unit: '%' },
];

export function ScenarioSimulatorPage({
  companies,
  selectedCompany,
  onSelectCompany,
  persistenceMode = 'demo',
  backendScenarios = [],
  isScenariosLoading = false,
  scenariosError = null,
  isScenariosMutating = false,
  onRetryScenarios = null,
  onCreateScenario = null,
  onUpdateScenario = null,
  onDeleteScenario = null,
  legacyScenarioMigrationCount = 0,
  onOpenScenarioMigration = null,
}) {
  const isAuthenticatedMode = persistenceMode === 'authenticated';
  const [selectedYear, setSelectedYear] = useState('');
  const [activePreset, setActivePreset] = useState('base');
  const [inputs, setInputs] = useState({ ...DEFAULT_SCENARIO_INPUTS });
  const [savedScenarios, setSavedScenarios] = useState(() => loadSavedScenarios());
  const [saveName, setSaveName] = useState('');
  const [saveError, setSaveError] = useState(null);
  const [loadedScenarioId, setLoadedScenarioId] = useState(null);
  const [editingScenarioId, setEditingScenarioId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);
  const actionLockRef = useRef(false);

  const financialYears = selectedCompany?.financialYears || [];
  const yearLabels = useMemo(() => financialYears.map((fy) => fy.year), [financialYears]);

  useEffect(() => {
    if (yearLabels.length > 0 && !yearLabels.includes(selectedYear)) {
      setSelectedYear(yearLabels[yearLabels.length - 1]);
    } else if (yearLabels.length === 0) {
      setSelectedYear('');
    }
  }, [selectedCompany?.id, yearLabels.join('|'), selectedYear]);

  // Clear loaded scenario reference when switching company or persistence mode
  useEffect(() => {
    setLoadedScenarioId(null);
    setEditingScenarioId(null);
    setSaveError(null);
  }, [selectedCompany?.id, persistenceMode]);

  const activeIndex = financialYears.findIndex((fy) => fy.year === selectedYear);
  const fyRecord = activeIndex >= 0 ? financialYears[activeIndex] : financialYears[financialYears.length - 1] || null;
  const priorFyRecord = activeIndex > 0 ? financialYears[activeIndex - 1] : null;

  const sim = useMemo(
    () =>
      runScenarioSimulation({
        fyRecord,
        priorFyRecord,
        industry: selectedCompany?.industry || selectedCompany?.sector || '',
        inputs,
      }),
    [fyRecord, priorFyRecord, selectedCompany?.industry, selectedCompany?.sector, inputs]
  );

  const companySaved = useMemo(
    () =>
      isAuthenticatedMode
        ? backendScenarios
        : savedScenarios.filter((s) => s.companyId === selectedCompany?.id),
    [isAuthenticatedMode, backendScenarios, savedScenarios, selectedCompany?.id]
  );

  const applyPreset = (presetId) => {
    const preset = SCENARIO_PRESETS[presetId];
    if (!preset) return;
    setActivePreset(presetId);
    setLoadedScenarioId(null);
    setInputs({ ...preset.inputs });
  };

  const updateDriver = (key, rawVal) => {
    const parsed = Number(rawVal);
    if (!Number.isFinite(parsed)) return;
    setActivePreset('custom');
    setInputs((prev) => ({ ...prev, [key]: parsed }));
  };

  const matchYearLabel = (targetLabel) => {
    if (!targetLabel) return null;
    if (yearLabels.includes(targetLabel)) return targetLabel;
    try {
      const targetNorm = normalizeBackendFiscalYear(targetLabel);
      return (
        yearLabels.find((yr) => {
          try {
            return normalizeBackendFiscalYear(yr) === targetNorm;
          } catch {
            return false;
          }
        }) || null
      );
    } catch {
      return null;
    }
  };

  const handleSaveScenario = async (e) => {
    e.preventDefault();
    if (!selectedCompany || !fyRecord || actionLockRef.current || isScenariosMutating) return;
    const label = saveName.trim() || `Custom ${new Date().toLocaleDateString('en-IN')}`;
    setSaveError(null);

    if (isAuthenticatedMode && onCreateScenario) {
      actionLockRef.current = true;
      try {
        const created = await onCreateScenario(selectedCompany, {
          name: label,
          year: fyRecord.year,
          inputs,
        });
        setSaveName('');
        if (created?.id) setLoadedScenarioId(created.id);
      } catch (err) {
        setSaveError(err?.message || 'Unable to save scenario to PostgreSQL.');
      } finally {
        actionLockRef.current = false;
      }
      return;
    }

    const { list } = createSavedScenario({
      companyId: selectedCompany.id,
      year: fyRecord.year,
      name: label,
      inputs,
    });
    setSavedScenarios(list);
    setSaveName('');
  };

  const handleUpdateLoadedAssumptions = async (scn) => {
    if (!isAuthenticatedMode || !onUpdateScenario || !selectedCompany || actionLockRef.current || isScenariosMutating) {
      return;
    }
    setSaveError(null);
    actionLockRef.current = true;
    try {
      await onUpdateScenario(selectedCompany, scn, {
        year: fyRecord?.year || scn.year,
        inputs,
      });
    } catch (err) {
      setSaveError(err?.message || 'Unable to update scenario assumptions.');
    } finally {
      actionLockRef.current = false;
    }
  };

  const handleRenameConfirm = async (scn) => {
    if (!editingName.trim()) {
      setEditingScenarioId(null);
      return;
    }
    if (isAuthenticatedMode && onUpdateScenario && selectedCompany) {
      if (actionLockRef.current || isScenariosMutating) return;
      setSaveError(null);
      actionLockRef.current = true;
      try {
        await onUpdateScenario(selectedCompany, scn, { name: editingName.trim() });
        setEditingScenarioId(null);
        setEditingName('');
      } catch (err) {
        setSaveError(err?.message || 'Unable to rename scenario.');
      } finally {
        actionLockRef.current = false;
      }
      return;
    }
    const list = renameSavedScenario(scn.id, editingName);
    setSavedScenarios(list);
    setEditingScenarioId(null);
    setEditingName('');
  };

  const handleDeleteScenario = (scn) => {
    if (isAuthenticatedMode && onDeleteScenario && selectedCompany) {
      onDeleteScenario(selectedCompany, scn);
      if (loadedScenarioId === scn.id) setLoadedScenarioId(null);
      return;
    }
    setSavedScenarios(deleteSavedScenario(scn.id));
    if (loadedScenarioId === scn.id) setLoadedScenarioId(null);
  };

  if (!selectedCompany || !fyRecord) {
    return (
      <div className="space-y-6">
        {companies.length > 0 && selectedCompany && (
          <div className="flex justify-end">
            <CompanySelector
              companies={companies}
              selectedCompany={selectedCompany}
              onSelect={onSelectCompany}
            />
          </div>
        )}
        <div className="rounded-3xl card-surface p-10 text-center space-y-2">
          <h3 className="text-base font-bold text-espresso">Scenario Simulator requires financial data</h3>
          <p className="text-sm text-taupe">
            Add at least one complete three-statement financial year to simulate scenarios.
          </p>
        </div>
      </div>
    );
  }

  const compareChartData = sim?.supported
    ? [
        {
          metric: 'Revenue',
          Original: sim.baseModel.income.lines.revenue ?? 0,
          Simulated: sim.simulatedModel.income.lines.revenue ?? 0,
        },
        {
          metric: 'EBITDA',
          Original: sim.baseModel.income.lines.ebitda ?? 0,
          Simulated: sim.simulatedModel.income.lines.ebitda ?? 0,
        },
        {
          metric: 'EBIT',
          Original: sim.baseModel.income.lines.ebit ?? 0,
          Simulated: sim.simulatedModel.income.lines.ebit ?? 0,
        },
        {
          metric: 'PAT',
          Original: sim.baseModel.income.lines.pat ?? 0,
          Simulated: sim.simulatedModel.income.lines.pat ?? 0,
        },
        {
          metric: 'OCF',
          Original: sim.baseModel.cashFlow.lines.ocf ?? 0,
          Simulated: sim.simulatedModel.cashFlow.lines.ocf ?? 0,
        },
      ]
    : [];

  const baseRiskPalette = BAND_COLORS[sim?.baseRisk?.classification?.id] || BAND_COLORS.insufficient;
  const simRiskPalette = BAND_COLORS[sim?.simulatedRisk?.classification?.id] || BAND_COLORS.insufficient;

  return (
    <div className="space-y-6">
      {/* Hero Banner with Hand-Drawn Blueprint Projection Sketch */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: LUXE_EASE }}
        className="relative overflow-hidden rounded-3xl card-surface p-5 sm:p-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <DemoDataBadge label="Double-Entry Immutable Simulation" />
              <span className="inline-flex items-center gap-1 rounded-full bg-ivory-200 border border-sand px-2.5 py-0.5 text-[11px] font-bold text-espresso-700">
                <Sparkles className="h-3 w-3 text-copper-600" />
                Phase 6 · 8-Driver Model
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-[26px] font-semibold tracking-tight text-espresso">
              Corporate Scenario Simulator
            </h2>
            <p className="text-sm text-taupe max-w-xl">
              Stress-test <strong className="text-espresso">{selectedCompany.shortName}</strong> across 8 operational &amp; balance-sheet levers. Original stored statements remain untouched.
            </p>
          </div>
          <div className="lg:col-span-5">
            <BlueprintModelSketch className="h-[116px] w-full" />
          </div>
        </div>
      </motion.section>

      {/* Company + FY + Preset Bar */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <CompanySelector
            companies={companies}
            selectedCompany={selectedCompany}
            onSelect={onSelectCompany}
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-taupe mr-1">
              <Calendar className="h-3.5 w-3.5 text-copper-600" />
              Base FY:
            </span>
            {yearLabels.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                className={`rounded-full px-3 py-1 text-xs font-bold border transition-all ${
                  fyRecord.year === yr
                    ? 'bg-copper-hero border-copper-600 text-ivory-50 shadow-soft'
                    : 'bg-ivory-50 border-sand text-taupe hover:border-copper-300'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>

        <div className="inline-flex flex-wrap gap-1 rounded-2xl bg-ivory-200 p-1.5 border border-sand/80 self-start">
          {[
            { id: 'base', label: 'Base Case' },
            { id: 'optimistic', label: 'Optimistic' },
            { id: 'pessimistic', label: 'Pessimistic' },
            { id: 'custom', label: 'Custom' },
          ].map((p) => {
            const active = activePreset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => (p.id === 'custom' ? setActivePreset('custom') : applyPreset(p.id))}
                className={`relative rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  active ? 'text-copper-800' : 'text-taupe hover:text-espresso'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="scenarioPresetPill"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-ivory-50 shadow-soft border border-copper-200/80"
                  />
                )}
                <span className="relative z-10">{p.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {!sim?.supported ? (
        <div className="rounded-3xl bg-ochre-soft border border-ochre-border p-8 text-center space-y-2">
          <AlertTriangle className="mx-auto h-7 w-7 text-ochre" />
          <h3 className="text-base font-bold text-espresso">Complete Three Statements Required</h3>
          <p className="text-sm text-roast max-w-lg mx-auto">{sim?.reason}</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left: 8 Sliders + Numeric Inputs + Save Panel */}
            <div className="xl:col-span-5 space-y-5">
              <div className="rounded-3xl card-surface p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="h-9 w-9 rounded-xl bg-copper-50 border border-copper-200 flex items-center justify-center text-copper-600">
                      <SlidersHorizontal className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-espresso">Model Assumptions</h3>
                      <p className="text-[11px] text-taupe">Adjust sliders or enter exact % shifts</p>
                    </div>
                  </div>
                  <ActionButton
                    variant="secondary"
                    onClick={() => applyPreset('base')}
                    className="text-xs py-1.5 px-3"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </ActionButton>
                </div>

                <div className="space-y-4">
                  {SLIDER_DEFS.map((def) => {
                    const val = inputs[def.key];
                    return (
                      <div key={def.key} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-xs font-bold text-espresso-700">{def.label}</label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={def.min}
                              max={def.max}
                              step={def.step}
                              value={val}
                              onChange={(e) => updateDriver(def.key, e.target.value)}
                              className="w-16 rounded-lg border border-sand bg-ivory-50 px-2 py-0.5 text-right text-xs font-bold tabular-nums text-espresso focus:border-copper-400 focus:outline-none"
                            />
                            <span className="text-xs font-bold text-copper-700">{def.unit}</span>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={def.min}
                          max={def.max}
                          step={def.step}
                          value={val}
                          onChange={(e) => updateDriver(def.key, e.target.value)}
                          className="w-full finsight-slider"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Save / Reload / Rename / Delete Custom Scenarios */}
              <div className="rounded-3xl card-surface p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookmarkPlus className="h-4 w-4 text-copper-600" />
                    <h3 className="text-sm font-bold text-espresso">
                      {isAuthenticatedMode ? 'Saved Scenarios (PostgreSQL)' : 'Saved Scenarios (LocalStorage)'}
                    </h3>
                  </div>
                  {isAuthenticatedMode && legacyScenarioMigrationCount > 0 && onOpenScenarioMigration && (
                    <button
                      type="button"
                      onClick={onOpenScenarioMigration}
                      disabled={isScenariosMutating}
                      className="inline-flex items-center gap-1 rounded-full border border-copper-200 bg-copper-50 px-2.5 py-0.5 text-[10.5px] font-bold text-copper-700 hover:bg-copper-100 disabled:opacity-50"
                    >
                      <Database className="h-3 w-3" />
                      Import ({legacyScenarioMigrationCount})
                    </button>
                  )}
                </div>

                {isAuthenticatedMode && scenariosError && (
                  <div className="rounded-xl border border-terracotta-border bg-terracotta-soft px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-semibold text-terracotta">
                    <span className="truncate">{scenariosError}</span>
                    {onRetryScenarios && (
                      <button
                        type="button"
                        onClick={onRetryScenarios}
                        className="inline-flex items-center gap-1 rounded-lg border border-terracotta-border bg-ivory-50 px-2 py-0.5 text-[10.5px] font-bold text-terracotta shrink-0"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Retry
                      </button>
                    )}
                  </div>
                )}

                <form onSubmit={handleSaveScenario} className="flex gap-2">
                  <input
                    type="text"
                    value={saveName}
                    disabled={isScenariosMutating}
                    onChange={(e) => {
                      setSaveName(e.target.value);
                      if (saveError) setSaveError(null);
                    }}
                    placeholder="Scenario name (e.g., Rate Hike 2027)..."
                    className="flex-1 rounded-xl border border-sand bg-ivory-50 px-3 py-2 text-xs text-espresso placeholder:text-taupe-light focus:border-copper-400 focus:outline-none disabled:opacity-60"
                  />
                  <ActionButton
                    type="submit"
                    disabled={isScenariosMutating}
                    className="text-xs py-2 px-3.5 whitespace-nowrap"
                  >
                    {isScenariosMutating ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      'Save'
                    )}
                  </ActionButton>
                </form>

                {saveError && (
                  <p className="text-[11px] font-semibold text-terracotta">{saveError}</p>
                )}

                {isAuthenticatedMode && isScenariosLoading ? (
                  <div className="py-5 text-center text-xs text-taupe flex items-center justify-center gap-2">
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-copper-600" />
                    Loading saved scenarios...
                  </div>
                ) : companySaved.length === 0 ? (
                  <p className="text-xs text-taupe italic">
                    No saved scenarios yet for {selectedCompany.shortName}.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {companySaved.map((scn) => {
                      const isLoaded = loadedScenarioId === scn.id;
                      return (
                        <div
                          key={scn.id}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
                            isLoaded
                              ? 'bg-copper-50/90 border-copper-300'
                              : 'bg-ivory-200/70 border-sand'
                          }`}
                        >
                          {editingScenarioId === scn.id ? (
                            <div className="flex items-center gap-1.5 flex-1">
                              <input
                                type="text"
                                value={editingName}
                                disabled={isScenariosMutating}
                                onChange={(e) => setEditingName(e.target.value)}
                                className="flex-1 rounded-lg border border-copper-300 bg-ivory-50 px-2 py-1 text-xs font-semibold text-espresso"
                                autoFocus
                              />
                              <button
                                type="button"
                                disabled={isScenariosMutating}
                                onClick={() => handleRenameConfirm(scn)}
                                className="rounded-lg bg-sage-soft p-1 text-sage disabled:opacity-50"
                                title="Confirm rename"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setInputs({ ...DEFAULT_SCENARIO_INPUTS, ...scn.inputs });
                                setActivePreset('custom');
                                setLoadedScenarioId(scn.id);
                                const matchedYr = matchYearLabel(scn.year);
                                if (matchedYr) setSelectedYear(matchedYr);
                              }}
                              className="text-left min-w-0 flex-1 group"
                            >
                              <p className="font-bold text-espresso group-hover:text-copper-700 truncate">
                                {scn.name}
                              </p>
                              <p className="text-[10.5px] text-taupe">
                                Base: {scn.year} · Rev {(scn.inputs?.revenueGrowthPct ?? 0) >= 0 ? '+' : ''}
                                {scn.inputs?.revenueGrowthPct ?? 0}%
                              </p>
                            </button>
                          )}
                          <div className="flex items-center gap-1 shrink-0">
                            {isAuthenticatedMode && isLoaded && editingScenarioId !== scn.id && (
                              <button
                                type="button"
                                disabled={isScenariosMutating}
                                onClick={() => handleUpdateLoadedAssumptions(scn)}
                                className="p-1.5 rounded-lg text-sage hover:bg-sage-soft disabled:opacity-50"
                                title="Update saved assumptions"
                              >
                                <Save className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isScenariosMutating}
                              onClick={() => {
                                setEditingScenarioId(scn.id);
                                setEditingName(scn.name);
                              }}
                              className="p-1.5 rounded-lg text-taupe hover:text-copper-700 hover:bg-ivory-50 disabled:opacity-50"
                              title="Rename scenario"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isScenariosMutating}
                              onClick={() => handleDeleteScenario(scn)}
                              className="p-1.5 rounded-lg text-terracotta hover:bg-terracotta-soft disabled:opacity-50"
                              title="Delete scenario"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Impact Summary, Credit Risk Impact, Before/After Chart */}
            <div className="xl:col-span-7 space-y-5">
              {/* Credit Risk Score & Double-Entry Consistency Card */}
              <div className="rounded-3xl bg-copper-hero p-5 sm:p-6 text-ivory-50 shadow-copper space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-copper-100">
                    Credit Risk Impact (Phase 5 Engine)
                  </span>
                  <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-bold">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/18 px-2.5 py-0.5">
                      <CheckCircle2 className="h-3 w-3" />
                      BS Diff: ₹{formatCr(sim.simulatedModel.balance.balanceDiff)}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/18 px-2.5 py-0.5">
                      <CheckCircle2 className="h-3 w-3" />
                      CF Diff: ₹{formatCr(sim.simulatedModel.cashFlow.cashDiff)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div>
                      <p className="text-[11px] text-copper-100">Original Risk</p>
                      <p className="text-3xl font-extrabold tabular-nums">
                        {sim.baseRisk.overallScore ?? '—'}
                      </p>
                      <span className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${baseRiskPalette.bg} ${baseRiskPalette.text}`}>
                        {sim.baseRisk.classification?.label}
                      </span>
                    </div>

                    <ArrowRight className="h-5 w-5 text-copper-100 shrink-0" />

                    <div>
                      <p className="text-[11px] text-copper-100">Simulated Risk</p>
                      <p className="text-3xl font-extrabold tabular-nums">
                        {sim.simulatedRisk.overallScore ?? '—'}
                      </p>
                      <span className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${simRiskPalette.bg} ${simRiskPalette.text}`}>
                        {sim.simulatedRisk.classification?.label}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white/15 border border-white/20 px-4 py-3 text-right">
                    <p className="text-[10.5px] uppercase tracking-wider text-copper-100 font-bold">
                      Score Change
                    </p>
                    <p className="text-2xl font-extrabold tabular-nums">
                      {sim.deltas.riskScore !== null
                        ? `${sim.deltas.riskScore > 0 ? '+' : ''}${sim.deltas.riskScore} pts`
                        : '—'}
                    </p>
                    <p className="text-[10.5px] text-copper-100">
                      {sim.deltas.riskScore > 0
                        ? 'Higher credit risk'
                        : sim.deltas.riskScore < 0
                        ? 'Improved resilience'
                        : 'Unchanged'}
                    </p>
                  </div>
                </div>

                {sim.negativeCashWarning && (
                  <div className="rounded-xl bg-terracotta/90 px-3.5 py-2 text-xs font-semibold text-ivory-50 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Simulated cash turns negative — entity would require external liquidity or credit line draw.
                  </div>
                )}
              </div>

              {/* Original vs Simulated KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                {[
                  { label: 'Revenue', base: sim.baseModel.income.lines.revenue, next: sim.simulatedModel.income.lines.revenue, diff: sim.deltas.revenue },
                  { label: 'EBITDA', base: sim.baseModel.income.lines.ebitda, next: sim.simulatedModel.income.lines.ebitda, diff: sim.deltas.ebitda },
                  { label: 'EBIT', base: sim.baseModel.income.lines.ebit, next: sim.simulatedModel.income.lines.ebit, diff: sim.deltas.ebit },
                  { label: 'Net Profit (PAT)', base: sim.baseModel.income.lines.pat, next: sim.simulatedModel.income.lines.pat, diff: sim.deltas.pat },
                ].map((k) => {
                  const pos = (k.diff ?? 0) >= 0;
                  return (
                    <div key={k.label} className="rounded-2xl card-surface p-4 space-y-1">
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-taupe">{k.label}</p>
                      <p className="text-lg font-extrabold text-espresso tabular-nums">
                        ₹{formatCr(k.next)} Cr
                      </p>
                      <p className={`inline-flex items-center gap-0.5 text-[11px] font-bold tabular-nums ${pos ? 'text-sage' : 'text-terracotta'}`}>
                        {pos ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                        {k.diff !== null ? `₹${formatCr(k.diff, true)} Cr` : '—'}
                      </p>
                      <p className="text-[10px] text-taupe">Base: ₹{formatCr(k.base)} Cr</p>
                    </div>
                  );
                })}
              </div>

              {/* Before vs After Interactive Chart */}
              <div className="rounded-3xl card-surface p-5 sm:p-6">
                <h3 className="text-sm font-bold text-espresso mb-4">
                  Original vs Simulated Financial Performance (₹ Cr)
                </h3>
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={compareChartData} margin={{ top: 10, right: 12, left: -12, bottom: 2 }}>
                      <CartesianGrid strokeDasharray="4 5" stroke="#E9DEC9" vertical={false} />
                      <XAxis dataKey="metric" axisLine={false} tickLine={false} tick={{ fill: '#533728', fontSize: 12, fontWeight: 600 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#876D5D', fontSize: 11 }} />
                      <Tooltip cursor={{ fill: '#F5EEE5' }} />
                      <Legend wrapperStyle={{ fontSize: '11.5px', fontWeight: 600 }} />
                      <Bar dataKey="Original" fill="#5A3A28" radius={[6, 6, 0, 0]} animationDuration={750} />
                      <Bar dataKey="Simulated" fill="#C2632F" radius={[6, 6, 0, 0]} animationDuration={850} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>

          {/* All 17 Ratios Impact Comparison Table */}
          <ScrollReveal>
            <div className="rounded-3xl card-surface overflow-hidden">
              <div className="px-6 py-4 border-b border-sand bg-ivory-200/50">
                <h3 className="text-sm font-bold text-espresso">
                  Ratio Impact Analysis (Original vs Simulated — All 17 Ratios)
                </h3>
                <p className="text-xs text-taupe">Recomputed live via Phase 4 Financial Ratio Engine</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[660px]">
                  <thead>
                    <tr className="bg-ivory-200/70 border-b border-sand text-[11px] font-bold uppercase tracking-wider text-taupe">
                      <th className="py-3 px-6">Ratio</th>
                      <th className="py-3 px-4 text-right">Original</th>
                      <th className="py-3 px-4 text-right">Simulated</th>
                      <th className="py-3 px-6 text-right">Delta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ivory-300 text-xs sm:text-sm">
                    {sim.baseRatioBundle.ratios.map((br) => {
                      const sr = sim.simulatedRatioBundle.byId[br.id];
                      const diff =
                        br.value !== null && sr?.value !== null ? sr.value - br.value : null;
                      const fav =
                        diff === null
                          ? null
                          : Math.abs(diff) < 0.001
                          ? true
                          : br.higherIsBetter
                          ? diff > 0
                          : diff < 0;
                      const deltaUnit = br.unit === '%' ? ' pp' : br.unit;
                      return (
                        <tr key={br.id} className="hover:bg-ivory-200/40">
                          <td className="py-2.5 px-6 font-bold text-espresso">{br.name}</td>
                          <td className="py-2.5 px-4 text-right tabular-nums text-taupe-dark">
                            {br.formatted}
                          </td>
                          <td className="py-2.5 px-4 text-right tabular-nums font-bold text-espresso">
                            {sr?.formatted || 'N/A'}
                          </td>
                          <td
                            className={`py-2.5 px-6 text-right tabular-nums font-bold ${
                              diff === null
                                ? 'text-taupe'
                                : fav
                                ? 'text-sage'
                                : 'text-terracotta'
                            }`}
                          >
                            {diff !== null
                              ? `${diff > 0 ? '+' : ''}${diff.toFixed(br.decimals)}${deltaUnit}`
                              : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </ScrollReveal>

          {/* Assumptions Accordion */}
          <ScrollReveal>
            <div className="rounded-3xl card-surface overflow-hidden">
              <button
                type="button"
                onClick={() => setAssumptionsOpen((v) => !v)}
                className="w-full flex items-center justify-between gap-3 px-6 py-4 text-left hover:bg-ivory-200/45 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span className="h-8 w-8 rounded-xl bg-ivory-200 border border-sand flex items-center justify-center text-espresso-700">
                    <BookOpen className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-espresso">
                      Modelling Assumptions &amp; Double-Entry Reconciliation Proof
                    </h3>
                    <p className="text-xs text-taupe">
                      How revenue, working capital, debt &amp; CapEx keep Balance Sheet and Cash Flow synchronized
                    </p>
                  </div>
                </div>
                <motion.span animate={{ rotate: assumptionsOpen ? 180 : 0 }}>
                  <ChevronDown className="h-4 w-4 text-taupe" />
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {assumptionsOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: LUXE_EASE }}
                    className="overflow-hidden border-t border-ivory-300"
                  >
                    <ul className="px-6 py-4 space-y-2 text-xs text-roast list-disc pl-10 leading-relaxed">
                      {SCENARIO_ASSUMPTION_NOTES.map((n, i) => (
                        <li key={i}>{n}</li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </ScrollReveal>
        </>
      )}
    </div>
  );
}
