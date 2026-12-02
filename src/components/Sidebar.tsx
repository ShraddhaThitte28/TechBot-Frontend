"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Conversation, ChatbotId, User } from "../types";
import {
  PlusIcon,
  MessageSquareIcon,
  TerminalIcon,
  BookOpenIcon,
  XIcon,
  ArrowLeftIcon,
  UserIcon,
  Edit2Icon,
  TrashIcon,
  CheckIcon,
  LogOutIcon,
} from "./Icons";

interface SidebarProps {
  currentAssistant: ChatbotId;
  onSelectAssistant: (id: ChatbotId) => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onRenameConversation?: (id: string, newTitle: string) => Promise<void>;
  onDeleteConversation?: (id: string) => Promise<void>;
  user: User | null;
  onLoginDemo?: () => void;
  onOpenAuthModal?: () => void;
  onLogout?: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({
  currentAssistant,
  onSelectAssistant,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onRenameConversation,
  onDeleteConversation,
  user,
  onLoginDemo,
  onOpenAuthModal,
  onLogout,
  isOpen,
  onClose,
}: SidebarProps) {
  const isTech = currentAssistant === "technical_assistant";

  // State for inline conversation renaming
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);

  // State for conversation delete confirmation
  const [deletingConvId, setDeletingConvId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const startRename = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingConvId(conv.id);
    setEditingTitle(conv.title || "Untitled Conversation");
    setDeletingConvId(null);
  };

  const handleSaveRename = async (convId: string, e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editingTitle.trim() || isRenaming) return;

