"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AdminAnalytics } from "../../types";
import { api, ApiError, getAuthToken } from "../../lib/api";
import { applyTheme, getStoredTheme } from "../../lib/theme";

type DashboardState =
  | { status: "loading" }
  | { status: "unauthenticated"; message: string }
  | { status: "forbidden"; message: string }
  | { status: "error"; message: string }
  | { status: "ready"; data: AdminAnalytics };

function formatDateShort(isoString: string): string {
  if (!isoString) return "—";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(isoString: string): string {
  if (!isoString) return "—";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return d.toLocaleString();
}

function resolveErrorState(err: unknown): DashboardState {
  if (err instanceof ApiError) {
    if (err.statusCode === 401) {
      return {
        status: "unauthenticated",
        message: err.message || "Your session has expired. Please sign in again.",
      };
    }
    if (err.statusCode === 403) {
      return {
        status: "forbidden",
        message:
          err.message ||
          "Administrator privileges are required to access this dashboard.",
      };
    }
    return {
      status: "error",
      message: err.message || "Failed to load admin analytics.",
    };
  }
  return {
    status: "error",
    message: "An unexpected error occurred while loading analytics.",
  };
}

export default function AdminDashboardPage() {
  const [state, setState] = useState<DashboardState>({ status: "loading" });
  const [refreshing, setRefreshing] = useState(false);

  const loadAnalytics = useCallback(async (isRefresh = false) => {
    const token = getAuthToken();
    if (!token) {
      setState({
        status: "unauthenticated",
        message: "Please sign in with an administrator account to view analytics.",
      });
      return;
    }

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setState({ status: "loading" });
    }

    try {
      const analytics = await api.getAdminAnalytics();
      setState({ status: "ready", data: analytics });
    } catch (err) {
      setState(resolveErrorState(err));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    applyTheme(getStoredTheme());
    let cancelled = false;

    const fetchInitial = async () => {
      const token = getAuthToken();
      if (!token) {
        if (!cancelled) {
          setState({
            status: "unauthenticated",
            message: "Please sign in with an administrator account to view analytics.",
          });
        }
        return;
      }

      try {
        const analytics = await api.getAdminAnalytics();
        if (!cancelled) {
          setState({ status: "ready", data: analytics });
        }
      } catch (err) {
        if (!cancelled) {
          setState(resolveErrorState(err));
        }
      }
    };

    void fetchInitial();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans">
      <header className="sticky top-0 z-10 border-b border-zinc-200 dark:border-zinc-800 bg-white/85 dark:bg-zinc-900/85 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-16 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 shrink-0 rounded-lg bg-indigo-600 text-white font-bold text-sm flex items-center justify-center">
              TB
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-semibold leading-tight truncate">
                TechBot Admin Dashboard
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 hidden sm:block">
                User activity, chatbot usage &amp; engagement analytics
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {state.status === "ready" && (
              <button
                type="button"
                onClick={() => loadAnalytics(true)}
                disabled={refreshing}
                className="text-xs font-medium px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 transition disabled:opacity-50 whitespace-nowrap"
              >
                {refreshing ? "Refreshing..." : "Refresh"}
              </button>
            )}
            <Link
              href="/chat"
              className="text-xs font-medium px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 transition whitespace-nowrap"
            >
              Back to Chat
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {state.status === "loading" && (
          <div className="space-y-6" aria-busy="true">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-28 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 animate-pulse"
                >
                  <div className="h-3 w-24 bg-zinc-200 dark:bg-zinc-800 rounded mb-3" />
                  <div className="h-7 w-16 bg-zinc-200 dark:bg-zinc-800 rounded" />
                </div>
              ))}
            </div>
            <div className="h-56 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse" />
          </div>
        )}

        {state.status === "unauthenticated" && (
          <div className="max-w-lg mx-auto mt-12 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 text-center shadow-sm">
            <h2 className="text-lg font-semibold mb-2">Sign In Required</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-6">
              {state.message}
            </p>
            <Link
              href="/chat"
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition"
            >
              Go to Chat &amp; Sign In
            </Link>
          </div>
        )}

        {state.status === "forbidden" && (
          <div className="max-w-lg mx-auto mt-12 rounded-2xl border border-amber-200 dark:border-amber-900/70 bg-white dark:bg-zinc-900 p-8 text-center shadow-sm">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold mb-3">
              403
            </div>
            <h2 className="text-lg font-semibold mb-2">Admin Access Required</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-6">
              {state.message}
            </p>
            <Link
              href="/chat"
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-medium bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 transition"
            >
              Return to Chat
            </Link>
          </div>
        )}

        {state.status === "error" && (
          <div className="max-w-lg mx-auto mt-12 rounded-2xl border border-rose-200 dark:border-rose-900 bg-white dark:bg-zinc-900 p-8 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-rose-700 dark:text-rose-300 mb-2">
              Unable to Load Analytics
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-6">
              {state.message}
            </p>
            <button
              type="button"
              onClick={() => loadAnalytics(false)}
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-medium bg-rose-600 hover:bg-rose-700 text-white transition"
            >
              Retry
            </button>
          </div>
        )}

        {state.status === "ready" && (
          <DashboardContent data={state.data} />
        )}
      </main>
    </div>
  );
}

