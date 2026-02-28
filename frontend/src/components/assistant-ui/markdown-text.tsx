import { type FC } from "react";
import { MarkdownTextPrimitive } from "@assistant-ui/react-markdown";
import remarkGfm from "remark-gfm";

export const MarkdownText: FC = () => {
  return <MarkdownTextPrimitive remarkPlugins={[remarkGfm]} smooth />;
};
