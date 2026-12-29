// Separate localStorage repository for Phase 6 Custom Saved Scenarios.
// Kept strictly isolated from Phase 2–5 company data so original statements are never overwritten.

const SCENARIOS_KEY = 'finsight_phase6_scenarios_v1';

export function loadSavedScenarios() {
  try {
    const raw = localStorage.getItem(SCENARIOS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistScenarios(list) {
  try {
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify(list));
  } catch {
    // Graceful no-op
  }
}

export function createSavedScenario({ companyId, year, name, inputs }) {
  const id = `scn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const record = {
    id,
    companyId,
    year,
    name: String(name || 'Custom Scenario').trim(),
    inputs: { ...inputs },
    updatedAt: new Date().toISOString(),
  };
  const next = [record, ...loadSavedScenarios()];
  persistScenarios(next);
  return { record, list: next };
}

export function renameSavedScenario(id, newName) {
  const clean = String(newName || '').trim();
  const next = loadSavedScenarios().map((s) =>
    s.id === id ? { ...s, name: clean || s.name, updatedAt: new Date().toISOString() } : s
  );
  persistScenarios(next);
  return next;
}

export function deleteSavedScenario(id) {
  const next = loadSavedScenarios().filter((s) => s.id !== id);
  persistScenarios(next);
  return next;
}
