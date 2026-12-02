"use client";

import React from "react";
import { AssistantMetadata } from "../types";
import { TerminalIcon, BookOpenIcon, SparklesIcon } from "./Icons";

interface WelcomeScreenProps {
  assistant: AssistantMetadata;
  onSelectPrompt: (prompt: string) => void;
}

export default function WelcomeScreen({ assistant, onSelectPrompt }: WelcomeScreenProps) {
  const isTech = assistant.id === "technical_assistant";

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 max-w-3xl mx-auto w-full text-center select-none animate-fadeIn">
      {/* Glow Icon */}
      <div
        className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 shadow-xl text-white ${
          isTech
            ? "bg-gradient-to-tr from-blue-600 to-indigo-600 shadow-indigo-500/20"
            : "bg-gradient-to-tr from-emerald-600 to-teal-600 shadow-teal-500/20"
        }`}
      >
        {isTech ? <TerminalIcon className="w-8 h-8" /> : <BookOpenIcon className="w-8 h-8" />}
      </div>

      {/* Title & Badge */}
      <div className="flex items-center gap-2 mb-2">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          {assistant.name}
        </h2>
        <span
          className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
            isTech
              ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
              : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
          }`}
        >
          {assistant.badge}
        </span>
      </div>

      {/* Description */}
      <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-lg mb-8 leading-relaxed">
        {assistant.description}
      </p>

      {/* Topic pills */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-10 max-w-md">
        {assistant.topics.map((topic) => (
          <span
            key={topic}
            className="text-xs px-3 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700/60"
          >
            {topic}
          </span>
        ))}
      </div>

      {/* Starter Prompts Grid */}
      <div className="w-full">
        <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-4">
          <SparklesIcon className="w-4 h-4" />
          <span>Suggested Prompts to Get Started</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
          {assistant.starterPrompts.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => onSelectPrompt(prompt)}
              className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/60 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 group flex items-start justify-between gap-3 shadow-sm"
            >
              <span className="leading-snug">{prompt}</span>
              <span className="text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 group-hover:translate-x-0.5 transition-all text-base flex-shrink-0">
                &rarr;
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
