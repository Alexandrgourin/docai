import { type FC, useState } from "react";
import { FileText, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DocumentTable } from "./DocumentTable";
import { DocumentUploadDialog } from "./DocumentUploadDialog";
import { useDocumentList } from "./useDocuments";

const DOC_TYPE_OPTIONS = [
  { value: "", label: "Все типы" },
  { value: "contract", label: "Договоры" },
  { value: "invoice", label: "Счета" },
  { value: "act", label: "Акты" },
  { value: "letter", label: "Письма" },
  { value: "order", label: "Приказы" },
  { value: "memo", label: "Служебные записки" },
  { value: "report", label: "Отчёты" },
  { value: "other", label: "Другое" },
];

const STATUS_OPTIONS = [
  { value: "", label: "Все статусы" },
  { value: "draft", label: "Черновик" },
  { value: "active", label: "Активный" },
  { value: "on_approval", label: "На согласовании" },
  { value: "approved", label: "Согласован" },
  { value: "rejected", label: "Отклонён" },
  { value: "signed", label: "Подписан" },
  { value: "archived", label: "Архив" },
];

const DocumentsPage: FC = () => {
  const [page, setPage] = useState(1);
  const [docType, setDocType] = useState("");
  const [status, setStatus] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);

  const { data, isLoading } = useDocumentList({
    page,
    docType: docType || undefined,
    status: status || undefined,
  });

  const totalPages = data ? Math.ceil(data.total / data.page_size) : 1;

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-background">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-6 py-4">
        <div className="flex items-center gap-3">
          <FileText className="h-6 w-6 text-primary-600" />
          <h1 className="text-xl font-semibold text-foreground">Документы</h1>
          {data && (
            <span className="text-sm text-muted-foreground">({data.total})</span>
          )}
        </div>
        <Button onClick={() => setUploadOpen(true)} size="sm" className="gap-2">
          <Plus className="h-4 w-4" />
          Новый документ
        </Button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 border-b px-6 py-3">
        <select
          value={docType}
          onChange={(e) => { setDocType(e.target.value); setPage(1); }}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {DOC_TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-y-auto px-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            Загрузка...
          </div>
        ) : (
          <DocumentTable documents={data?.items || []} />
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 border-t px-6 py-3">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Назад
          </Button>
          <span className="text-sm text-muted-foreground">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Вперёд
          </Button>
        </div>
      )}

      <DocumentUploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />
    </div>
  );
};

export default DocumentsPage;
