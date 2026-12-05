import React from "react";
import Link from "next/link";
import {
  TerminalIcon,
  BookOpenIcon,
  SparklesIcon,
  ArrowRightIcon,
  ShieldCheckIcon,
  ZapIcon,
  HistoryIcon,
} from "../components/Icons";
import { ASSISTANTS } from "../types";

export default function Home() {
  const techBot = ASSISTANTS["technical_assistant"];
  const englishBot = ASSISTANTS["english_learning_assistant"];

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans selection:bg-indigo-500 selection:text-white">
      {/* Top Navigation */}
      <header className="border-b border-zinc-200 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-500 flex items-center justify-center text-white font-bold text-lg shadow-md shadow-indigo-500/20">
              T
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight">TechBot</span>
              <span className="hidden sm:inline-block ml-2 text-xs px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">
                Multi-Assistant Platform
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-xs sm:text-sm font-medium px-3.5 py-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/chat?assistant=technical_assistant"
              className="text-xs sm:text-sm font-medium px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-all shadow-sm shadow-indigo-600/20 flex items-center gap-1.5"
            >
              <span>Open Chat</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-12 sm:py-16 flex flex-col items-center">
        {/* Hero Section */}
        <div className="text-center max-w-3xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-5">
            <SparklesIcon className="w-3.5 h-3.5" />
            <span>AI Multi-Assistant Chatbot</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-zinc-900 dark:text-white mb-5 leading-tight">
            Specialized AI Assistants for{" "}
            <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 bg-clip-text text-transparent">
              Tech & Language
            </span>
          </h1>

          <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl mx-auto">
            TechBot provides two purpose-built, guardrailed chatbot personas powered by
            Flask, OpenRouter AI integration, MongoDB persistence, and conversational memory.
          </p>
        </div>

        {/* Two Chatbot Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-5xl mb-16">
          {/* Card 1: Technical Assistant */}
          <div className="flex flex-col justify-between rounded-3xl border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/60 p-6 sm:p-8 shadow-lg shadow-zinc-200/50 dark:shadow-none hover:border-indigo-500/50 transition-all group relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition-all" />

            <div>
              {/* Icon and Badge */}
              <div className="flex items-center justify-between mb-6">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
                  <TerminalIcon className="w-7 h-7" />
                </div>
                <span className="text-xs px-3 py-1 rounded-full font-medium bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  {techBot.badge}
                </span>
              </div>

              {/* Title & Tagline */}
              <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
                {techBot.name}
              </h2>
              <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400 mb-4">
                {techBot.tagline}
              </p>

              {/* Description */}
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed mb-6">
                {techBot.description}
              </p>

              {/* Topic Tags */}
              <div className="flex flex-wrap gap-2 mb-8">
                {techBot.topics.map((topic) => (
                  <span
                    key={topic}
                    className="text-xs px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200/80 dark:border-zinc-700/60"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </div>

            {/* CTA Button */}
            <Link
              href="/chat?assistant=technical_assistant"
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 transition-all group-hover:shadow-indigo-600/40"
            >
              <span>Start Technical Chat</span>
              <ArrowRightIcon className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {/* Card 2: English Learning Assistant */}
          <div className="flex flex-col justify-between rounded-3xl border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/60 p-6 sm:p-8 shadow-lg shadow-zinc-200/50 dark:shadow-none hover:border-emerald-500/50 transition-all group relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all" />

            <div>
              {/* Icon and Badge */}
              <div className="flex items-center justify-between mb-6">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-teal-500/30">
                  <BookOpenIcon className="w-7 h-7" />
                </div>
                <span className="text-xs px-3 py-1 rounded-full font-medium bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  {englishBot.badge}
                </span>
              </div>

              {/* Title & Tagline */}
              <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
                {englishBot.name}
              </h2>
              <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400 mb-4">
                {englishBot.tagline}
              </p>

              {/* Description */}
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed mb-6">
                {englishBot.description}
              </p>

              {/* Topic Tags */}
              <div className="flex flex-wrap gap-2 mb-8">
                {englishBot.topics.map((topic) => (
                  <span
                    key={topic}
                    className="text-xs px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200/80 dark:border-zinc-700/60"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </div>

            {/* CTA Button */}
            <Link
              href="/chat?assistant=english_learning_assistant"
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-medium text-sm flex items-center justify-center gap-2 shadow-md shadow-teal-600/20 transition-all group-hover:shadow-teal-600/40"
            >
              <span>Start English Chat</span>
              <ArrowRightIcon className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Architectural Features Row */}
        <div className="w-full max-w-5xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/60 dark:bg-zinc-900/40 p-6 sm:p-8">
          <div className="text-center mb-6">
            <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">
              Core Architectural Highlights
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/80 dark:border-indigo-800/80">
                <ZapIcon className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  OpenRouter AI Integration
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  Real-time AI responses delivered through Flask and OpenRouter&apos;s OpenAI-compatible API.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/80">
                <HistoryIcon className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  20-Message Memory
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  Latest 20 messages retrieved chronologically from MongoDB for coherent multi-turn dialogue.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200/80 dark:border-purple-800/80">
                <ShieldCheckIcon className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  Guardrails & User Isolation
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  Dual-layer domain guardrails, JWT authentication, and strict cross-user data isolation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800 py-6 text-center text-xs text-zinc-400 dark:text-zinc-500">
        <p>TechBot © 2026. Built with Next.js 16, React 19, TypeScript, Tailwind CSS, Python Flask & MongoDB.</p>
      </footer>
    </div>
  );
}
