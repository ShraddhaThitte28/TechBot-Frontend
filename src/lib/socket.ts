import { io, Socket } from "socket.io-client";
import { ChatbotId, Message } from "../types";
import { getAuthToken } from "./api";

const SOCKET_URL =
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").trim().replace(/\/+$/, "") ||
  "http://localhost:5000";

let socket: Socket | null = null;
let currentActiveRoom: string | null = null;

export interface SocketNewMessagePayload {
  conversation_id: string;
  user_message: Message;
  assistant_message: Message;
}

export interface SocketErrorPayload {
  error: string;
  message: string;
}

export interface SocketAckResponse {
  status: "ok" | "error";
  conversation_id?: string;
  room?: string;
  error?: string;
  message?: string;
  user_message_id?: string;
  assistant_message_id?: string;
}

export interface PendingJoinRecord {
  promise: Promise<boolean>;
  resolve: (value: boolean) => void;
  timer: NodeJS.Timeout;
}

const pendingJoinsMap = new Map<string, PendingJoinRecord>();
const confirmedJoinedRooms = new Set<string>();

/**
 * Safely settle all pending room-join promises (e.g. on disconnect or reconnect).
 * Ensures every pending promise settles exactly once and timeout timers are cleared.
 */
function settleAllPendingJoins(result: boolean): void {
  pendingJoinsMap.forEach((record) => {
    clearTimeout(record.timer);
    record.resolve(result);
  });
  pendingJoinsMap.clear();
}

export function isRoomConfirmedJoined(conversationId: string): boolean {
  return confirmedJoinedRooms.has(conversationId);
}

export function isRoomJoinPending(conversationId: string): boolean {
  return pendingJoinsMap.has(conversationId);
}

export function isSocketConnected(): boolean {
  return Boolean(socket && socket.connected);
}

export function getSocket(): Socket | null {
  if (typeof window === "undefined") return null;
  return socket;
}

export function connectSocket(): Socket {
  if (socket) {
    if (!socket.connected) {
      socket.connect();
    }
    return socket;
  }

  socket = io(SOCKET_URL, {
    auth: (cb) => {
      const currentToken = getAuthToken();
      cb({ token: currentToken ? `Bearer ${currentToken}` : "" });
    },
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    transports: ["websocket", "polling"],
  });

  socket.on("connect", () => {
    confirmedJoinedRooms.clear();
    settleAllPendingJoins(false);

    if (currentActiveRoom && socket?.connected) {
      const targetRoom = currentActiveRoom;
      joinConversationRoomAsync(targetRoom).catch((err) => {
        console.warn("Reconnection room rejoin failed:", err);
      });
    }
  });

  socket.on("connect_error", (err) => {
    console.warn("Socket connection error:", err.message);
  });

  socket.on("disconnect", () => {
    confirmedJoinedRooms.clear();
    settleAllPendingJoins(false);
  });

  return socket;
}

export function disconnectSocket(): void {
  currentActiveRoom = null;
  confirmedJoinedRooms.clear();
  settleAllPendingJoins(false);
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}

export function joinConversationRoomAsync(
  conversationId: string,
  timeoutMs = 4000
): Promise<boolean> {
  currentActiveRoom = conversationId;

  if (confirmedJoinedRooms.has(conversationId)) {
    return Promise.resolve(true);
  }

  const existing = pendingJoinsMap.get(conversationId);
  if (existing) {
    return existing.promise;
  }

  if (!socket || !socket.connected) {
    return Promise.resolve(false);
  }

  let resolveFn!: (value: boolean) => void;
  let settled = false;

  const joinPromise = new Promise<boolean>((resolve) => {
    resolveFn = resolve;
  });

  const timer = setTimeout(() => {
    if (!settled) {
      settled = true;
      const currentEntry = pendingJoinsMap.get(conversationId);
      if (currentEntry && currentEntry.promise === joinPromise) {
        pendingJoinsMap.delete(conversationId);
      }
      resolveFn(false);
    }
  }, timeoutMs);

  const record: PendingJoinRecord = {
    promise: joinPromise,
    resolve: (val: boolean) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolveFn(val);
      }
    },
    timer,
  };

  pendingJoinsMap.set(conversationId, record);

  socket.emit(
    "join_conversation",
    { conversation_id: conversationId },
    (ack?: SocketAckResponse) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);

        const currentEntry = pendingJoinsMap.get(conversationId);
        if (currentEntry && currentEntry.promise === joinPromise) {
          pendingJoinsMap.delete(conversationId);
        }

        const isSuccess = Boolean(
          ack &&
          ack.status === "ok" &&
          currentActiveRoom === conversationId
        );
        if (isSuccess) {
          confirmedJoinedRooms.add(conversationId);
        }
        resolveFn(isSuccess);
      }
    }
  );

  return joinPromise;
}

export function joinConversationRoom(conversationId: string): Promise<boolean> {
  return joinConversationRoomAsync(conversationId);
}

export function leaveConversationRoom(conversationId: string): void {
  if (currentActiveRoom === conversationId) {
    currentActiveRoom = null;
  }
  confirmedJoinedRooms.delete(conversationId);

  const pending = pendingJoinsMap.get(conversationId);
  if (pending) {
    clearTimeout(pending.timer);
    pending.resolve(false);
    pendingJoinsMap.delete(conversationId);
  }

  if (socket && socket.connected) {
    socket.emit("leave_conversation", { conversation_id: conversationId });
  }
}

export function sendSocketMessage(
  conversationId: string,
  chatbotId: ChatbotId,
  message: string,
  onAck?: (ack: SocketAckResponse) => void,
  timeoutMs = 15000
): boolean {
  if (socket && socket.connected) {
    let ackHandled = false;
    let timer: NodeJS.Timeout | null = null;

    if (onAck) {
      timer = setTimeout(() => {
        if (!ackHandled) {
          ackHandled = true;
          onAck({
            status: "error",
            error: "acknowledgement_timeout",
            message:
              "Message may have been sent, but confirmation was not received. Please refresh the conversation before retrying.",
          });
        }
      }, timeoutMs);
    }

    socket.emit(
      "send_message",
      {
        conversation_id: conversationId,
        chatbot_id: chatbotId,
        message,
      },
      (ack: SocketAckResponse) => {
        if (!ackHandled) {
          ackHandled = true;
          if (timer) clearTimeout(timer);
          if (onAck) {
            onAck(ack);
          }
        }
      }
    );
    return true;
  }
  return false;
}
