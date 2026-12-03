import {
  AdminAnalytics,
  Conversation,
  Message,
  MessageRating,
  User,
  UserPreferences,
  ChatbotId,
  ChatCategory,
} from "../types";

const API_BASE_URL =
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").trim().replace(/\/+$/, "") ||
  "http://localhost:5000";

export class ApiError extends Error {
  statusCode: number;
  data: unknown;

  constructor(message: string, statusCode: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.data = data;
  }
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("techbot_token");
}

export function setAuthToken(token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("techbot_token", token);
}

export function clearAuthToken(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("techbot_token");
}

export const removeAuthToken = clearAuthToken;

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const url = `${API_BASE_URL}${endpoint}`;
  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      headers,
    });
  } catch (netErr) {
    throw new ApiError(
      `Cannot connect to TechBot backend server at ${API_BASE_URL}. Please ensure Flask is running.`,
      0,
      netErr
    );
  }

  // Clear the stored JWT only on HTTP 401 (expired/invalid token)
  if (res.status === 401) {
    clearAuthToken();
  }

  // Single response-parsing section: read text once, then try JSON (handles JSON, non-JSON, empty, malformed)
  const rawText = await res.text().catch(() => "");
  let data: unknown = null;
  if (rawText.trim()) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = rawText;
    }
  }

  if (!res.ok) {
    let errorMsg = `Request failed with status ${res.status}`;
    if (res.status === 429) {
      errorMsg = "Too many requests. Please wait a moment and try again.";
    } else if (res.status >= 500) {
      errorMsg = "The server ran into a problem. Please try again in a moment.";
    }
    if (data && typeof data === "object") {
      const obj = data as Record<string, unknown>;
      if (typeof obj.message === "string" && obj.message.trim()) {
        errorMsg = obj.message.trim();
      } else if (typeof obj.error === "string" && obj.error.trim()) {
        errorMsg = obj.error.trim();
      }
    } else if (typeof data === "string" && data.trim()) {
      // Strip HTML tags from gateway error pages (e.g. 502/504)
      const clean = data.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
      if (clean) {
        errorMsg = clean.length > 200 ? `${clean.slice(0, 200)}...` : clean;
      }
    }
    throw new ApiError(errorMsg, res.status, data);
  }

  if (data === null || typeof data === "string") {
    throw new ApiError("Received an empty or malformed response from the server.", res.status, data);
  }

  return data as T;
}

export const api = {
  // Auth endpoints
  async register(name: string, email: string, password: string): Promise<{ token: string; user: User }> {
    const data = await request<{ message: string; token: string; user: User }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    setAuthToken(data.token);
    return data;
  },

  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const data = await request<{ message: string; token: string; user: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.token);
    return data;
  },

  async getMe(): Promise<{ user: User }> {
    return request<{ user: User }>("/api/auth/me");
  },

  async loginAsDemo(): Promise<{ token: string; user: User }> {
    try {
      return await this.login("jane@testexample.com", "Password123!");
    } catch (err) {
      // Register only when the backend rejects the credentials with 401 "Invalid credentials"
      // (the backend's response for an unknown account). Never register after network errors (status 0) or 5xx.
      const dataObj = err instanceof ApiError && err.data && typeof err.data === "object"
        ? (err.data as Record<string, unknown>)
        : null;
      const accountMissing =
        err instanceof ApiError &&
        err.statusCode === 401 &&
        dataObj !== null &&
        dataObj.error === "Invalid credentials";
      if (!accountMissing) {
        throw err;
      }
      return this.register("Demo User", "jane@testexample.com", "Password123!");
    }
  },

  async logout(): Promise<void> {
    clearAuthToken();
  },

  // Conversation endpoints
  async getConversations(chatbotId?: ChatbotId, category?: ChatCategory): Promise<Conversation[]> {
    const params = new URLSearchParams();
    if (chatbotId) params.set("chatbot_id", chatbotId);
    if (category) params.set("category", category);
    const query = params.toString() ? `?${params.toString()}` : "";
    const data = await request<{ conversations: Conversation[] }>(`/api/conversations${query}`);
    return data.conversations || [];
  },

  async createConversation(
    chatbotId: ChatbotId,
    title: string = "New Chat",
    category: ChatCategory = "general"
  ): Promise<Conversation> {
    const data = await request<{ message: string; conversation: Conversation }>("/api/conversations", {
      method: "POST",
      body: JSON.stringify({ chatbot_id: chatbotId, title, category }),
    });
    return data.conversation;
  },

  async getConversation(id: string): Promise<{ conversation: Conversation; messages: Message[] }> {
    return request<{ conversation: Conversation; messages: Message[] }>(`/api/conversations/${id}`);
  },

  async renameConversation(id: string, title: string): Promise<Conversation> {
    const data = await request<{ message: string; conversation: Conversation }>(`/api/conversations/${id}/rename`, {
      method: "PATCH",
      body: JSON.stringify({ title }),
    });
    return data.conversation;
  },

  async updateConversationCategory(id: string, category: ChatCategory): Promise<Conversation> {
    const data = await request<{ message: string; conversation: Conversation }>(`/api/conversations/${id}/category`, {
      method: "PATCH",
      body: JSON.stringify({ category }),
    });
    return data.conversation;
  },

  async deleteConversation(id: string): Promise<{ message: string; id: string }> {
    return request<{ message: string; id: string }>(`/api/conversations/${id}`, {
      method: "DELETE",
    });
  },

  // Preferences endpoints
  async getPreferences(): Promise<UserPreferences> {
    const data = await request<{ preferences: UserPreferences }>("/api/preferences");
    return data.preferences;
  },

  async updatePreferences(updates: Partial<UserPreferences>): Promise<UserPreferences> {
    const data = await request<{ message: string; preferences: UserPreferences }>("/api/preferences", {
      method: "PATCH",
      body: JSON.stringify(updates),
    });
    return data.preferences;
  },

  // Message rating endpoint
  async rateMessage(
    messageId: string,
    rating: MessageRating,
    feedback?: string
  ): Promise<Message> {
    const body: Record<string, unknown> = { rating };
    if (feedback !== undefined) {
      body.feedback = feedback;
    }
    const data = await request<{ message: string; rated_message: Message }>(
      `/api/chat/messages/${messageId}/rating`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      }
    );
    return data.rated_message;
  },

  // Admin analytics endpoint (requires admin role on server)
  async getAdminAnalytics(): Promise<AdminAnalytics> {
    return request<AdminAnalytics>("/api/admin/analytics");
  },

  // Chat message endpoint
  async sendMessage(
    conversationId: string,
    chatbotId: ChatbotId,
    message: string
  ): Promise<{ user_message: Message; assistant_message: Message }> {
    return request<{
      user_message: Message;
      assistant_message: Message;
    }>("/api/chat/message", {
      method: "POST",
      body: JSON.stringify({
        conversation_id: conversationId,
        chatbot_id: chatbotId,
        message,
      }),
    });
  },
};
