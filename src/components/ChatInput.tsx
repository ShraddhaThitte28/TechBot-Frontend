"use client";

import React, { useRef, useEffect } from "react";
import { SendIcon } from "./Icons";
import { ChatbotId, ASSISTANTS } from "../types";

interface ChatInputProps {
  input: string;
  setInput: (value: string) => void;
  onSend: () => void;
  isLoading: boolean;
  chatbotId: ChatbotId;
}

const MAX_CHARS = 8000;

export default function ChatInput({
  input,
  setInput,
  onSend,
  isLoading,
  chatbotId,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const assistant = ASSISTANTS[chatbotId];
  const charCount = input.length;
  const isOverLimit = charCount > MAX_CHARS;
  const canSend = input.trim().length > 0 && !isLoading && !isOverLimit;

  // Auto-resize textarea up to 200px
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        onSend();
      }
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 pb-4 pt-2">
      <div
        className={`relative flex flex-col rounded-2xl border bg-white dark:bg-zinc-900 shadow-md transition-all ${
          isOverLimit
            ? "border-red-500 ring-1 ring-red-500"
            : "border-zinc-300 dark:border-zinc-700/80 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20"
        }`}
      >
        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Message ${assistant.name}... (Press Enter to send, Shift+Enter for new line)`}
          rows={1}
          disabled={isLoading}
          className="w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none disabled:opacity-50"
        />

        {/* Bottom toolbar */}
        <div className="flex items-center justify-between px-3 pb-2 pt-1">
          {/* Character counter & info */}
          <div className="flex items-center gap-2 text-[11px]">
            <span
              className={`font-mono ${
                isOverLimit
                  ? "text-red-500 font-bold"
                  : charCount > 7000
                  ? "text-amber-500"
                  : "text-zinc-400 dark:text-zinc-500"
              }`}
            >
              {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()}
            </span>
            {isOverLimit && (
              <span className="text-red-500 font-medium">Message exceeds 8,000 character limit</span>
            )}
          </div>

          {/* Send Button */}
          <button
            onClick={onSend}
            disabled={!canSend}
            className={`p-2 rounded-xl flex items-center justify-center transition-all ${
              canSend
                ? "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-400 cursor-not-allowed"
            }`}
            title={canSend ? "Send message" : "Type a message to send"}
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <SendIcon className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Footnote */}
      <p className="text-center text-[11px] text-zinc-400 dark:text-zinc-500 mt-2">
        TechBot maintains chronological 20-message memory. Powered by Flask &amp; OpenRouter.
      </p>
    </div>
  );
}
