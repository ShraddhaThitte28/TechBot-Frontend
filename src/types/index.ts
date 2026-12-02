export type ChatbotId = "technical_assistant" | "english_learning_assistant";

export type ChatCategory = "general" | "casual" | "professional" | "creative";

export type ThemeMode = "system" | "light" | "dark";

export type MessageRating = "up" | "down" | null;

export interface ChatCategoryOption {
  id: ChatCategory;
  label: string;
  description: string;
}

export const CHAT_CATEGORIES: ChatCategoryOption[] = [
  { id: "general", label: "General", description: "Balanced default assistant style" },
  { id: "casual", label: "Casual", description: "Warm, friendly, everyday analogies" },
  { id: "professional", label: "Professional", description: "Formal, concise, interview-ready" },
  { id: "creative", label: "Creative", description: "Vivid analogies and engaging examples" },
];

export interface UserPreferences {
  theme: ThemeMode;
  custom_bot_names: {
    technical_assistant: string;
    english_learning_assistant: string;
  };
  default_category: ChatCategory;
}

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  theme: "system",
  custom_bot_names: {
    technical_assistant: "",
    english_learning_assistant: "",
  },
  default_category: "general",
};

export interface AssistantMetadata {
  id: ChatbotId;
  name: string;
  badge: string;
  tagline: string;
  description: string;
  topics: string[];
  gradient: string;
  accentColor: string;
  starterPrompts: string[];
}

export const ASSISTANTS: Record<ChatbotId, AssistantMetadata> = {
  technical_assistant: {
    id: "technical_assistant",
    name: "Technical Assistant",
    badge: "CS & Programming",
    tagline: "Coding, Algorithms, Databases & Interview Prep",
    description:
      "Specialized in programming (Python, Java, C/C++, JS, React, SQL), DBMS, Data Structures & Algorithms, computer science concepts, and technical interview preparation.",
    topics: ["Python & Java", "DSA & Algorithms", "React & Frontend", "SQL & DBMS", "System Design"],
    gradient: "from-blue-600 to-indigo-600",
    accentColor: "indigo",
    starterPrompts: [
      "Explain QuickSort time and space complexity with Python code",
      "How does the React useEffect dependency array work under the hood?",
      "Write a SQL query to find the second highest salary using DENSE_RANK()",
      "Explain the difference between process and thread in operating systems"
    ]
  },
  english_learning_assistant: {
    id: "english_learning_assistant",
    name: "English Learning Assistant",
    badge: "Language & Fluency",
    tagline: "Grammar, Vocabulary, Pronunciation & Communication",
    description:
      "Master English grammar, vocabulary enrichment, sentence correction, phonetic pronunciation explanations, spoken fluency, and written communication practice.",
    topics: ["Grammar Correction", "Vocabulary Building", "Pronunciation Guides", "Formal Emails", "Spoken Practice"],
    gradient: "from-emerald-600 to-teal-600",
    accentColor: "emerald",
    starterPrompts: [
      "Correct this sentence and explain the grammar rule: 'She do not likes soccer'",
      "Explain the subtle difference between 'affect' and 'effect' with examples",
      "Give me 5 professional phrases to replace 'Please find attached'",
      "How do I pronounce 'colonel' and 'worcestershire' phonetically?"
    ]
  }
};

export interface Message {
  id: string;
  conversation_id: string;
  user_id?: string;
  sender: "user" | "assistant";
  content: string;
  rating?: MessageRating;
  feedback?: string | null;
  created_at: string;
}

export interface Conversation {
  id: string;
  user_id?: string;
  chatbot_id: ChatbotId;
  category?: ChatCategory;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role?: "user" | "admin";
  preferences?: UserPreferences;
}

export interface AdminOverviewMetrics {
  total_users: number;
  active_users_24h: number;
  active_users_7d: number;
  total_conversations: number;
  total_messages: number;
  user_messages: number;
  assistant_messages: number;
  avg_messages_per_conversation: number | null;
}

export interface AdminChatbotUsageItem {
  chatbot_id: ChatbotId;
  label: string;
  conversations_count: number;
  messages_count: number;
}

export interface AdminCategoryBreakdownItem {
  category: ChatCategory;
  conversations_count: number;
}

export interface AdminRatingsSummary {
  thumbs_up: number;
  thumbs_down: number;
  total_rated: number;
  satisfaction_rate: number | null;
}

export interface AdminCachePerformance {
  hits: number;
  misses: number;
  size: number;
  max_size: number;
  ttl_seconds: number;
  hit_rate: number | null;
}

export interface AdminPerformanceMetrics {
  cache: AdminCachePerformance;
  avg_response_latency_ms: number | null;
  latency_tracking_available: boolean;
}

export interface AdminDailyActivityItem {
  date: string;
  messages_count: number;
  active_users: number;
}

export interface AdminRecentUserItem {
  id: string;
  name: string;
  role: "user" | "admin";
  conversations_count: number;
  messages_count: number;
  created_at: string;
}

export interface AdminAnalytics {
  overview: AdminOverviewMetrics;
  chatbot_usage: AdminChatbotUsageItem[];
  category_breakdown: AdminCategoryBreakdownItem[];
  ratings_summary: AdminRatingsSummary;
  performance: AdminPerformanceMetrics;
  daily_activity_7d: AdminDailyActivityItem[];
  recent_activity: AdminRecentUserItem[];
  generated_at: string;
}
