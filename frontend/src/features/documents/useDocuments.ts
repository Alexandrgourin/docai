import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import type { Document, DocumentListResponse } from "@/shared/types";

interface DocumentFilters {
  page?: number;
  pageSize?: number;
  docType?: string;
  status?: string;
}

export function useDocumentList(filters: DocumentFilters = {}) {
  const { page = 1, pageSize = 20, docType, status } = filters;
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("page_size", String(pageSize));
  if (docType) params.set("doc_type", docType);
  if (status) params.set("status", status);

  return useQuery({
    queryKey: ["documents", { page, pageSize, docType, status }],
    queryFn: () => api.get<DocumentListResponse>(`/documents?${params.toString()}`),
  });
}

export function useDocument(id: string | undefined) {
  return useQuery({
    queryKey: ["document", id],
    queryFn: () => api.get<Document>(`/documents/${id}`),
    enabled: !!id,
  });
}

export function useCreateDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      title: string;
      doc_type?: string;
      description?: string;
      counterparty?: string;
      amount?: number;
      doc_number?: string;
    }) => api.post<Document>("/documents", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
  });
}

export function useUploadFile(docId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => api.upload<{ id: string; version_number: number; file_name: string }>(
      `/documents/${docId}/upload`,
      file,
    ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["document", docId] });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/documents/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
  });
}
