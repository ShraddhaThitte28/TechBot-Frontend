"use client";

import React, { useState } from "react";
import {
  ChatCategory,
  CHAT_CATEGORIES,
  ThemeMode,
  UserPreferences,
} from "../types";
import { XIcon } from "./Icons";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  preferences: UserPreferences;
  isAuthenticated: boolean;
  onSave: (updates: UserPreferences) => Promise<void>;
}

export default function SettingsModal({
  isOpen,
  onClose,
  preferences,
  isAuthenticated,
  onSave,
}: SettingsModalProps) {
  const [theme, setTheme] = useState<ThemeMode>(preferences.theme);
  const [techName, setTechName] = useState<string>(
    preferences.custom_bot_names.technical_assistant
  );
  const [englishName, setEnglishName] = useState<string>(
    preferences.custom_bot_names.english_learning_assistant
  );
  const [defaultCategory, setDefaultCategory] = useState<ChatCategory>(
    preferences.default_category
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (techName.trim().length > 40 || englishName.trim().length > 40) {
      setError("Assistant names cannot exceed 40 characters.");
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        theme,
        custom_bot_names: {
          technical_assistant: techName.trim(),
          english_learning_assistant: englishName.trim(),
        },
        default_category: defaultCategory,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save preferences."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Personalization Settings
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Customize theme, assistant names, and default chat style.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            aria-label="Close settings"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Theme Mode */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
              Theme Mode
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["system", "light", "dark"] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTheme(mode)}
                  className={`py-2 px-3 rounded-xl text-xs font-medium capitalize border transition ${
                    theme === mode
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                      : "bg-zinc-50 dark:bg-zinc-800/60 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Chatbot Names */}
          <div className="space-y-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Custom Assistant Names (optional)
            </label>
            <div>
              <span className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                Technical Assistant Name
              </span>
              <input
                type="text"
                maxLength={40}
                value={techName}
                onChange={(e) => setTechName(e.target.value)}
                placeholder="Technical Assistant"
                className="w-full px-3 py-2 rounded-xl text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <span className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                English Learning Assistant Name
              </span>
              <input
                type="text"
                maxLength={40}
                value={englishName}
                onChange={(e) => setEnglishName(e.target.value)}
                placeholder="English Learning Assistant"
                className="w-full px-3 py-2 rounded-xl text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Default Chat Category */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
              Default Chat Category
            </label>
            <div className="grid grid-cols-2 gap-2">
              {CHAT_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setDefaultCategory(cat.id)}
                  className={`text-left p-2.5 rounded-xl border transition ${
                    defaultCategory === cat.id
                      ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300"
                      : "border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  <div className="text-xs font-semibold">{cat.label}</div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {cat.description}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {!isAuthenticated && (
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Sign in to sync your preferences across sessions in MongoDB.
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 transition"
            >
              {isSaving ? "Saving..." : "Save Preferences"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
