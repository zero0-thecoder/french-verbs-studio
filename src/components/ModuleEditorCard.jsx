import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { VERB_SECTIONS } from '../data/verbsData';

const SKILL_OPTIONS = [
  'Grammar',
  'Vocabulary',
  'Listening',
  'Reading',
  'Writing',
  'Speaking',
  'Exam Strategy',
];

const LEVEL_PRESETS = ['A1 Foundation', 'A2 → B1', 'CLB 5–6', 'CLB 7+', 'CLB 8+ Mastery'];

export function ModuleEditorCard({
  moduleForm,
  setModuleForm,
  onSubmit,
  onCancel,
  saving,
}) {
  const [objectiveDraft, setObjectiveDraft] = useState('');

  const objectives = Array.isArray(moduleForm.objectives) ? moduleForm.objectives : [];

  const handleAddObjective = () => {
    const clean = objectiveDraft.trim().slice(0, 180);
    if (!clean || objectives.length >= 8) return;
    setModuleForm({ ...moduleForm, objectives: [...objectives, clean] });
    setObjectiveDraft('');
  };

  const handleRemoveObjective = (idx) => {
    setModuleForm({
      ...moduleForm,
      objectives: objectives.filter((_, i) => i !== idx),
    });
  };

  return (
    <form
      onSubmit={onSubmit}
      className="bg-white border border-sand rounded-2xl p-6 space-y-5 ff-fade-in"
    >
      <div className="flex items-center justify-between gap-2 border-b border-sand pb-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-royal">
            {moduleForm.id ? 'Edit Topic / Unit' : 'Create Topic / Unit'}
          </h2>
          <p className="text-xs text-ink-muted">
            Group related lessons by subject (no fixed week schedule required).
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-medium text-ink-muted hover:text-crimson shrink-0"
        >
          Cancel
        </button>
      </div>

      {/* Row 1: Unit #, Skill, Order, Est. Pace */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <label className="space-y-1 text-xs font-semibold text-ink">
          Unit Number
          <input
            type="number"
            min={1}
            max={52}
            value={moduleForm.weekNumber}
            onChange={(e) => setModuleForm({ ...moduleForm, weekNumber: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm font-mono tabular-nums focus:border-royal"
          />
        </label>
        <label className="space-y-1 text-xs font-semibold text-ink">
          Skill Focus
          <select
            value={moduleForm.skillFocus}
            onChange={(e) => setModuleForm({ ...moduleForm, skillFocus: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
          >
            {SKILL_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-xs font-semibold text-ink">
          Sort Order
          <input
            type="number"
            min={0}
            max={1000}
            value={moduleForm.order}
            onChange={(e) => setModuleForm({ ...moduleForm, order: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm font-mono tabular-nums focus:border-royal"
          />
        </label>
        <label className="space-y-1 text-xs font-semibold text-ink">
          Est. Pace (optional)
          <input
            type="text"
            maxLength={40}
            value={moduleForm.estimatedHours}
            onChange={(e) => setModuleForm({ ...moduleForm, estimatedHours: e.target.value })}
            placeholder="e.g., 45 min total"
            className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
          />
        </label>
      </div>

      {/* Title & Brief Description */}
      <label className="block space-y-1 text-xs font-semibold text-ink">
        Topic / Unit Name
        <input
          type="text"
          required
          maxLength={140}
          value={moduleForm.title}
          onChange={(e) => setModuleForm({ ...moduleForm, title: e.target.value })}
          placeholder="e.g., Passé Composé & Imparfait Essentials"
          className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
        />
      </label>

      <label className="block space-y-1 text-xs font-semibold text-ink">
        Brief Description
        <textarea
          rows={2}
          maxLength={500}
          value={moduleForm.description}
          onChange={(e) => setModuleForm({ ...moduleForm, description: e.target.value })}
          placeholder="Briefly describe what this group of lessons covers..."
          className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
        />
      </label>

      {/* Target Level + Linked Verb Studio Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-ink">
            Target Level (optional)
            <input
              type="text"
              maxLength={40}
              value={moduleForm.targetLevel}
              onChange={(e) => setModuleForm({ ...moduleForm, targetLevel: e.target.value })}
              placeholder="e.g., CLB 7+"
              className="mt-1 w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
            />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {LEVEL_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setModuleForm({ ...moduleForm, targetLevel: preset })}
                className={`px-2 py-0.5 rounded-md border text-[11px] font-medium transition-colors ${
                  moduleForm.targetLevel === preset
                    ? 'border-royal bg-royal-soft text-royal'
                    : 'border-sand bg-white text-ink-muted hover:border-royal'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <label className="space-y-1 text-xs font-semibold text-ink">
          Link Verb Studio Quiz Section (optional)
          <select
            value={moduleForm.linkedVerbSectionId}
            onChange={(e) =>
              setModuleForm({ ...moduleForm, linkedVerbSectionId: e.target.value })
            }
            className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
          >
            <option value="">None</option>
            {VERB_SECTIONS.map((section) => (
              <option key={section.id} value={section.id}>
                Section {section.number} · {section.title}
              </option>
            ))}
          </select>
          <span className="block text-[11px] font-normal text-ink-subtle pt-0.5">
            Gives students a one-click button to drill matching verbs for this topic.
          </span>
        </label>
      </div>

      {/* Week Objectives Builder */}
      <div className="space-y-2 border border-sand rounded-xl p-4 bg-cream-soft/45">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-royal">
            What Students Will Learn ({objectives.length}/8)
          </span>
          <span className="text-[11px] text-ink-subtle">Optional bullet goals</span>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            maxLength={180}
            value={objectiveDraft}
            onChange={(e) => setObjectiveDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddObjective();
              }
            }}
            placeholder="e.g., Master être vs avoir auxiliary choice in passé composé"
            className="flex-1 px-3 py-1.5 rounded-lg border border-sand bg-white text-xs focus:border-royal"
          />
          <button
            type="button"
            disabled={!objectiveDraft.trim() || objectives.length >= 8}
            onClick={handleAddObjective}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-sand bg-white text-xs font-semibold text-royal hover:border-royal disabled:opacity-40 transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>

        {objectives.length > 0 && (
          <ul className="space-y-1.5 pt-1">
            {objectives.map((item, idx) => (
              <li
                key={idx}
                className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-white border border-sand text-xs text-ink"
              >
                <span className="min-w-0">• {item}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveObjective(idx)}
                  className="text-ink-muted hover:text-crimson shrink-0"
                  aria-label="Remove objective"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Instructor Topic Tip */}
      <label className="block space-y-1 text-xs font-semibold text-ink">
        Topic Study Tip (optional)
        <input
          type="text"
          maxLength={400}
          value={moduleForm.instructorTip}
          onChange={(e) => setModuleForm({ ...moduleForm, instructorTip: e.target.value })}
          placeholder="e.g., Read each lesson example aloud before attempting its paired quiz."
          className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
        />
      </label>

      {/* Publish & Focus Topic toggles */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1">
        <label className="inline-flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={moduleForm.isPublished}
            onChange={(e) => setModuleForm({ ...moduleForm, isPublished: e.target.checked })}
          />
          Publish immediately to students
        </label>
        <label className="inline-flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={Boolean(moduleForm.isCurrentWeek)}
            onChange={(e) => setModuleForm({ ...moduleForm, isCurrentWeek: e.target.checked })}
          />
          Pin as Current Focus Topic
        </label>
      </div>

      <div className="pt-2 flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark disabled:opacity-60 transition-colors"
        >
          {saving ? 'Saving...' : moduleForm.id ? 'Save Topic Changes' : 'Create Topic'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2.5 rounded-lg text-sm font-medium text-ink-muted hover:text-royal"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