function DashboardContent({ data }: { data: AdminAnalytics }) {
  const {
    overview,
    chatbot_usage,
    category_breakdown,
    ratings_summary,
    performance,
    daily_activity_7d,
    recent_activity,
    generated_at,
  } = data;

  const maxDailyMessages = Math.max(
    1,
    ...daily_activity_7d.map((d) => d.messages_count)
  );
  const totalBotConversations = chatbot_usage.reduce(
    (sum, b) => sum + b.conversations_count,
    0
  );
  const totalCategoryConversations = category_breakdown.reduce(
    (sum, c) => sum + c.conversations_count,
    0
  );

  return (
    <div className="space-y-8">
      {/* Top KPI Cards */}
      <section aria-label="Key metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Total Registered Users"
            value={overview.total_users.toLocaleString()}
            subtext={`Active (24h): ${overview.active_users_24h}`}
          />
          <KpiCard
            label="Active Users (7 Days)"
            value={overview.active_users_7d.toLocaleString()}
            subtext={
              overview.total_users > 0
                ? `${Math.round(
                    (overview.active_users_7d / overview.total_users) * 100
                  )}% of registered users`
                : "No registered users yet"
            }
          />
          <KpiCard
            label="Total Conversations"
            value={overview.total_conversations.toLocaleString()}
            subtext={
              overview.avg_messages_per_conversation !== null
                ? `Avg ${overview.avg_messages_per_conversation} msgs / chat`
                : "No conversations yet"
            }
          />
          <KpiCard
            label="Total Messages"
            value={overview.total_messages.toLocaleString()}
            subtext={`${overview.user_messages} user · ${overview.assistant_messages} assistant`}
          />
        </div>
      </section>

      {/* Chatbot Usage & Engagement Ratings */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chatbot Usage */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-4">
            Chatbot Usage Breakdown
          </h2>
          {totalBotConversations === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              No conversations recorded yet across assistants.
            </p>
          ) : (
            <div className="space-y-4">
              {chatbot_usage.map((bot) => {
                const pct =
                  totalBotConversations > 0
                    ? Math.round(
                        (bot.conversations_count / totalBotConversations) * 100
                      )
                    : 0;
                const barColor =
                  bot.chatbot_id === "technical_assistant"
                    ? "bg-indigo-600"
                    : "bg-emerald-600";
                return (
                  <div key={bot.chatbot_id}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="font-medium">{bot.label}</span>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        {bot.conversations_count} chats ({pct}%) ·{" "}
                        {bot.messages_count} msgs
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Category Breakdown */}
          <div className="mt-6 pt-5 border-t border-zinc-200 dark:border-zinc-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-3">
              Conversation Categories
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {category_breakdown.map((item) => {
                const pct =
                  totalCategoryConversations > 0
                    ? Math.round(
                        (item.conversations_count /
                          totalCategoryConversations) *
                          100
                      )
                    : 0;
                return (
                  <div
                    key={item.category}
                    className="rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-800 p-3"
                  >
                    <div className="text-xs capitalize text-zinc-500 dark:text-zinc-400">
                      {item.category}
                    </div>
                    <div className="text-lg font-semibold mt-0.5">
                      {item.conversations_count}
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {pct}%
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Ratings & Performance */}
        <div className="space-y-6">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-4">
              Response Ratings &amp; Satisfaction
            </h2>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 p-3">
                <div className="text-xs text-emerald-700 dark:text-emerald-300">
                  Thumbs Up
                </div>
                <div className="text-xl font-bold text-emerald-800 dark:text-emerald-200 mt-1">
                  {ratings_summary.thumbs_up}
                </div>
              </div>
              <div className="rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 p-3">
                <div className="text-xs text-rose-700 dark:text-rose-300">
                  Thumbs Down
                </div>
                <div className="text-xl font-bold text-rose-800 dark:text-rose-200 mt-1">
                  {ratings_summary.thumbs_down}
                </div>
              </div>
              <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-800 p-3">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Satisfaction
                </div>
                <div className="text-xl font-bold mt-1">
                  {ratings_summary.satisfaction_rate !== null
                    ? `${ratings_summary.satisfaction_rate}%`
                    : "—"}
                </div>
              </div>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-3">
              {ratings_summary.total_rated > 0
                ? `Based on ${ratings_summary.total_rated} rated assistant response${
                    ratings_summary.total_rated === 1 ? "" : "s"
                  }.`
                : "No assistant responses have been rated yet."}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-4">
              Chatbot Performance &amp; Cache Telemetry
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/60 p-3 border border-zinc-200 dark:border-zinc-800">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Cache Hit Rate
                </div>
                <div className="text-base font-semibold mt-0.5">
                  {performance.cache.hit_rate !== null
                    ? `${performance.cache.hit_rate}%`
                    : "—"}
                </div>
              </div>
              <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/60 p-3 border border-zinc-200 dark:border-zinc-800">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Hits / Misses
                </div>
                <div className="text-base font-semibold mt-0.5">
                  {performance.cache.hits} / {performance.cache.misses}
                </div>
              </div>
              <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/60 p-3 border border-zinc-200 dark:border-zinc-800">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Cache Entries
                </div>
                <div className="text-base font-semibold mt-0.5">
                  {performance.cache.size} / {performance.cache.max_size}
                </div>
              </div>
              <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/60 p-3 border border-zinc-200 dark:border-zinc-800">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Avg Latency
                </div>
                <div className="text-base font-semibold mt-0.5">
                  {performance.latency_tracking_available &&
                  performance.avg_response_latency_ms !== null
                    ? `${performance.avg_response_latency_ms} ms`
                    : "Not tracked"}
                </div>
              </div>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-3">
              In-memory LRU cache TTL: {performance.cache.ttl_seconds}s. Per-message response latency is not currently persisted in MongoDB.
            </p>
          </div>
        </div>
      </section>

      {/* 7-Day Activity */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-4">
          7-Day Message Activity (UTC)
        </h2>
        <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-40 pt-4">
          {daily_activity_7d.map((day) => {
            const heightPct =
              day.messages_count > 0
                ? Math.max(10, Math.round((day.messages_count / maxDailyMessages) * 100))
                : 4;
            return (
              <div
                key={day.date}
                className="flex flex-col items-center justify-end h-full gap-1.5"
              >
                <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                  {day.messages_count}
                </span>
                <div className="w-full max-w-[44px] flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-md transition-all ${
                      day.messages_count > 0
                        ? "bg-indigo-600 dark:bg-indigo-500"
                        : "bg-zinc-200 dark:bg-zinc-800"
                    }`}
                    style={{ height: `${heightPct}%` }}
                    title={`${day.date}: ${day.messages_count} messages, ${day.active_users} active users`}
                  />
                </div>
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  {day.date.slice(5)}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent User Activity */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Recent User Activity
          </h2>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            Showing up to 10 most recent accounts (private fields hidden)
          </span>
        </div>

        {recent_activity.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No registered users found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-xs uppercase text-zinc-500 dark:text-zinc-400">
                  <th className="py-2.5 pr-4 font-medium">User</th>
                  <th className="py-2.5 px-4 font-medium">Role</th>
                  <th className="py-2.5 px-4 font-medium text-right">
                    Conversations
                  </th>
                  <th className="py-2.5 px-4 font-medium text-right">
                    Messages
                  </th>
                  <th className="py-2.5 pl-4 font-medium text-right">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {recent_activity.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-4 font-medium">{item.name}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          item.role === "admin"
                            ? "bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300"
                            : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                        }`}
                      >
                        {item.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {item.conversations_count}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {item.messages_count}
                    </td>
                    <td className="py-3 pl-4 text-right text-xs text-zinc-500 dark:text-zinc-400">
                      {formatDateShort(item.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <footer className="text-xs text-zinc-500 dark:text-zinc-400 text-right">
        Last updated: {formatDateTime(generated_at)}
      </footer>
    </div>
  );
}

function KpiCard({
  label,
  value,
  subtext,
}: {
  label: string;
  value: string;
  subtext: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm">
      <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
        {label}
      </div>
      <div className="text-2xl font-bold tracking-tight mt-1.5">{value}</div>
      <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5">
        {subtext}
      </div>
    </div>
  );
}
