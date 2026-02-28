import { type FC, useEffect, useRef, useState } from "react";
import { ThreadPrimitive } from "@assistant-ui/react";
import {
  Lightbulb,
  Search,
  FileText,
  FilePlus,
  ArrowRightLeft,
  MessageSquare,
  Info,
  X,
  type LucideIcon,
} from "lucide-react";
import { useTipSelector } from "../hooks/useTipSelector";
import { useTipDismissal } from "../hooks/useTipDismissal";

const iconMap: Record<string, LucideIcon> = {
  Lightbulb,
  Search,
  FileText,
  FilePlus,
  ArrowRightLeft,
  MessageSquare,
  Info,
};

export const IntelligentTip: FC = () => {
  const tip = useTipSelector();
  const { dismiss, recordView } = useTipDismissal();
  const [isVisible, setIsVisible] = useState(false);
  const [displayedTip, setDisplayedTip] = useState(tip);
  const prevTipId = useRef<string | null>(null);
  const viewRecorded = useRef<string | null>(null);

  useEffect(() => {
    if (!tip) {
      setIsVisible(false);
      return;
    }

    if (tip.id === prevTipId.current) return;

    if (prevTipId.current !== null) {
      // Transition: exit old, then enter new
      setIsVisible(false);
      const timer = setTimeout(() => {
        setDisplayedTip(tip);
        prevTipId.current = tip.id;
        setIsVisible(true);
      }, 300);
      return () => clearTimeout(timer);
    }

    // First tip — enter directly
    setDisplayedTip(tip);
    prevTipId.current = tip.id;
    requestAnimationFrame(() => setIsVisible(true));
  }, [tip]);

  // Record view when displayed tip changes
  useEffect(() => {
    if (displayedTip && isVisible && viewRecorded.current !== displayedTip.id) {
      viewRecorded.current = displayedTip.id;
      recordView(displayedTip.id);
    }
  }, [displayedTip, isVisible, recordView]);

  if (!displayedTip && !tip) return null;

  const currentTip = displayedTip || tip;
  if (!currentTip) return null;

  const Icon = iconMap[currentTip.icon] || Lightbulb;

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    dismiss(currentTip.id);
    setIsVisible(false);
    prevTipId.current = null;
    viewRecorded.current = null;
  };

  const content = (
    <div
      className={`flex items-center gap-2 rounded-lg border border-primary-200 bg-primary-50 px-3 py-2 transition-all duration-300 ease-out ${
        isVisible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
      }`}
    >
      <Icon className="h-4 w-4 shrink-0 text-primary-500" />
      <span className="min-w-0 flex-1 truncate text-sm text-primary-700">{currentTip.text}</span>
      <button
        onClick={handleDismiss}
        className="shrink-0 rounded p-0.5 text-primary-400 transition-colors hover:text-primary-600"
        aria-label="Скрыть подсказку"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );

  if (currentTip.suggestedPrompt) {
    return (
      <ThreadPrimitive.Suggestion prompt={currentTip.suggestedPrompt} method="replace">
        <div className="cursor-pointer">{content}</div>
      </ThreadPrimitive.Suggestion>
    );
  }

  return content;
};
