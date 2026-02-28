import { type FC } from "react";
import { Outlet } from "react-router-dom";
import { DocAIRuntimeProvider } from "@/features/chat/DocAIRuntimeProvider";
import { AppSidebar } from "@/features/layout/AppSidebar";

export const AppLayout: FC = () => {
  return (
    <DocAIRuntimeProvider>
      <div className="flex h-screen overflow-hidden">
        <AppSidebar />
        <main className="flex-1 flex flex-col overflow-hidden">
          <Outlet />
        </main>
      </div>
    </DocAIRuntimeProvider>
  );
};
