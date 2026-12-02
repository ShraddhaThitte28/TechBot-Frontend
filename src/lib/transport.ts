import type { ChatbotId, Message } from "../types";
import type { SocketAckResponse } from "./socket";

export interface SendMessageTransportParams {
  conversationId: string;
  chatbotId: ChatbotId;
  content: string;
  tempId: string;
  isSocketConnected: () => boolean;
  joinRoomAsync: (convId: string) => Promise<boolean>;
  sendSocketMsg: (
    convId: string,
    botId: ChatbotId,
    msg: string,
    onAck?: (ack: SocketAckResponse) => void
  ) => boolean;
  sendHttpMsg: (
    convId: string,
    botId: ChatbotId,
    msg: string
  ) => Promise<{ user_message: Message; assistant_message: Message }>;
  onSocketAck: (ack: SocketAckResponse, tempId: string, text: string) => void;
  onHttpSuccess: (
    data: { user_message: Message; assistant_message: Message },
    tempId: string
  ) => void;
  onFailure: (errorMessage: string, text: string, tempId: string) => void;
}

export type TransportUsed = "socket" | "http";

/**
 * Coordinates transport selection for sending messages:
 * - Checks socket connectivity and awaits room confirmation.
 * - If socket is eligible, emits via Socket.IO.
 * - CRITICAL: Once emitted over Socket.IO, NEVER submits to HTTP fallback under any circumstances.
 * - HTTP fallback is allowed ONLY before Socket.IO emission (e.g. socket offline or room join failed).
 */
export async function executeMessageSend(
  params: SendMessageTransportParams
): Promise<TransportUsed> {
  const {
    conversationId,
    chatbotId,
    content,
    tempId,
    isSocketConnected,
    joinRoomAsync,
    sendSocketMsg,
    sendHttpMsg,
    onSocketAck,
    onHttpSuccess,
    onFailure,
  } = params;

  // 1. Determine whether Socket.IO can be used
  let canUseSocket = isSocketConnected();
  if (canUseSocket) {
    const roomJoined = await joinRoomAsync(conversationId);
    if (!roomJoined) {
      canUseSocket = false;
    }
  }

  // 2. Attempt Socket.IO emission
  if (canUseSocket) {
    const socketEmitted = sendSocketMsg(
      conversationId,
      chatbotId,
      content,
      (ack: SocketAckResponse) => {
        onSocketAck(ack, tempId, content);
      }
    );

    if (socketEmitted) {
      // Message emitted over Socket.IO: strictly return without invoking HTTP
      return "socket";
    }
  }

  // 3. Fallback to HTTP ONLY when Socket.IO was not accepted / not emitted
  try {
    const res = await sendHttpMsg(conversationId, chatbotId, content);
    onHttpSuccess(res, tempId);
    return "http";
  } catch (err) {
    const errorMsg =
      err instanceof Error
        ? err.message
        : "Failed to send message via HTTP fallback.";
    onFailure(errorMsg, content, tempId);
    return "http";
  }
}
