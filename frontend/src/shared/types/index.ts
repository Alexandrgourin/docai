export interface User {
  id: string;
  email: string;
  full_name: string;
  role: string;
  department: string | null;
  position: string | null;
  organization_id: string;
  organization_name: string | null;
  is_active: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface Document {
  id: string;
  title: string;
  doc_type: string;
  status: string;
  description: string | null;
  counterparty: string | null;
  amount: number | null;
  currency: string;
  doc_number: string | null;
  ai_summary: string | null;
  ai_classification: string | null;
  organization_id: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  versions: DocumentVersion[];
}

export interface DocumentVersion {
  id: string;
  version_number: number;
  file_name: string;
  file_size: number;
  mime_type: string;
  uploaded_by: string;
  created_at: string;
}

export interface DocumentListResponse {
  items: Document[];
  total: number;
  page: number;
  page_size: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  created_at: string;
}

export interface ChatSession {
  id: string;
  title: string | null;
  created_at: string;
}
