"use client";

import React, { useState, useEffect, useRef, useCallback, Suspense } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import Sidebar from "../../components/Sidebar";
import WelcomeScreen from "../../components/WelcomeScreen";
import MessageBubble from "../../components/MessageBubble";
import ChatInput from "../../components/ChatInput";

const AuthModal = dynamic(() => import("../../components/AuthModal"), { ssr: false });
const SettingsModal = dynamic(() => import("../../components/SettingsModal"), { ssr: false });
import {
  MenuIcon,
  TerminalIcon,
  BookOpenIcon,
  PlusIcon,
  XIcon,
} from "../../components/Icons";
import {
  ChatbotId,
  ChatCategory,
  CHAT_CATEGORIES,
  Conversation,
  Message,
  MessageRating,
  User,
  UserPreferences,
  DEFAULT_USER_PREFERENCES,
  ASSISTANTS,
} from "../../types";
import { api, getAuthToken, clearAuthToken, ApiError } from "../../lib/api";
import { applyTheme, getStoredTheme } from "../../lib/theme";
import {
  connectSocket,
  disconnectSocket,
  joinConversationRoomAsync,
  leaveConversationRoom,
  isSocketConnected,
  sendSocketMessage,
  SocketNewMessagePayload,
  SocketErrorPayload,
  SocketAckResponse,
} from "../../lib/socket";
import { executeMessageSend } from "../../lib/transport";

