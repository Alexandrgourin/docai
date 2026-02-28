export type UserRole = "admin" | "manager" | "accountant" | "employee";

export type TipCategory = "documents" | "search" | "workflows" | "upload" | "session" | "general";

export type ChatContext =
  | "empty_chat"
  | "has_messages"
  | "discussing_documents"
  | "discussing_invoices"
  | "discussing_contracts"
  | "discussing_search"
  | "after_first_message"
  | "long_conversation"
  | "any";

export interface TipDefinition {
  id: string;
  text: string;
  suggestedPrompt?: string;
  category: TipCategory;
  roles: UserRole[];
  contexts: ChatContext[];
  priority: number;
  maxShows: number;
  icon: string;
}
