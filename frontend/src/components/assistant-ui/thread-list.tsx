import type { FC } from "react";
import {
  ThreadListPrimitive,
  ThreadListItemPrimitive,
} from "@assistant-ui/react";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TooltipIconButton } from "@/components/assistant-ui/tooltip-icon-button";

export const ThreadList: FC = () => {
  return (
    <ThreadListPrimitive.Root className="flex flex-col gap-1">
      <ThreadListNew />
      <ThreadListItems />
    </ThreadListPrimitive.Root>
  );
};

const ThreadListNew: FC = () => {
  return (
    <ThreadListPrimitive.New asChild>
      <Button
        variant="ghost"
        className="w-full justify-start gap-2 px-3 py-2 text-sm text-gray-300 hover:bg-gray-800 hover:text-white"
      >
        <PlusIcon className="h-4 w-4" />
        Новый чат
      </Button>
    </ThreadListPrimitive.New>
  );
};

const ThreadListItems: FC = () => {
  return <ThreadListPrimitive.Items components={{ ThreadListItem }} />;
};

const ThreadListItem: FC = () => {
  return (
    <ThreadListItemPrimitive.Root className="group flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-gray-400 hover:bg-gray-800 hover:text-white data-[current]:bg-gray-800 data-[current]:text-white cursor-pointer transition-colors">
      <ThreadListItemPrimitive.Trigger className="flex-1 truncate text-left">
        <ThreadListItemTitle />
      </ThreadListItemPrimitive.Trigger>
      <ThreadListItemDelete />
    </ThreadListItemPrimitive.Root>
  );
};

const ThreadListItemTitle: FC = () => {
  return (
    <span className="truncate">
      <ThreadListItemPrimitive.Title fallback="Новый чат" />
    </span>
  );
};

const ThreadListItemDelete: FC = () => {
  return (
    <ThreadListItemPrimitive.Delete asChild>
      <TooltipIconButton
        className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-red-400 shrink-0"
        variant="ghost"
        tooltip="Удалить чат"
      >
        <Trash2Icon className="h-3.5 w-3.5" />
      </TooltipIconButton>
    </ThreadListItemPrimitive.Delete>
  );
};
