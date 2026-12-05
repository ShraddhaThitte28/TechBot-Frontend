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

  const unescapeMarkdown = (text: string): string =>
    text.replace(/\\([\\`*_{}[\]()#+\-.!|"'])/g, "$1");

  const renderInlineMarkdown = (text: string, keyPrefix: string): React.ReactNode[] => {
    const tokens = text.split(/(`[^`]+`)/g);
    const nodes: React.ReactNode[] = [];

    tokens.forEach((token, tokenIdx) => {
      if (!token) return;
      if (token.startsWith("`") && token.endsWith("`") && token.length >= 2) {
        nodes.push(
          <code
            key={`${keyPrefix}-code-${tokenIdx}`}
            className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-mono text-[0.85em]"
          >
            {token.slice(1, -1)}
          </code>
        );
        return;
      }

      // Match **bold**, __bold__, *italic*, or _italic_ (avoiding snake_case underscores)
      const inlinePattern = /(\*\*[^*\n]+?\*\*|__[^_\n]+?__|(?<!\\)\*(?!\s)[^*\n]+?(?<!\s)\*|(?<![\w\\])_(?!\s)[^_\n]+?(?<!\s)_(?!\w))/g;
      let lastIndex = 0;
      let match: RegExpExecArray | null;
      let partIdx = 0;

      while ((match = inlinePattern.exec(token)) !== null) {
        if (match.index > lastIndex) {
          nodes.push(
            <React.Fragment key={`${keyPrefix}-txt-${tokenIdx}-${partIdx++}`}>
              {unescapeMarkdown(token.slice(lastIndex, match.index))}
            </React.Fragment>
          );
        }

        const matched = match[0];
        if (
          (matched.startsWith("**") && matched.endsWith("**")) ||
          (matched.startsWith("__") && matched.endsWith("__"))
        ) {
          nodes.push(
            <strong
              key={`${keyPrefix}-b-${tokenIdx}-${partIdx++}`}
              className="font-semibold text-zinc-900 dark:text-zinc-100"
            >
              {renderInlineMarkdown(matched.slice(2, -2), `${keyPrefix}-bi-${tokenIdx}-${partIdx}`)}
            </strong>
          );
        } else if (
          (matched.startsWith("*") && matched.endsWith("*")) ||
          (matched.startsWith("_") && matched.endsWith("_"))
        ) {
          nodes.push(
            <em key={`${keyPrefix}-i-${tokenIdx}-${partIdx++}`} className="italic">
              {unescapeMarkdown(matched.slice(1, -1))}
            </em>
          );
        }

        lastIndex = inlinePattern.lastIndex;
      }

      if (lastIndex < token.length) {
        nodes.push(
          <React.Fragment key={`${keyPrefix}-tail-${tokenIdx}-${partIdx}`}>
            {unescapeMarkdown(token.slice(lastIndex))}
          </React.Fragment>
        );
      }
    });

    return nodes;
  };

  const isTableSeparator = (line: string): boolean => {
    const trimmed = line.trim();
    return /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(trimmed);
  };

  const parseTableRow = (line: string): string[] => {
    let trimmed = line.trim();
    if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
    if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
    return trimmed.split("|").map((cell) => cell.trim());
  };

  const renderMarkdownBlock = (block: string, blockKey: string): React.ReactNode[] => {
    const lines = block.replace(/\r\n/g, "\n").split("\n");
    const elements: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i += 1;
        continue;
      }

      // Horizontal rule
      if (/^([-*_])\1{2,}$/.test(trimmed)) {
        elements.push(
          <hr key={`${blockKey}-hr-${i}`} className="my-3 border-zinc-200 dark:border-zinc-700/80" />
        );
        i += 1;
        continue;
      }

      // Headings (# to ####)
      const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const headingText = headingMatch[2].trim();
        const headingClasses: Record<number, string> = {
          1: "text-base font-bold text-zinc-900 dark:text-zinc-100 mt-3 mb-1.5",
          2: "text-[15px] font-bold text-zinc-900 dark:text-zinc-100 mt-3 mb-1.5",
          3: "text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-2.5 mb-1",
          4: "text-sm font-semibold text-zinc-800 dark:text-zinc-200 mt-2 mb-1",
        };
        elements.push(
          <div key={`${blockKey}-h-${i}`} role="heading" aria-level={level} className={headingClasses[level]}>
            {renderInlineMarkdown(headingText, `${blockKey}-h-${i}`)}
          </div>
        );
        i += 1;
        continue;
      }

      // Markdown table
      if (trimmed.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        const headers = parseTableRow(lines[i]);
        i += 2;
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
          rows.push(parseTableRow(lines[i]));
          i += 1;
        }
        elements.push(
          <div
            key={`${blockKey}-tbl-${i}`}
            className="my-3 overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-700/80"
          >
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead className="bg-zinc-50 dark:bg-zinc-800/80">
                <tr>
                  {headers.map((header, hIdx) => (
                    <th
                      key={`${blockKey}-th-${i}-${hIdx}`}
                      className="px-3 py-2 font-semibold text-zinc-900 dark:text-zinc-100 border-b border-zinc-200 dark:border-zinc-700"
                    >
                      {renderInlineMarkdown(header, `${blockKey}-th-${i}-${hIdx}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/80 dark:divide-zinc-800">
                {rows.map((row, rIdx) => (
                  <tr key={`${blockKey}-tr-${i}-${rIdx}`} className="bg-white dark:bg-zinc-900/40">
                    {headers.map((_, cIdx) => (
                      <td
                        key={`${blockKey}-td-${i}-${rIdx}-${cIdx}`}
                        className="px-3 py-2 text-zinc-700 dark:text-zinc-300 align-top"
                      >
                        {renderInlineMarkdown(row[cIdx] ?? "", `${blockKey}-td-${i}-${rIdx}-${cIdx}`)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      // Unordered list
      if (/^\s*[-*•]\s+/.test(line)) {
        const items: string[] = [];
        const startIdx = i;
        while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*[-*•]\s+/, ""));
          i += 1;
        }
        elements.push(
          <ul key={`${blockKey}-ul-${startIdx}`} className="my-2 ml-5 list-disc space-y-1 leading-relaxed">
            {items.map((item, idx) => (
              <li key={`${blockKey}-uli-${startIdx}-${idx}`} className="break-words">
                {renderInlineMarkdown(item, `${blockKey}-uli-${startIdx}-${idx}`)}
              </li>
            ))}
          </ul>
        );
        continue;
      }

      // Ordered list
      if (/^\s*\d+[.)]\s+/.test(line)) {
        const items: string[] = [];
        const startIdx = i;
        while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*\d+[.)]\s+/, ""));
          i += 1;
        }
        elements.push(
          <ol key={`${blockKey}-ol-${startIdx}`} className="my-2 ml-5 list-decimal space-y-1 leading-relaxed">
            {items.map((item, idx) => (
              <li key={`${blockKey}-oli-${startIdx}-${idx}`} className="break-words">
                {renderInlineMarkdown(item, `${blockKey}-oli-${startIdx}-${idx}`)}
              </li>
            ))}
          </ol>
        );
        continue;
      }

      // Regular paragraph
      const paraLines: string[] = [];
      const startIdx = i;
      while (
        i < lines.length &&
        lines[i].trim() !== "" &&
        !/^([-*_])\1{2,}$/.test(lines[i].trim()) &&
        !/^(#{1,4})\s+/.test(lines[i].trim()) &&
        !/^\s*[-*•]\s+/.test(lines[i]) &&
        !/^\s*\d+[.)]\s+/.test(lines[i]) &&
        !(lines[i].includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        paraLines.push(lines[i]);
        i += 1;
      }

      elements.push(
        <p key={`${blockKey}-p-${startIdx}`} className="my-1.5 break-words leading-relaxed">
          {paraLines.map((pLine, pIdx) => (
            <React.Fragment key={`${blockKey}-pl-${startIdx}-${pIdx}`}>
              {pIdx > 0 && <br />}
              {renderInlineMarkdown(pLine, `${blockKey}-pl-${startIdx}-${pIdx}`)}
            </React.Fragment>
          ))}
        </p>
      );
    }

    return elements;
  };

  // Helper to render code blocks and formatted Markdown for assistant messages
  const renderContent = (content: string) => {
    if (isUser) {
      return (
        <p className="whitespace-pre-wrap break-words leading-relaxed">
          {content}
        </p>
      );
    }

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

      if (!part.trim()) return null;

      return (
        <div key={index} className="space-y-1">
          {renderMarkdownBlock(part, `b-${index}`)}
        </div>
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
