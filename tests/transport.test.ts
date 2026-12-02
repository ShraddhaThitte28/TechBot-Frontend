/**
 * Transport contract tests for `executeMessageSend` (`frontend/src/lib/transport.ts`),
 * the shared transport function used by `frontend/src/app/chat/page.tsx`.
 *
 * Dependencies (socket, room join, HTTP) are injected mocks.
 * Note: Test 2 exercises a simulated `acknowledgement_timeout` ack payload;
 * it does not exercise the real 15-second timer inside `socket.ts`.
 *
 * Run with: npm run test:transport
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { executeMessageSend } from "../src/lib/transport";
import type { SendMessageTransportParams } from "../src/lib/transport";
import type { Message } from "../src/types";

type AckHandler = Parameters<SendMessageTransportParams["sendSocketMsg"]>[3];
type AckPayload = Parameters<NonNullable<AckHandler>>[0];
type HttpResult = Awaited<ReturnType<SendMessageTransportParams["sendHttpMsg"]>>;

interface Harness {
  params: SendMessageTransportParams;
  socketEmissions: number;
  httpCalls: number;
  roomJoinCalls: number;
  receivedAcks: AckPayload[];
  httpSuccesses: HttpResult[];
  failures: string[];
}

interface HarnessOptions {
  socketConnected: boolean;
  roomJoinResult: boolean;
  ackAfterEmit?: AckPayload;
}

function createHarness(options: HarnessOptions): Harness {
  const httpResult: HttpResult = {
    user_message: { id: "u-1" } as Message,
    assistant_message: { id: "a-1" } as Message,
  };

  const counters = {
    socketEmissions: 0,
    httpCalls: 0,
    roomJoinCalls: 0,
  };
  const receivedAcks: AckPayload[] = [];
  const httpSuccesses: HttpResult[] = [];
  const failures: string[] = [];

  const params: SendMessageTransportParams = {
    conversationId: "conv-1",
    chatbotId: "technical_assistant",
    content: "hello",
    tempId: "temp-1",
    isSocketConnected: () => options.socketConnected,
    joinRoomAsync: async () => {
      counters.roomJoinCalls++;
      return options.roomJoinResult;
    },
    sendSocketMsg: (_convId, _botId, _msg, onAck) => {
      counters.socketEmissions++;
      const ack = options.ackAfterEmit;
      if (ack && onAck) {
        setTimeout(() => onAck(ack), 5);
      }
      return true;
    },
    sendHttpMsg: async () => {
      counters.httpCalls++;
      return httpResult;
    },
    onSocketAck: (ack) => {
      receivedAcks.push(ack);
    },
    onHttpSuccess: (data) => {
      httpSuccesses.push(data);
    },
    onFailure: (errorMessage) => {
      failures.push(errorMessage);
    },
  };

  return {
    params,
    get socketEmissions() {
      return counters.socketEmissions;
    },
    get httpCalls() {
      return counters.httpCalls;
    },
    get roomJoinCalls() {
      return counters.roomJoinCalls;
    },
    receivedAcks,
    httpSuccesses,
    failures,
  };
}

const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 30));

test("1. negative acknowledgement after socket emission makes zero HTTP calls", async () => {
  const h = createHarness({
    socketConnected: true,
    roomJoinResult: true,
    ackAfterEmit: {
      status: "error",
      error: "Empty message",
      message: "Message content cannot be empty.",
    },
  });

  const transport = await executeMessageSend(h.params);
  await settle();

  assert.equal(transport, "socket");
  assert.equal(h.roomJoinCalls, 1);
  assert.equal(h.socketEmissions, 1);
  assert.equal(h.httpCalls, 0);
  assert.equal(h.receivedAcks.length, 1);
  assert.equal(h.receivedAcks[0].status, "error");
  assert.equal(h.receivedAcks[0].message, "Message content cannot be empty.");
  assert.equal(h.httpSuccesses.length, 0);
  assert.equal(h.failures.length, 0);
});

test("2. simulated acknowledgement timeout after socket emission makes zero HTTP calls", async () => {
  // Simulates the timeout ack payload delivered by socket.ts (does not wait for the real 15s timer).
  const h = createHarness({
    socketConnected: true,
    roomJoinResult: true,
    ackAfterEmit: {
      status: "error",
      error: "acknowledgement_timeout",
      message: "Acknowledgement not received.",
    },
  });

  const transport = await executeMessageSend(h.params);
  await settle();

  assert.equal(transport, "socket");
  assert.equal(h.roomJoinCalls, 1);
  assert.equal(h.socketEmissions, 1);
  assert.equal(h.httpCalls, 0);
  assert.equal(h.receivedAcks.length, 1);
  assert.equal(h.receivedAcks[0].status, "error");
  assert.equal(h.receivedAcks[0].error, "acknowledgement_timeout");
  assert.equal(h.httpSuccesses.length, 0);
  assert.equal(h.failures.length, 0);
});

test("3. socket offline before emission makes exactly one HTTP call", async () => {
  const h = createHarness({ socketConnected: false, roomJoinResult: true });

  const transport = await executeMessageSend(h.params);
  await settle();

  assert.equal(transport, "http");
  assert.equal(h.roomJoinCalls, 0);
  assert.equal(h.socketEmissions, 0);
  assert.equal(h.httpCalls, 1);
  assert.equal(h.httpSuccesses.length, 1);
  assert.equal(h.httpSuccesses[0].user_message.id, "u-1");
  assert.equal(h.httpSuccesses[0].assistant_message.id, "a-1");
  assert.equal(h.receivedAcks.length, 0);
  assert.equal(h.failures.length, 0);
});

test("4. room join failure before emission makes exactly one HTTP call", async () => {
  const h = createHarness({ socketConnected: true, roomJoinResult: false });

  const transport = await executeMessageSend(h.params);
  await settle();

  assert.equal(transport, "http");
  assert.equal(h.roomJoinCalls, 1);
  assert.equal(h.socketEmissions, 0);
  assert.equal(h.httpCalls, 1);
  assert.equal(h.httpSuccesses.length, 1);
  assert.equal(h.httpSuccesses[0].user_message.id, "u-1");
  assert.equal(h.httpSuccesses[0].assistant_message.id, "a-1");
  assert.equal(h.receivedAcks.length, 0);
  assert.equal(h.failures.length, 0);
});
