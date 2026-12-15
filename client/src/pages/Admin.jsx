import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Edit3, Plus, Shield, Trash2, X } from 'lucide-react';
import { problemApi } from '../api/problemApi';
import { analyticsApi } from '../api/analyticsApi';
import DuelEditor from '../components/DuelEditor';
import { DEFAULT_STARTER_CODE } from '../utils/languages';
import { getDifficultyBadgeClass } from '../utils/verdicts';

const EMPTY_FORM = {
  title: '',
  slug: '',
  difficulty: 'Easy',
  tagsText: 'Arrays, Hash Maps',
  timeLimitSec: 2,
  memoryLimitKb: 256000,
  statement: '',
  constraints: '',
  starterCode: { ...DEFAULT_STARTER_CODE },
  sampleTests: [{ input: '', expectedOutput: '', explanation: '' }],
  hiddenTests: [{ input: '', expectedOutput: '' }],
  isActive: true,
};

export default function Admin() {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [activeStarterLang, setActiveStarterLang] = useState('javascript');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [reach, setReach] = useState(null);

  const loadProblems = useCallback(async () => {
    setLoading(true);
    try {
      const [data, reachRes] = await Promise.all([
        problemApi.list({ includeInactive: 'true' }),
        analyticsApi.getSummary().catch(() => null),
      ]);
      setProblems(data.problems || []);
      if (reachRes) setReach(reachRes);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to load problems',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProblems();
  }, [loadProblems]);

  const startCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      starterCode: { ...DEFAULT_STARTER_CODE },
      sampleTests: [{ input: '', expectedOutput: '', explanation: '' }],
      hiddenTests: [{ input: '', expectedOutput: '' }],
    });
    setActiveStarterLang('javascript');
    setShowForm(true);
    setFeedback({ type: '', message: '' });
  };

  const startEdit = async (id) => {
    setFeedback({ type: '', message: '' });
    try {
      const { problem } = await problemApi.getAdminById(id);
      setEditingId(id);
      setForm({
        title: problem.title || '',
        slug: problem.slug || '',
        difficulty: problem.difficulty || 'Easy',
        tagsText: (problem.tags || []).join(', '),
        timeLimitSec: problem.timeLimitSec || 2,
        memoryLimitKb: problem.memoryLimitKb || 256000,
        statement: problem.statement || '',
        constraints: problem.constraints || '',
        starterCode: {
          cpp: problem.starterCode?.cpp || DEFAULT_STARTER_CODE.cpp,
          java: problem.starterCode?.java || DEFAULT_STARTER_CODE.java,
          python: problem.starterCode?.python || DEFAULT_STARTER_CODE.python,
          javascript: problem.starterCode?.javascript || DEFAULT_STARTER_CODE.javascript,
        },
        sampleTests:
          problem.sampleTests?.length > 0
            ? problem.sampleTests
            : [{ input: '', expectedOutput: '', explanation: '' }],
        hiddenTests:
          problem.hiddenTests?.length > 0
            ? problem.hiddenTests
            : [{ input: '', expectedOutput: '' }],
        isActive: problem.isActive !== false,
      });
      setShowForm(true);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to load problem details',
      });
    }
  };

  const handleDelete = async (id) => {
    try {
      await problemApi.remove(id);
      setFeedback({ type: 'success', message: 'Problem archived successfully.' });
      await loadProblems();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to delete problem',
      });
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });

    const tags = form.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      title: form.title.trim(),
      ...(form.slug.trim() ? { slug: form.slug.trim().toLowerCase() } : {}),
      difficulty: form.difficulty,
      tags,
      timeLimitSec: Number(form.timeLimitSec),
      memoryLimitKb: Number(form.memoryLimitKb),
      statement: form.statement,
      constraints: form.constraints,
      starterCode: form.starterCode,
      sampleTests: form.sampleTests,
      hiddenTests: form.hiddenTests,
      isActive: form.isActive,
    };

    try {
      if (editingId) {
        await problemApi.update(editingId, payload);
        setFeedback({ type: 'success', message: 'Problem updated successfully.' });
      } else {
        await problemApi.create(payload);
        setFeedback({ type: 'success', message: 'Problem created successfully.' });
      }
      setShowForm(false);
      await loadProblems();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to save problem',
      });
    } finally {
      setSaving(false);
    }
  };

  const updateTestRow = (field, index, key, value) => {
    setForm((prev) => {
      const next = [...prev[field]];
      next[index] = { ...next[index], [key]: value };
      return { ...prev, [field]: next };
    });
  };

  const addTestRow = (field) => {
    setForm((prev) => ({
      ...prev,
      [field]: [
        ...prev[field],
        field === 'sampleTests'
          ? { input: '', expectedOutput: '', explanation: '' }
          : { input: '', expectedOutput: '' },
      ],
    }));
  };

  const removeTestRow = (field, index) => {
    setForm((prev) => {
      if (prev[field].length <= 1) return prev;
      return {
        ...prev,
        [field]: prev[field].filter((_, i) => i !== index),
      };
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-300">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Problem &amp; Test Case Manager</h1>
            <p className="text-xs text-slate-400">
              Admin control center for DSA statements, starter templates, and hidden test suites.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          <span>New Problem</span>
        </button>
      </div>

      {reach && (
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Unique Visitors
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-white">
              {reach.uniqueVisitors.toLocaleString()}
            </div>
            <div className="mt-0.5 font-mono text-xs text-slate-400">
              {reach.totalVisits.toLocaleString()} total opens
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Registered Users
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-emerald-400">
              {reach.registeredUsers.toLocaleString()}
            </div>
            <div className="mt-0.5 font-mono text-xs text-slate-400">
              {reach.activeUsers24h.toLocaleString()} active in 24h
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Live Online Now
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-indigo-400">
              {reach.liveOnline.toLocaleString()}
            </div>
            <div className="mt-0.5 font-mono text-xs text-slate-400">
              {reach.visitors24h.toLocaleString()} visitors in 24h
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Platform Usage
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-amber-400">
              {reach.completedDuels.toLocaleString()} duels
            </div>
            <div className="mt-0.5 font-mono text-xs text-slate-400">
              {reach.totalSubmissions.toLocaleString()} submissions
            </div>
          </div>
        </div>
      )}

      {feedback.message && (
        <div
          className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'error'
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSave}
          className="mt-6 space-y-6 rounded-2xl border border-slate-800 bg-[#111827] p-6"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <h2 className="text-lg font-semibold text-white">
              {editingId ? 'Edit Problem' : 'Create Problem'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-300">Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-[#0B0F19] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Difficulty</label>
              <select
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-[#0B0F19] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                required
                value={form.tagsText}
                onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-[#0B0F19] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Slug (optional)
              </label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="auto-generated-from-title"
                className="w-full rounded-xl border border-slate-700 bg-[#0B0F19] px-3 py-2 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Time Limit (sec)
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="15"
                value={form.timeLimitSec}
                onChange={(e) => setForm({ ...form, timeLimitSec: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-[#0B0F19] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-emerald-500"
                />
                <span>Active in Duel Pool</span>
              </label>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Problem Statement (Markdown)
              </label>
              <textarea
                rows={7}
                required
                value={form.statement}
                onChange={(e) => setForm({ ...form, statement: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-[#0B0F19] p-3 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Constraints (Markdown)
              </label>
              <textarea
                rows={7}
                value={form.constraints}
                onChange={(e) => setForm({ ...form, constraints: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-[#0B0F19] p-3 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Starter Code Editor */}
          <div>
            <label className="mb-2 block text-xs font-medium text-slate-300">
              Starter Code Templates
            </label>
            <div className="h-[260px]">
              <DuelEditor
                language={activeStarterLang}
                onLanguageChange={setActiveStarterLang}
                code={form.starterCode[activeStarterLang] || ''}
                onCodeChange={(val) =>
                  setForm((prev) => ({
                    ...prev,
                    starterCode: { ...prev.starterCode, [activeStarterLang]: val },
                  }))
                }
                height="215px"
              />
            </div>
          </div>

          {/* Sample Tests */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Sample Test Cases (Visible)
              </span>
              <button
                type="button"
                onClick={() => addTestRow('sampleTests')}
                className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800"
              >
                + Add Sample Test
              </button>
            </div>
            <div className="space-y-3">
              {form.sampleTests.map((t, idx) => (
                <div
                  key={idx}
                  className="grid gap-3 rounded-xl border border-slate-800 bg-[#0B0F19] p-3 sm:grid-cols-3"
                >
                  <textarea
                    rows={2}
                    required
                    placeholder="Stdin input"
                    value={t.input}
                    onChange={(e) => updateTestRow('sampleTests', idx, 'input', e.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-950 p-2 font-mono text-xs text-white"
                  />
                  <textarea
                    rows={2}
                    required
                    placeholder="Expected stdout"
                    value={t.expectedOutput}
                    onChange={(e) =>
                      updateTestRow('sampleTests', idx, 'expectedOutput', e.target.value)
                    }
                    className="rounded-lg border border-slate-700 bg-slate-950 p-2 font-mono text-xs text-white"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Explanation (optional)"
                      value={t.explanation || ''}
                      onChange={(e) =>
                        updateTestRow('sampleTests', idx, 'explanation', e.target.value)
                      }
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => removeTestRow('sampleTests', idx)}
                      className="rounded-lg border border-slate-800 px-2 text-rose-400 hover:bg-rose-500/10"
                      title="Remove test"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Hidden Tests */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                Hidden Test Cases (Server-Only)
              </span>
              <button
                type="button"
                onClick={() => addTestRow('hiddenTests')}
                className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800"
              >
                + Add Hidden Test
              </button>
            </div>
            <div className="space-y-3">
              {form.hiddenTests.map((t, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 rounded-xl border border-slate-800 bg-[#0B0F19] p-3"
                >
                  <textarea
                    rows={2}
                    required
                    placeholder="Stdin input"
                    value={t.input}
                    onChange={(e) => updateTestRow('hiddenTests', idx, 'input', e.target.value)}
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 p-2 font-mono text-xs text-white"
                  />
                  <textarea
                    rows={2}
                    required
                    placeholder="Expected stdout"
                    value={t.expectedOutput}
                    onChange={(e) =>
                      updateTestRow('hiddenTests', idx, 'expectedOutput', e.target.value)
                    }
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 p-2 font-mono text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => removeTestRow('hiddenTests', idx)}
                    className="rounded-lg border border-slate-800 p-2 text-rose-400 hover:bg-rose-500/10"
                    title="Remove hidden test"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-500 px-6 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Problem'}
            </button>
          </div>
        </form>
      )}

      {/* Problem Table */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-800 bg-[#111827]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-[#0E1422] text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Title</th>
                <th className="px-5 py-3.5">Difficulty</th>
                <th className="px-5 py-3.5">Tags</th>
                <th className="px-5 py-3.5">Samples</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                    Loading problems...
                  </td>
                </tr>
              ) : problems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                    No problems found. Create your first problem above.
                  </td>
                </tr>
              ) : (
                problems.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-800/30">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-white">{p.title}</div>
                      <div className="font-mono text-xs text-slate-500">{p.slug}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-block rounded-md border px-2 py-0.5 text-xs font-medium ${getDifficultyBadgeClass(
                          p.difficulty
                        )}`}
                      >
                        {p.difficulty}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {(p.tags || []).map((t) => (
                          <span
                            key={t}
                            className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-300">
                      {p.sampleTests?.length || 0}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                          p.isActive
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {p.isActive ? 'Active' : 'Archived'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(p._id)}
                          className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
                          title="Edit problem"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p._id)}
                          className="rounded-lg border border-slate-800 p-1.5 text-rose-400 hover:bg-rose-500/10"
                          title="Archive problem"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
