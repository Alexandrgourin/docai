import { useEffect, useMemo, useRef, useState } from "react";
import { useAuthStore } from "@/shared/stores/authStore";
import { useChatStore } from "@/shared/stores/chatStore";
import { tipRegistry } from "../registry";
import type { ChatContext, TipDefinition, UserRole } from "../registry/types";
import { useTipDismissal } from "./useTipDismissal";

const ROTATION_INTERVAL = 12_000;
const TOP_N = 5;

function detectContexts(messages: { role: string; content: string }[]): ChatContext[] {
  const contexts: ChatContext[] = ["any"];

  if (messages.length === 0) {
    contexts.push("empty_chat");
    return contexts;
  }

  contexts.push("has_messages");

  const userMessages = messages.filter((m) => m.role === "user");
  if (userMessages.length === 1) {
    contexts.push("after_first_message");
  }
  if (messages.length > 10) {
    contexts.push("long_conversation");
  }

  const recentMessages = messages.slice(-3);
  const recentText = recentMessages.map((m) => m.content).join(" ");

  if (/документ|договор|файл/i.test(recentText)) {
    contexts.push("discussing_documents");
  }
  if (/счёт|счет|инвойс|оплат/i.test(recentText)) {
    contexts.push("discussing_invoices");
  }
  if (/договор|контракт/i.test(recentText)) {
    contexts.push("discussing_contracts");
  }
  if (/найд|поиск|искать|покаж/i.test(recentText)) {
    contexts.push("discussing_search");
  }

  return contexts;
}

function scoreTip(tip: TipDefinition, activeContexts: ChatContext[]): number {
  const matchingContexts = tip.contexts.filter((c) => activeContexts.includes(c));
  const specificityBonus = matchingContexts.filter((c) => c !== "any" && c !== "has_messages").length * 5;
  const randomOffset = Math.random() * 10;
  return tip.priority + specificityBonus + randomOffset;
}

export function useTipSelector(): TipDefinition | null {
  const user = useAuthStore((s) => s.user);
  const messages = useChatStore((s) => s.messages);
  const isStreaming = useChatStore((s) => s.isStreaming);
  const { dismissedTips, viewCounts } = useTipDismissal();
  const [rotationIndex, setRotationIndex] = useState(0);
  const prevMessageCount = useRef(messages.length);

  // Reset rotation when message count changes
  useEffect(() => {
    if (messages.length !== prevMessageCount.current) {
      prevMessageCount.current = messages.length;
      setRotationIndex(0);
    }
  }, [messages.length]);

  const candidates = useMemo(() => {
    const userRole = (user?.role || "employee") as UserRole;
    const activeContexts = detectContexts(messages);

    return tipRegistry
      .filter((tip) => {
        // Role filter: empty roles = all roles
        if (tip.roles.length > 0 && !tip.roles.includes(userRole)) return false;
        // Context filter: at least one context matches
        if (!tip.contexts.some((c) => activeContexts.includes(c))) return false;
        // Dismissed filter
        if (dismissedTips.includes(tip.id)) return false;
        // Max shows filter
        if (tip.maxShows > 0 && (viewCounts[tip.id] || 0) >= tip.maxShows) return false;
        return true;
      })
      .map((tip) => ({ tip, score: scoreTip(tip, activeContexts) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, TOP_N)
      .map((entry) => entry.tip);
  }, [messages, user?.role, dismissedTips, viewCounts]);

  // Rotation timer
  useEffect(() => {
    if (candidates.length <= 1) return;
    const timer = setInterval(() => {
      setRotationIndex((i) => (i + 1) % candidates.length);
    }, ROTATION_INTERVAL);
    return () => clearInterval(timer);
  }, [candidates.length]);

  if (isStreaming) return null;
  if (candidates.length === 0) return null;

  return candidates[rotationIndex % candidates.length] || null;
}