    setIsRenaming(true);
    try {
      if (onRenameConversation) {
        await onRenameConversation(convId, editingTitle.trim());
      }
      setEditingConvId(null);
    } catch (err) {
      console.error("Rename failed:", err);
    } finally {
      setIsRenaming(false);
    }
  };

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingConvId(null);
  };

  const startDelete = (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingConvId(convId);
    setEditingConvId(null);
  };

  const handleConfirmDelete = async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDeleting) return;

    setIsDeleting(true);
    try {
      if (onDeleteConversation) {
        await onDeleteConversation(convId);
      }
      setDeletingConvId(null);
    } catch (err) {
      console.error("Delete failed:", err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCancelDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingConvId(null);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Panel */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 w-72 sm:w-80 flex flex-col bg-zinc-900 text-zinc-200 border-r border-zinc-800 transform transition-transform duration-200 ease-in-out md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Top Header */}
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 font-bold text-base">
              T
            </div>
            <div>
              <span className="font-bold text-white text-base tracking-tight group-hover:text-indigo-400 transition-colors">
                TechBot
              </span>
              <span className="block text-[10px] text-zinc-400">AI Multi-Assistant</span>
            </div>
          </Link>

          {/* Close button on mobile */}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 md:hidden"
            title="Close sidebar"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Assistant Switcher */}
        <div className="p-3 border-b border-zinc-800/80 bg-zinc-950/40">
          <div className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-2 px-1">
            Active Assistant
          </div>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-zinc-900 rounded-xl border border-zinc-800">
            <button
              type="button"
              onClick={() => onSelectAssistant("technical_assistant")}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-all ${
                isTech
                  ? "bg-indigo-600 text-white shadow-xs font-semibold"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
              }`}
            >
              <TerminalIcon className="w-3.5 h-3.5" />
              <span className="truncate">Technical</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectAssistant("english_learning_assistant")}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-all ${
                !isTech
                  ? "bg-emerald-600 text-white shadow-xs font-semibold"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
              }`}
            >
              <BookOpenIcon className="w-3.5 h-3.5" />
              <span className="truncate">English</span>
            </button>
          </div>
        </div>

        {/* New Chat Button */}
        <div className="p-3">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-zinc-700 bg-zinc-800/80 hover:bg-zinc-800 text-sm font-medium text-white transition-all shadow-sm hover:border-zinc-600"
          >
            <PlusIcon className="w-4 h-4 text-indigo-400" />
            <span>New Chat</span>
          </button>
        </div>

        {/* Conversation History List */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          <div className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider px-2 py-1">
            {isTech ? "Technical Chats" : "English Chats"}
          </div>

          {conversations.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-zinc-500">
              No conversations yet. Start a new chat!
            </div>
          ) : (
            conversations.map((conv) => {
              const isActive = conv.id === activeConversationId;
              const isEditing = conv.id === editingConvId;
              const isConfirmingDelete = conv.id === deletingConvId;

              // Inline Edit Mode
              if (isEditing) {
                return (
                  <form
                    key={conv.id}
                    onSubmit={(e) => handleSaveRename(conv.id, e)}
                    className="p-1 rounded-xl bg-zinc-800 border border-indigo-500 flex items-center gap-1"
                  >
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      autoFocus
                      maxLength={100}
                      className="flex-1 bg-transparent px-2 py-1 text-xs text-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isRenaming}
                      className="p-1 text-emerald-400 hover:text-emerald-300 transition-colors"
                      title="Save title"
                    >
                      <CheckIcon className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelRename}
                      className="p-1 text-zinc-400 hover:text-zinc-200 transition-colors"
                      title="Cancel"
                    >
                      <XIcon className="w-3.5 h-3.5" />
                    </button>
                  </form>
                );
              }

              // Delete Confirmation Mode
              if (isConfirmingDelete) {
                return (
                  <div
                    key={conv.id}
                    className="p-2 rounded-xl bg-red-950/60 border border-red-800 text-xs flex items-center justify-between gap-2"
                  >
                    <span className="text-red-300 font-medium truncate">Delete chat?</span>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleConfirmDelete(conv.id, e)}
                        disabled={isDeleting}
                        className="px-2 py-0.5 rounded bg-red-600 hover:bg-red-700 text-white font-medium text-[11px] transition-colors"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelDelete}
                        className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                );
              }

              // Standard Item Mode: clickable selection button with separate action buttons (no nested buttons or nested divs in buttons)
              return (
                <div
                  key={conv.id}
                  className={`group relative w-full flex items-center justify-between rounded-xl transition-all ${
                    isActive
                      ? "bg-zinc-800 text-white font-medium border border-zinc-700 shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectConversation(conv.id);
                      onClose();
                    }}
                    className="flex items-center gap-2.5 truncate flex-1 px-3 py-2 text-left text-xs focus:outline-none"
                  >
                    <MessageSquareIcon
                      className={`w-4 h-4 flex-shrink-0 ${
                        isActive
                          ? isTech
                            ? "text-indigo-400"
                            : "text-emerald-400"
                          : "text-zinc-500"
                      }`}
                    />
                    <span className="truncate">{conv.title || "Untitled Conversation"}</span>
                  </button>

                  {/* Actions (Rename & Delete) - Visible on touch/mobile, hover/focus-revealed on desktop */}
                  <div className="flex items-center gap-1 pr-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity flex-shrink-0">
                    <button
                      type="button"
                      onClick={(e) => startRename(conv, e)}
                      className="p-1 rounded text-zinc-400 hover:text-indigo-300 hover:bg-zinc-700 transition-colors"
                      title="Rename conversation"
                    >
                      <Edit2Icon className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => startDelete(conv.id, e)}
                      className="p-1 rounded text-zinc-400 hover:text-red-400 hover:bg-zinc-700 transition-colors"
                      title="Delete conversation"
                    >
                      <TrashIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Bottom User Profile & Navigation */}
        <div className="p-3 border-t border-zinc-800 bg-zinc-950/60 space-y-2">
          {user ? (
            <div className="flex items-center justify-between p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs">
              <div className="flex items-center gap-2 truncate">
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-indigo-500 to-cyan-500 text-white flex items-center justify-center font-bold flex-shrink-0">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="truncate">
                  <span className="block font-medium text-zinc-200 truncate">{user.name}</span>
                  <span className="block text-[10px] text-zinc-400 truncate">{user.email}</span>
                </div>
              </div>

              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-zinc-800 transition-colors"
                  title="Sign out"
                >
                  <LogOutIcon className="w-4 h-4" />
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              {onOpenAuthModal && (
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-all shadow-sm"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  <span>Sign In / Register</span>
                </button>
              )}
              {onLoginDemo && (
                <button
                  type="button"
                  onClick={onLoginDemo}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-medium bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors"
                >
                  <span>Demo Mode (Local Dev)</span>
                </button>
              )}
            </div>
          )}

          <Link
            href="/"
            className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </aside>
    </>
  );
}
