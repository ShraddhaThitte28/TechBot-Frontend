"use client";

import React, { useState } from "react";
import { Message, MessageRating, ChatbotId, ASSISTANTS } from "../types";
import { TerminalIcon, BookOpenIcon, UserIcon, CopyIcon, CheckIcon } from "./Icons";

interface MessageBubbleProps {
  message: Message;
  chatbotId: ChatbotId;
  customAssistantName?: string;
  onRateMessage?: (messageId: string, rating: MessageRating, feedback?: string) => Promise<void>;
}

function MessageBubble({
  message,
  chatbotId,
  customAssistantName,
  onRateMessage,
}: MessageBubbleProps) {
  const isUser = message.sender === "user";
  const [copied, setCopied] = useState(false);
  const [showFeedbackInput, setShowFeedbackInput] = useState(false);
  const [feedbackDraft, setFeedbackDraft] = useState(message.feedback || "");
  const [isRatingSaving, setIsRatingSaving] = useState(false);
  const assistant = ASSISTANTS[chatbotId];
  const displayName = customAssistantName?.trim() || assistant.name;
  const isTech = chatbotId === "technical_assistant";
  const canRate = !isUser && Boolean(onRateMessage) && !message.id.startsWith("temp-");

  const handleRate = async (nextRating: "up" | "down") => {
    if (!onRateMessage || isRatingSaving) return;
    const resolvedRating: MessageRating = message.rating === nextRating ? null : nextRating;
    setIsRatingSaving(true);
    try {
      await onRateMessage(message.id, resolvedRating);
      if (resolvedRating === "down") {
        setShowFeedbackInput(true);
      }
    } finally {
      setIsRatingSaving(false);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onRateMessage || isRatingSaving) return;
    setIsRatingSaving(true);
    try {
      await onRateMessage(message.id, message.rating ?? "down", feedbackDraft.trim());
      setShowFeedbackInput(false);
    } finally {
      setIsRatingSaving(false);
    }
  };

  const handleCopy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(message.content).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatTimestamp = (dateString?: string) => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch {
      return "";
    }
  };

  // Helper to render code blocks vs regular paragraphs
  const renderContent = (content: string) => {
    const parts = content.split(/(```[\s\S]*?```)/g);

    return parts.map((part, index) => {
      if (part.startsWith("```") && part.endsWith("```")) {
        const lines = part.slice(3, -3).trim().split("\n");
        const language = lines[0].trim();
        const code = (language && !lines[0].includes(" ") ? lines.slice(1) : lines).join("\n");

        return (
          <div key={index} className="my-3 rounded-lg overflow-hidden border border-zinc-800 bg-zinc-950 text-zinc-100 font-mono text-xs sm:text-sm">
            <div className="flex items-center justify-between px-3 py-1.5 bg-zinc-900 border-b border-zinc-800 text-zinc-400 text-xs">
              <span>{language || "code"}</span>
              <button
                type="button"
                onClick={() => {
                  if (typeof navigator !== "undefined" && navigator.clipboard) {
                    navigator.clipboard.writeText(code).catch(() => {});
                  }
                }}
                className="hover:text-zinc-200 transition-colors flex items-center gap-1"
              >
                <CopyIcon className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>
            </div>
            <pre className="p-3.5 overflow-x-auto whitespace-pre font-mono leading-relaxed">
              <code>{code}</code>
            </pre>
          </div>
        );
      }

      return (
        <p key={index} className="whitespace-pre-wrap break-words leading-relaxed">
          {part}
        </p>
      );
    });
  };

  return (
    <div className={`flex gap-3 my-4 group ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      {/* Avatar */}
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-white shadow-sm mt-0.5 ${
          isUser
            ? "bg-zinc-800 dark:bg-zinc-700"
            : isTech
            ? "bg-gradient-to-tr from-blue-600 to-indigo-600"
            : "bg-gradient-to-tr from-emerald-600 to-teal-600"
        }`}
      >
        {isUser ? (
          <UserIcon className="w-4 h-4" />
        ) : isTech ? (
          <TerminalIcon className="w-4 h-4" />
        ) : (
          <BookOpenIcon className="w-4 h-4" />
        )}
      </div>

      {/* Bubble Container */}
      <div
        className={`flex flex-col min-w-0 max-w-[85%] sm:max-w-[78%] ${
          isUser ? "items-end" : "items-start"
        }`}
      >
        {/* Name and Time Header */}
        <div className="flex items-center gap-2 mb-1 px-1">
          <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            {isUser ? "You" : displayName}
          </span>
          <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
            {formatTimestamp(message.created_at)}
          </span>
        </div>

        {/* Message Content Bubble */}
        <div
          className={`relative max-w-full overflow-hidden rounded-2xl px-4 py-3 text-sm transition-all ${
            isUser
              ? "bg-indigo-600 text-white rounded-tr-none shadow-sm shadow-indigo-600/10"
              : "bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border border-zinc-200/80 dark:border-zinc-800 rounded-tl-none shadow-sm"
          }`}
        >
          {renderContent(message.content)}

          {/* Rating, Feedback & Copy Actions for Assistant Bubble */}
          {!isUser && (
            <div className="mt-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2">
              <div className="flex items-center justify-between gap-2">
                {canRate ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isRatingSaving}
                      onClick={() => handleRate("up")}
                      className={`text-xs px-2 py-0.5 rounded-md border transition ${
                        message.rating === "up"
                          ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 font-medium"
                          : "border-transparent text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      }`}
                      title="Helpful response"
                      aria-label="Rate response helpful"
                    >
                      👍
                    </button>
                    <button
                      type="button"
                      disabled={isRatingSaving}
                      onClick={() => handleRate("down")}
                      className={`text-xs px-2 py-0.5 rounded-md border transition ${
                        message.rating === "down"
                          ? "bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 font-medium"
                          : "border-transparent text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      }`}
                      title="Unhelpful response"
                      aria-label="Rate response unhelpful"
                    >
                      👎
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFeedbackDraft(message.feedback || "");
                        setShowFeedbackInput((prev) => !prev);
                      }}
                      className="text-[11px] text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 px-1.5 py-0.5 rounded transition"
                    >
                      {message.feedback ? "Edit feedback" : "Feedback"}
                    </button>
                  </div>
                ) : (
                  <span />
                )}

                <button
                  onClick={handleCopy}
                  className="opacity-70 group-hover:opacity-100 transition-opacity text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 flex items-center gap-1.5 px-2 py-0.5 rounded"
                  title="Copy response"
                >
                  {copied ? (
                    <>
                      <CheckIcon className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-emerald-500 text-[11px]">Copied</span>
                    </>
                  ) : (
                    <>
                      <CopyIcon className="w-3.5 h-3.5" />
                      <span className="text-[11px]">Copy response</span>
                    </>
                  )}
                </button>
              </div>

              {message.feedback && !showFeedbackInput && (
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 italic">
                  Feedback: &ldquo;{message.feedback}&rdquo;
                </p>
              )}

              {showFeedbackInput && canRate && (
                <form onSubmit={handleFeedbackSubmit} className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={500}
                    value={feedbackDraft}
                    onChange={(e) => setFeedbackDraft(e.target.value)}
                    placeholder="Optional feedback on this response..."
                    className="flex-1 text-xs px-2.5 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={isRatingSaving}
                    className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 transition"
                  >
                    Save
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default React.memo(MessageBubble);
