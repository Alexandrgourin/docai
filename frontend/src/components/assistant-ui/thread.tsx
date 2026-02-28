import type { FC } from "react";
import {
  ThreadPrimitive,
  ComposerPrimitive,
  MessagePrimitive,
  ActionBarPrimitive,
} from "@assistant-ui/react";
import { SendHorizontalIcon, SquareIcon } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { TooltipIconButton } from "@/components/assistant-ui/tooltip-icon-button";
import { MarkdownText } from "@/components/assistant-ui/markdown-text";
import { IntelligentTip } from "@/features/tips";
import { cn } from "@/shared/components/cn";

export const Thread: FC = () => {
  return (
    <ThreadPrimitive.Root className="flex h-full flex-col bg-background">
      <ThreadPrimitive.Viewport className="flex flex-1 flex-col items-center overflow-y-auto scroll-smooth px-4 pt-8">
        <ThreadWelcome />
        <ThreadPrimitive.Messages
          components={{
            UserMessage,
            AssistantMessage,
          }}
        />
        <ThreadScrollToBottom />
      </ThreadPrimitive.Viewport>

      <div className="sticky bottom-0 mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pb-4">
        <IntelligentTip />
        <Composer />
      </div>
    </ThreadPrimitive.Root>
  );
};

const ThreadWelcome: FC = () => {
  return (
    <ThreadPrimitive.Empty>
      <div className="flex w-full max-w-2xl flex-grow flex-col items-center justify-center">
        <Avatar className="h-16 w-16 mb-4">
          <AvatarFallback className="bg-primary-600 text-white text-xl font-bold">
            AI
          </AvatarFallback>
        </Avatar>
        <p className="mt-2 text-xl font-semibold text-foreground">DocAI</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Умный помощник по документообороту
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <ThreadPrimitive.Suggestion
            prompt="Покажи мои документы"
            method="replace"
            autoSend
          >
            <SuggestionChip text="Покажи мои документы" />
          </ThreadPrimitive.Suggestion>
          <ThreadPrimitive.Suggestion
            prompt="Создай новый договор"
            method="replace"
            autoSend
          >
            <SuggestionChip text="Создай новый договор" />
          </ThreadPrimitive.Suggestion>
          <ThreadPrimitive.Suggestion
            prompt="Найди счета от Ромашки"
            method="replace"
            autoSend
          >
            <SuggestionChip text="Найди счета от Ромашки" />
          </ThreadPrimitive.Suggestion>
        </div>
      </div>
    </ThreadPrimitive.Empty>
  );
};

const SuggestionChip: FC<{ text: string }> = ({ text }) => (
  <span className="inline-flex items-center rounded-full border border-primary-200 bg-primary-50 px-4 py-2 text-sm text-primary-700 hover:bg-primary-100 cursor-pointer transition-colors">
    {text}
  </span>
);

const ThreadScrollToBottom: FC = () => {
  return (
    <ThreadPrimitive.ScrollToBottom asChild>
      <TooltipIconButton
        tooltip="Прокрутить вниз"
        className="absolute bottom-28 right-4 rounded-full shadow-md border bg-background size-8 p-2"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </TooltipIconButton>
    </ThreadPrimitive.ScrollToBottom>
  );
};

const Composer: FC = () => {
  return (
    <ComposerPrimitive.Root className="relative flex w-full items-end rounded-xl border border-input bg-background shadow-sm focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-0 transition-shadow">
      <ComposerPrimitive.Input
        autoFocus
        placeholder="Напишите сообщение..."
        rows={1}
        className="flex-1 resize-none bg-transparent px-4 py-3 text-sm outline-none placeholder:text-muted-foreground max-h-40"
      />
      <ThreadPrimitive.If running={false}>
        <ComposerPrimitive.Send asChild>
          <TooltipIconButton
            tooltip="Отправить"
            className="m-2 size-8 p-2 transition-opacity"
          >
            <SendHorizontalIcon />
          </TooltipIconButton>
        </ComposerPrimitive.Send>
      </ThreadPrimitive.If>
      <ThreadPrimitive.If running>
        <ComposerPrimitive.Cancel asChild>
          <TooltipIconButton
            tooltip="Остановить"
            className="m-2 size-8 p-2 transition-opacity"
          >
            <SquareIcon className="size-4" />
          </TooltipIconButton>
        </ComposerPrimitive.Cancel>
      </ThreadPrimitive.If>
    </ComposerPrimitive.Root>
  );
};

const UserMessage: FC = () => {
  return (
    <MessagePrimitive.Root className="relative mb-6 flex w-full max-w-2xl flex-col items-end gap-2">
      <div className="flex items-start gap-3">
        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-primary-600 px-4 py-2.5 text-white shadow-sm">
          <MessagePrimitive.Content
            components={{ Text: ({ text }) => <p className="whitespace-pre-wrap">{text}</p> }}
          />
        </div>
        <Avatar className="h-8 w-8 shrink-0">
          <AvatarFallback className="bg-gray-200 text-gray-600 text-xs">Вы</AvatarFallback>
        </Avatar>
      </div>
    </MessagePrimitive.Root>
  );
};

const AssistantMessage: FC = () => {
  return (
    <MessagePrimitive.Root className="relative mb-6 flex w-full max-w-2xl flex-col items-start gap-2">
      <div className="flex items-start gap-3 w-full">
        <Avatar className="h-8 w-8 shrink-0 mt-0.5">
          <AvatarFallback className="bg-primary-600 text-white text-xs font-bold">AI</AvatarFallback>
        </Avatar>
        <div className={cn(
          "max-w-[85%] rounded-2xl rounded-tl-sm bg-muted px-4 py-2.5 shadow-sm",
          "prose prose-sm prose-gray max-w-none",
          "prose-pre:bg-gray-900 prose-pre:text-gray-100 prose-pre:rounded-lg prose-pre:p-3",
          "prose-code:text-primary-700 prose-code:bg-primary-50 prose-code:px-1 prose-code:rounded prose-code:before:content-none prose-code:after:content-none",
        )}>
          <MessagePrimitive.Content components={{ Text: MarkdownText }} />
        </div>
      </div>
      <AssistantActionBar />
    </MessagePrimitive.Root>
  );
};

const AssistantActionBar: FC = () => {
  return (
    <ActionBarPrimitive.Root
      hideWhenRunning
      autohide="not-last"
      className="ml-11 flex gap-1"
    >
      <ActionBarPrimitive.Copy asChild>
        <TooltipIconButton tooltip="Копировать">
          <MessagePrimitive.If copied>
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
          </MessagePrimitive.If>
          <MessagePrimitive.If copied={false}>
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></svg>
          </MessagePrimitive.If>
        </TooltipIconButton>
      </ActionBarPrimitive.Copy>
    </ActionBarPrimitive.Root>
  );
};
