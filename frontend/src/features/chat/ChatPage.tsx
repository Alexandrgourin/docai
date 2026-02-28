import { type FC } from "react";
import { Thread } from "@/components/assistant-ui/thread";

const ChatPage: FC = () => {
  return (
    <div className="h-full">
      <Thread />
    </div>
  );
};

export default ChatPage;