function ChatContent() {
  const searchParams = useSearchParams();
  const initialBot = (searchParams.get("assistant") as ChatbotId) || "technical_assistant";
  const validInitialBot = ASSISTANTS[initialBot] ? initialBot : "technical_assistant";

  const [currentAssistant, setCurrentAssistant] = useState<ChatbotId>(validInitialBot);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [failedMessageText, setFailedMessageText] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_USER_PREFERENCES);
  const [selectedCategory, setSelectedCategory] = useState<ChatCategory>("general");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const assistant = ASSISTANTS[currentAssistant];
  const customAssistantName = preferences.custom_bot_names[currentAssistant]?.trim() || "";
  const displayAssistantName = customAssistantName || assistant.name;
  const isTech = currentAssistant === "technical_assistant";

  // Active refs to eliminate stale closures in socket event handlers
  const activeConversationIdRef = useRef<string | null>(activeConversationId);
  const currentAssistantRef = useRef<ChatbotId>(currentAssistant);
  const pendingTempMessageIdRef = useRef<string | null>(null);
  const lastSentMessageTextRef = useRef<string | null>(null);
  const broadcastSafetyTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Synchronize refs with current state
  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
    currentAssistantRef.current = currentAssistant;
  }, [activeConversationId, currentAssistant]);

  // Apply selected theme mode to document root
  useEffect(() => {
    applyTheme(preferences.theme);
  }, [preferences.theme]);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Load conversations for a specific assistant
  const loadConversations = useCallback(async (botId: ChatbotId) => {
    try {
      if (getAuthToken()) {
        const list = await api.getConversations(botId);
        setConversations(list);
      } else {
        setConversations([]);
      }
    } catch (err) {
      console.warn("Failed to fetch conversations:", err);
    }
  }, []);

  // Exactly one handleMessageFailure: removes only the matching temporary message and preserves text for retry
  const handleMessageFailure = useCallback(
    (errorMessage: string, failedText?: string, failedTempId?: string) => {
      if (broadcastSafetyTimerRef.current) {
        clearTimeout(broadcastSafetyTimerRef.current);
        broadcastSafetyTimerRef.current = null;
      }
      const targetTempId = failedTempId || pendingTempMessageIdRef.current;
      if (targetTempId) {
        setMessages((prev) => prev.filter((m) => m.id !== targetTempId));
        if (pendingTempMessageIdRef.current === targetTempId) {
          pendingTempMessageIdRef.current = null;
        }
      }
      const textToRestore = failedText || lastSentMessageTextRef.current || "";
      if (textToRestore) {
        setFailedMessageText(textToRestore);
        setInput((curr) => curr || textToRestore);
      }
      setErrorBanner(errorMessage);
      setIsLoading(false);
    },
    []
  );

  // Exactly one handleSocketError: prevents duplicate error handling when ack callback already handled the turn
  const handleSocketError = useCallback(
    (payload: SocketErrorPayload) => {
      const errorDetail =
        payload.message || payload.error || "An error occurred during real-time communication.";
      if (pendingTempMessageIdRef.current) {
        handleMessageFailure(
          errorDetail,
          lastSentMessageTextRef.current || "",
          pendingTempMessageIdRef.current
        );
      } else {
        setErrorBanner(errorDetail);
      }
    },
    [handleMessageFailure]
  );

  // Load User Info and Conversation list on mount or assistant change
  useEffect(() => {
    async function initUserAndChats() {
      const storedTheme = getStoredTheme();
      if (storedTheme !== "system") {
        setPreferences((prev) => (prev.theme === storedTheme ? prev : { ...prev, theme: storedTheme }));
      }
      if (!getAuthToken()) {
        setUser(null);
        setConversations([]);
        return;
      }
      try {
        const meRes = await api.getMe();
        setUser(meRes.user);
        if (meRes.user.preferences) {
          setPreferences(meRes.user.preferences);
          if (!activeConversationIdRef.current) {
            setSelectedCategory(meRes.user.preferences.default_category || "general");
          }
        }
        connectSocket();
        await loadConversations(currentAssistant);
      } catch (err) {
        if (err instanceof ApiError && err.statusCode === 401) {
          clearAuthToken();
          setUser(null);
          setConversations([]);
          setActiveConversationId(null);
          setMessages([]);
          disconnectSocket();
          setErrorBanner("Your session has expired. Please sign in again.");
        } else {
          console.warn("Auth check failed or backend unreachable:", err);
        }
      }
    }

    initUserAndChats();
  }, [currentAssistant, loadConversations]);

  // Exactly one active-room management effect: uses only joinConversationRoomAsync
  useEffect(() => {
    if (activeConversationId) {
      joinConversationRoomAsync(activeConversationId);
    }

    return () => {
      if (activeConversationId) {
        leaveConversationRoom(activeConversationId);
      }
    };
  }, [activeConversationId]);

  // Exactly one effect for socket event listeners: new_message and error
  useEffect(() => {
    if (!user) {
      disconnectSocket();
      return;
    }

    const socket = connectSocket();

    const handleNewMessage = (payload: SocketNewMessagePayload) => {
      if (!payload || payload.conversation_id !== activeConversationIdRef.current) return;

      // Cancel the broadcast safety timer immediately upon arrival of live broadcast
      if (broadcastSafetyTimerRef.current) {
        clearTimeout(broadcastSafetyTimerRef.current);
        broadcastSafetyTimerRef.current = null;
      }

      const targetTempId = pendingTempMessageIdRef.current;
      setMessages((prev) => {
        const withoutTemp = targetTempId
          ? prev.filter((m) => m.id !== targetTempId)
          : prev;

        const hasUser = withoutTemp.some((m) => m.id === payload.user_message.id);
        const hasAssistant = withoutTemp.some((m) => m.id === payload.assistant_message.id);

        const next = [...withoutTemp];
        if (!hasUser) next.push(payload.user_message);
        if (!hasAssistant) next.push(payload.assistant_message);
        return next;
      });

      pendingTempMessageIdRef.current = null;
      lastSentMessageTextRef.current = null;
      setFailedMessageText(null);
      setErrorBanner(null);
      setIsLoading(false);
      loadConversations(currentAssistantRef.current);
    };

    socket.on("new_message", handleNewMessage);
    socket.on("error", handleSocketError);

    return () => {
      if (broadcastSafetyTimerRef.current) {
        clearTimeout(broadcastSafetyTimerRef.current);
        broadcastSafetyTimerRef.current = null;
      }
      socket.off("new_message", handleNewMessage);
      socket.off("error", handleSocketError);
    };
  }, [user, loadConversations, handleSocketError]);

  // Component unmount safety timer cleanup
  useEffect(() => {
    return () => {
      if (broadcastSafetyTimerRef.current) {
        clearTimeout(broadcastSafetyTimerRef.current);
        broadcastSafetyTimerRef.current = null;
      }
    };
  }, []);

  // Switch active conversation and load history
  const handleSelectConversation = async (convId: string) => {
    if (convId === activeConversationId) return;
    setActiveConversationId(convId);
    setErrorBanner(null);
    setFailedMessageText(null);
    setIsLoading(true);
    try {
      const data = await api.getConversation(convId);
      setMessages(data.messages || []);
      setSelectedCategory(data.conversation?.category || "general");
    } catch (err) {
      const detail =
        err instanceof ApiError ? err.message : "Failed to load conversation history.";
      setErrorBanner(detail);
    } finally {
      setIsLoading(false);
    }
  };

  // Start a new chat session
  const handleNewChat = () => {
    setActiveConversationId(null);
    setMessages([]);
    setSelectedCategory(preferences.default_category || "general");
    setErrorBanner(null);
    setFailedMessageText(null);
    setInput("");
  };

  // Switch active assistant
  const handleSelectAssistant = (botId: ChatbotId) => {
    if (botId !== currentAssistant) {
      setCurrentAssistant(botId);
      setActiveConversationId(null);
      setMessages([]);
      setErrorBanner(null);
      setFailedMessageText(null);
      setInput("");
    }
  };

  // Rename conversation handler
  const handleRenameConversation = async (convId: string, newTitle: string) => {
    try {
      const updated = await api.renameConversation(convId, newTitle);
      setConversations((prev) =>
        prev.map((c) => (c.id === convId ? { ...c, title: updated.title } : c))
      );
      setErrorBanner(null);
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : "Failed to rename conversation.";
      setErrorBanner(errorMsg);
      throw err;
    }
  };

  // Delete conversation handler
  const handleDeleteConversation = async (convId: string) => {
    try {
      await api.deleteConversation(convId);
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      if (activeConversationId === convId) {
        setActiveConversationId(null);
        setMessages([]);
      }
      setErrorBanner(null);
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : "Failed to delete conversation.";
      setErrorBanner(errorMsg);
      throw err;
    }
  };

  // Sign out / Logout handler
  const handleLogout = () => {
    disconnectSocket();
    api.logout();
    setUser(null);
    setConversations([]);
    setMessages([]);
    setActiveConversationId(null);
    setErrorBanner(null);
    setFailedMessageText(null);
  };

  // Auth modal success handler
  const handleAuthSuccess = async (authedUser: User) => {
    setUser(authedUser);
    if (authedUser.preferences) {
      setPreferences(authedUser.preferences);
      if (!activeConversationIdRef.current) {
        setSelectedCategory(authedUser.preferences.default_category || "general");
      }
    }
    setIsAuthModalOpen(false);
    setErrorBanner(null);
    connectSocket();
    await loadConversations(currentAssistant);
  };

  // Login as Demo User for local testing
  const handleLoginDemo = async () => {
    try {
      const res = await api.loginAsDemo();
      setUser(res.user);
      if (res.user.preferences) {
        setPreferences(res.user.preferences);
        if (!activeConversationIdRef.current) {
          setSelectedCategory(res.user.preferences.default_category || "general");
        }
      }
      connectSocket();
      await loadConversations(currentAssistant);
      setErrorBanner(null);
      setFailedMessageText(null);
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : "Failed to connect to backend.";
      setErrorBanner(errorMsg);
    }
  };

  // Save personalization preferences (syncs to MongoDB when authenticated)
  const handleSavePreferences = async (nextPrefs: UserPreferences) => {
    setPreferences(nextPrefs);
    applyTheme(nextPrefs.theme);
    if (!activeConversationId) {
      setSelectedCategory(nextPrefs.default_category);
    }
    if (getAuthToken()) {
      const saved = await api.updatePreferences(nextPrefs);
      setPreferences(saved);
      applyTheme(saved.theme);
    }
  };

  // Quick header theme toggle (light <-> dark)
  const handleToggleTheme = () => {
    const nextTheme = preferences.theme === "dark" ? "light" : "dark";
    handleSavePreferences({ ...preferences, theme: nextTheme }).catch((err) => {
      console.warn("Failed to persist theme preference:", err);
    });
  };

  // Change chat category for new or active conversation
  const handleCategoryChange = async (nextCategory: ChatCategory) => {
    setSelectedCategory(nextCategory);
    if (activeConversationId && getAuthToken()) {
      try {
        const updated = await api.updateConversationCategory(activeConversationId, nextCategory);
        setConversations((prev) =>
          prev.map((c) => (c.id === activeConversationId ? { ...c, category: updated.category } : c))
        );
      } catch (err) {
        const errorMsg =
          err instanceof Error ? err.message : "Failed to update conversation category.";
        setErrorBanner(errorMsg);
      }
    }
  };

  // Rate an assistant response and optionally save feedback
  const handleRateMessage = async (
    messageId: string,
    rating: MessageRating,
    feedback?: string
  ) => {
    try {
      const updated = await api.rateMessage(messageId, rating, feedback);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? { ...m, rating: updated.rating ?? null, feedback: updated.feedback ?? null }
            : m
        )
      );
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : "Failed to save response rating.";
      setErrorBanner(errorMsg);
    }
  };

  // Central send handler: strictly one transport decision via executeMessageSend
  const handleSendMessage = async (textToSend?: string) => {
    const messageContent = (textToSend !== undefined ? textToSend : input).trim();
    if (!messageContent || isLoading) return;

    if (!getAuthToken()) {
      setErrorBanner("Authentication required. Please sign in or register to send messages.");
      setInput(messageContent);
      setIsAuthModalOpen(true);
      return;
    }

    setInput("");
    setErrorBanner(null);
    setFailedMessageText(null);

    let targetConvId = activeConversationId;
    const tempUserMsgId = `temp-${Date.now()}`;
    const optimisticMessage: Message = {
      id: tempUserMsgId,
      conversation_id: targetConvId || "new",
      sender: "user",
      content: messageContent,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticMessage]);
    setIsLoading(true);
    pendingTempMessageIdRef.current = tempUserMsgId;
    lastSentMessageTextRef.current = messageContent;

    try {
      // Create conversation if this is a new chat
      if (!targetConvId) {
        const title =
          messageContent.length > 30
            ? `${messageContent.slice(0, 30)}...`
            : messageContent;
        const newConv = await api.createConversation(currentAssistant, title, selectedCategory);
        targetConvId = newConv.id;
        activeConversationIdRef.current = targetConvId;
        setActiveConversationId(targetConvId);
        setConversations((prev) => [newConv, ...prev]);
      }

      const activeConvId = targetConvId;

      await executeMessageSend({
        conversationId: activeConvId,
        chatbotId: currentAssistant,
        content: messageContent,
        tempId: tempUserMsgId,
        isSocketConnected,
        joinRoomAsync: joinConversationRoomAsync,
        sendSocketMsg: sendSocketMessage,
        sendHttpMsg: (cId, bId, msg) => api.sendMessage(cId, bId, msg),
        onSocketAck: (ack: SocketAckResponse, tempId: string, text: string) => {
          if (ack && ack.status === "ok") {
            // Cancel previous safety timer before setting a new one
            if (broadcastSafetyTimerRef.current) {
              clearTimeout(broadcastSafetyTimerRef.current);
            }
            // Set single broadcast safety timer for this turn
            broadcastSafetyTimerRef.current = setTimeout(async () => {
              broadcastSafetyTimerRef.current = null;
              if (pendingTempMessageIdRef.current === tempId) {
                try {
                  const data = await api.getConversation(activeConvId);
                  if (data.messages && data.messages.length > 0) {
                    setMessages((prev) => {
                      const filtered = prev.filter((m) => m.id !== tempId);
                      const existingIds = new Set(filtered.map((m) => m.id));
                      const newOnes = data.messages.filter(
                        (m) => !existingIds.has(m.id)
                      );
                      return [...filtered, ...newOnes];
                    });
                  }
                } catch (pollErr) {
                  console.warn("Safety poll failed:", pollErr);
                } finally {
                  if (pendingTempMessageIdRef.current === tempId) {
                    pendingTempMessageIdRef.current = null;
                  }
                  setIsLoading(false);
                }
              }
            }, 3000);
          } else {
            // Negative or timed-out ack: report error and keep failed text for retry (NEVER HTTP fallback)
            if (broadcastSafetyTimerRef.current) {
              clearTimeout(broadcastSafetyTimerRef.current);
              broadcastSafetyTimerRef.current = null;
            }
            const errDetail =
              ack?.message || ack?.error || "Message delivery failed via socket.";
            if (pendingTempMessageIdRef.current === tempId) {
              handleMessageFailure(errDetail, text, tempId);
            }
          }
        },
        onHttpSuccess: (data, tempId) => {
          setMessages((prev) => [
            ...prev.filter((m) => m.id !== tempId),
            data.user_message,
            data.assistant_message,
          ]);
          pendingTempMessageIdRef.current = null;
          lastSentMessageTextRef.current = null;
          setFailedMessageText(null);
          loadConversations(currentAssistant);
          setIsLoading(false);
        },
        onFailure: (errorMsg, text, tempId) => {
          handleMessageFailure(errorMsg, text, tempId);
        },
      });
    } catch (err) {
      console.error("Message send encountered an error:", err);
      const errorMsg =
        err instanceof Error
          ? err.message
          : "Failed to send message. Please check backend connection.";
      handleMessageFailure(errorMsg, messageContent, tempUserMsgId);
    }
  };

  const handleCloseErrorBanner = () => {
    setErrorBanner(null);
    setFailedMessageText(null);
  };

  return (
    <div className="flex h-[100dvh] w-full bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 overflow-hidden font-sans">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onNewChat={handleNewChat}
        onRenameConversation={handleRenameConversation}
        onDeleteConversation={handleDeleteConversation}
        currentAssistant={currentAssistant}
        onSelectAssistant={handleSelectAssistant}
        user={user}
        onLoginDemo={handleLoginDemo}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col h-full min-w-0 relative">
        <header className="h-14 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2 px-3 sm:px-4 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-sm z-10">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden shrink-0 p-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
              aria-label="Open sidebar"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="hidden sm:inline-flex shrink-0 p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                {isTech ? (
                  <TerminalIcon className="w-4 h-4 text-emerald-500" />
                ) : (
                  <BookOpenIcon className="w-4 h-4 text-sky-500" />
                )}
              </span>
              <div className="min-w-0">
                <h1 className="font-semibold text-sm leading-tight truncate text-zinc-900 dark:text-zinc-100">
                  {displayAssistantName}
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 hidden lg:block truncate">
                  {assistant.description}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <select
              aria-label="Chat category"
              value={selectedCategory}
              onChange={(e) => handleCategoryChange(e.target.value as ChatCategory)}
              className="text-xs font-medium px-2 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              title="Conversation tone / category"
            >
              {CHAT_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleToggleTheme}
              className="text-xs font-medium px-2 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition"
              title={`Switch to ${preferences.theme === "dark" ? "light" : "dark"} mode`}
              aria-label="Toggle theme mode"
            >
              {preferences.theme === "dark" ? "☀️" : "🌙"}
            </button>

            {user?.role === "admin" && (
              <Link
                href="/admin"
                className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 transition"
                title="Open Admin Analytics Dashboard"
              >
                Admin
              </Link>
            )}

            <button
              type="button"
              onClick={() => setIsSettingsModalOpen(true)}
              className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition"
              title="Personalization settings"
            >
              Settings
            </button>

            <button
              onClick={handleNewChat}
              className="flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition"
            >
              <PlusIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Chat</span>
            </button>

            {!user && (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleLoginDemo}
                  className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 transition"
                >
                  Demo User
                </button>
                <button
                  onClick={() => setIsAuthModalOpen(true)}
                  className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 transition"
                >
                  Sign In
                </button>
              </div>
            )}
          </div>
        </header>

        {errorBanner && (
          <div className="absolute top-16 left-4 right-4 z-20 mx-auto max-w-2xl bg-rose-50 dark:bg-rose-950/80 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 px-4 py-3 rounded-xl shadow-lg flex items-start justify-between gap-3 text-sm animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex-1">
              <p className="font-medium">{errorBanner}</p>
              {failedMessageText && (
                <div className="mt-2 flex items-center gap-2">
                  <button
                    onClick={() => handleSendMessage(failedMessageText)}
                    className="text-xs font-semibold px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white transition shadow-sm"
                  >
                    Retry Sending
                  </button>
                  <span className="text-xs text-rose-600 dark:text-rose-400">
                    Message preserved below for editing.
                  </span>
                </div>
              )}
            </div>
            <button
              onClick={handleCloseErrorBanner}
              className="p-1 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900 text-rose-600 dark:text-rose-400 transition"
              aria-label="Dismiss error"
            >
              <XIcon className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 py-6 md:px-8 space-y-6">
          {messages.length === 0 ? (
            <WelcomeScreen
              assistant={assistant}
              onSelectPrompt={(prompt) => {
                setInput(prompt);
                handleSendMessage(prompt);
              }}
            />
          ) : (
            <div className="max-w-3xl mx-auto space-y-6">
              {messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  chatbotId={currentAssistant}
                  customAssistantName={customAssistantName}
                  onRateMessage={handleRateMessage}
                />
              ))}

              {isLoading && (
                <div className="flex items-start gap-3 text-zinc-500 dark:text-zinc-400 text-sm animate-pulse">
                  <div className="w-7 h-7 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center font-semibold text-xs text-zinc-600 dark:text-zinc-300">
                    AI
                  </div>
                  <div className="bg-zinc-100 dark:bg-zinc-800/60 rounded-2xl px-4 py-2.5 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-zinc-400 dark:bg-zinc-500 animate-bounce" />
                    <span className="w-2 h-2 rounded-full bg-zinc-400 dark:bg-zinc-500 animate-bounce [animation-delay:0.2s]" />
                    <span className="w-2 h-2 rounded-full bg-zinc-400 dark:bg-zinc-500 animate-bounce [animation-delay:0.4s]" />
                    <span className="text-xs ml-1">Generating response...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <div className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
          <ChatInput
            input={input}
            setInput={setInput}
            onSend={() => handleSendMessage()}
            isLoading={isLoading}
            chatbotId={currentAssistant}
          />
          <p className="text-[11px] text-center text-zinc-400 dark:text-zinc-500 pb-2">
            TechBot provides real-time responses with persistent chat history.
          </p>
        </div>
      </div>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <SettingsModal
        key={isSettingsModalOpen ? "settings-open" : "settings-closed"}
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        preferences={preferences}
        isAuthenticated={Boolean(user)}
        onSave={handleSavePreferences}
      />
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-zinc-500">
          Loading TechBot Assistant...
        </div>
      }
    >
      <ChatContent />
    </Suspense>
  );
}
