import { type ReactNode, useCallback, useEffect, useMemo } from "react";
import {
  useExternalStoreRuntime,
  AssistantRuntimeProvider,
  type ThreadMessageLike,
  type AppendMessage,
  type ExternalStoreThreadListAdapter,
} from "@assistant-ui/react";
import { useChatStore } from "@/shared/stores/chatStore";
import { streamChat } from "@/shared/api/client";
import type { ChatMessage, ChatSession } from "@/shared/types";

function convertMessage(message: ChatMessage): ThreadMessageLike {
  return {
    role: message.role === "system" ? "assistant" : message.role,
    content: [{ type: "text", text: message.content }],
    id: message.id,
    createdAt: new Date(message.created_at),
  };
}

export function DocAIRuntimeProvider({ children }: { children: ReactNode }) {
  const store = useChatStore();

  // Build the full messages list including streaming
  const threadMessages = useMemo(() => {
    const msgs: ChatMessage[] = [...store.messages];
    if (store.isStreaming) {
      msgs.push({
        id: "streaming",
        role: "assistant",
        content: store.streamingContent || "...",
        created_at: new Date().toISOString(),
      });
    }
    return msgs;
  }, [store.messages, store.isStreaming, store.streamingContent]);

  const onNew = useCallback(
    async (message: AppendMessage) => {
      if (message.content[0]?.type !== "text") return;

      const input = message.content[0].text;
      const currentSession = useChatStore.getState().currentSessionId;

      useChatStore.getState().addUserMessage(input);
      useChatStore.getState().setStreaming(true);

      try {
        const result = await streamChat(
          input,
          currentSession || undefined,
          (chunk) => {
            useChatStore.getState().appendStreamingContent(chunk);
          },
        );

        // Finalize the message
        const fullContent = useChatStore.getState().streamingContent;
        useChatStore.getState().addAssistantMessage(fullContent);

        // Update session_id if we got one back
        if (result.sessionId && !currentSession) {
          useChatStore.getState().setCurrentSessionId(result.sessionId);
        }

        // Reload sessions to pick up new/updated ones
        await useChatStore.getState().loadSessions();
      } catch {
        useChatStore.getState().clearStreaming();
      }
    },
    [],
  );

  // Thread list adapter: maps ChatSession[] to ExternalStoreThreadData[]
  const threadList: ExternalStoreThreadListAdapter = useMemo(
    () => ({
      threadId: store.currentSessionId ?? undefined,
      threads: store.sessions.map(sessionToThread),
      onSwitchToNewThread: () => {
        store.newSession();
      },
      onSwitchToThread: (threadId) => {
        store.setCurrentSession(threadId);
      },
      onRename: async (threadId, newTitle) => {
        await store.renameSession(threadId, newTitle);
      },
      onDelete: async (threadId) => {
        await store.deleteSession(threadId);
      },
    }),
    [store],
  );

  const runtime = useExternalStoreRuntime({
    isRunning: store.isStreaming,
    messages: threadMessages,
    convertMessage,
    onNew,
    adapters: {
      threadList,
    },
  });

  // Load sessions on mount
  useEffect(() => {
    store.loadSessions();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return <AssistantRuntimeProvider runtime={runtime}>{children}</AssistantRuntimeProvider>;
}

function sessionToThread(session: ChatSession) {
  return {
    id: session.id,
    status: "regular" as const,
    title: session.title || "Новый чат",
  };
}
