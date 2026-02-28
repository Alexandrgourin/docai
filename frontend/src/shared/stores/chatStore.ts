import { create } from "zustand";
import { api } from "../api/client";
import type { ChatMessage, ChatSession } from "../types";

interface ChatState {
  sessions: ChatSession[];
  currentSessionId: string | null;
  messages: ChatMessage[];
  isStreaming: boolean;
  streamingContent: string;

  // Session management
  loadSessions: () => Promise<void>;
  loadMessages: (sessionId: string) => Promise<void>;
  setCurrentSession: (sessionId: string) => void;
  newSession: () => void;

  // Message management (used by DocAIRuntimeProvider)
  addUserMessage: (content: string) => void;
  addAssistantMessage: (content: string) => void;
  appendStreamingContent: (chunk: string) => void;
  setStreaming: (streaming: boolean) => void;
  clearStreaming: () => void;
  setCurrentSessionId: (sessionId: string) => void;

  // Session CRUD
  renameSession: (sessionId: string, title: string) => Promise<void>;
  deleteSession: (sessionId: string) => Promise<void>;
}

export const useChatStore = create<ChatState>((set, get) => ({
  sessions: [],
  currentSessionId: null,
  messages: [],
  isStreaming: false,
  streamingContent: "",

  loadSessions: async () => {
    const sessions = await api.get<ChatSession[]>("/chat/sessions");
    set({ sessions });
  },

  loadMessages: async (sessionId: string) => {
    const messages = await api.get<ChatMessage[]>(`/chat/sessions/${sessionId}/messages`);
    set({ messages, currentSessionId: sessionId });
  },

  setCurrentSession: (sessionId: string) => {
    set({ currentSessionId: sessionId });
    get().loadMessages(sessionId);
  },

  newSession: () => {
    set({ currentSessionId: null, messages: [], streamingContent: "", isStreaming: false });
  },

  addUserMessage: (content: string) => {
    const userMsg: ChatMessage = {
      id: `temp-${Date.now()}`,
      role: "user",
      content,
      created_at: new Date().toISOString(),
    };
    set((state) => ({ messages: [...state.messages, userMsg] }));
  },

  addAssistantMessage: (content: string) => {
    const assistantMsg: ChatMessage = {
      id: `temp-${Date.now()}-resp`,
      role: "assistant",
      content,
      created_at: new Date().toISOString(),
    };
    set((state) => ({
      messages: [...state.messages, assistantMsg],
      streamingContent: "",
      isStreaming: false,
    }));
  },

  appendStreamingContent: (chunk: string) => {
    set((state) => ({ streamingContent: state.streamingContent + chunk }));
  },

  setStreaming: (streaming: boolean) => {
    set({ isStreaming: streaming });
  },

  clearStreaming: () => {
    set({ streamingContent: "", isStreaming: false });
  },

  setCurrentSessionId: (sessionId: string) => {
    set({ currentSessionId: sessionId });
  },

  renameSession: async (sessionId: string, title: string) => {
    await api.patch(`/chat/sessions/${sessionId}`, { title });
    set((state) => ({
      sessions: state.sessions.map((s) => (s.id === sessionId ? { ...s, title } : s)),
    }));
  },

  deleteSession: async (sessionId: string) => {
    await api.delete(`/chat/sessions/${sessionId}`);
    set((state) => ({
      sessions: state.sessions.filter((s) => s.id !== sessionId),
      ...(state.currentSessionId === sessionId
        ? { currentSessionId: null, messages: [] }
        : {}),
    }));
  },
}));
