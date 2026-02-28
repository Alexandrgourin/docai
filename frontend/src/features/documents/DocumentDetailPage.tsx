import { type FC, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Download, Upload, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useDocument, useUploadFile, useDeleteDocument } from "./useDocuments";
import { cn } from "@/shared/components/cn";

const DOC_TYPE_LABELS: Record<string, string> = {
  contract: "Договор",
  invoice: "Счёт",
  act: "Акт",
  letter: "Письмо",
  order: "Приказ",
  memo: "Служебная записка",
  report: "Отчёт",
  other: "Другое",
};

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  draft: { label: "Черновик", className: "bg-gray-100 text-gray-700 border-gray-200" },
  active: { label: "Активный", className: "bg-green-100 text-green-700 border-green-200" },
  on_approval: { label: "На согласовании", className: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  approved: { label: "Согласован", className: "bg-blue-100 text-blue-700 border-blue-200" },
  rejected: { label: "Отклонён", className: "bg-red-100 text-red-700 border-red-200" },
  signed: { label: "Подписан", className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  archived: { label: "Архив", className: "bg-gray-100 text-gray-500 border-gray-200" },
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatAmount(amount: number | null, currency: string): string {
  if (amount == null) return "—";
  return new Intl.NumberFormat("ru-RU", { style: "currency", currency }).format(amount);
}

const DocumentDetailPage: FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: doc, isLoading } = useDocument(id);
  const uploadFile = useUploadFile(id || "");
  const deleteDoc = useDeleteDocument();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDelete = async () => {
    if (!id || !confirm("Удалить документ?")) return;
    await deleteDoc.mutateAsync(id);
    navigate("/documents");
  };

  const handleUploadVersion = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await uploadFile.mutateAsync(file);
  };

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center text-muted-foreground">
        Загрузка...
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="flex flex-1 items-center justify-center text-muted-foreground">
        Документ не найден
      </div>
    );
  }

  const statusCfg = STATUS_CONFIG[doc.status] || STATUS_CONFIG.draft;

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-background">
      {/* Header */}
      <div className="flex items-center gap-3 border-b px-6 py-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/documents")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-semibold text-foreground truncate">{doc.title}</h1>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-sm text-muted-foreground">
              {DOC_TYPE_LABELS[doc.doc_type] || doc.doc_type}
            </span>
            <Badge variant="outline" className={cn("text-xs", statusCfg.className)}>
              {statusCfg.label}
            </Badge>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4 mr-1" />
            Загрузить версию
          </Button>
          <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700" onClick={handleDelete}>
            <Trash2 className="h-4 w-4 mr-1" />
            Удалить
          </Button>
          <input ref={fileInputRef} type="file" className="hidden" onChange={handleUploadVersion} />
        </div>
      </div>

      {/* Content */}
      <div className="max-w-3xl px-6 py-6 space-y-6">
        {/* Metadata */}
        <section className="grid grid-cols-2 gap-4">
          <MetaField label="Номер" value={doc.doc_number || "—"} />
          <MetaField label="Контрагент" value={doc.counterparty || "—"} />
          <MetaField label="Сумма" value={formatAmount(doc.amount, doc.currency)} />
          <MetaField label="Дата создания" value={formatDate(doc.created_at)} />
          <MetaField label="Последнее обновление" value={formatDate(doc.updated_at)} />
        </section>

        {/* Description */}
        {doc.description && (
          <section>
            <h3 className="text-sm font-medium text-muted-foreground mb-1">Описание</h3>
            <p className="text-sm text-foreground">{doc.description}</p>
          </section>
        )}

        {/* AI Summary */}
        {doc.ai_summary && (
          <section className="rounded-lg border bg-primary-50/50 p-4">
            <h3 className="text-sm font-medium text-primary-700 mb-1">AI-краткое содержание</h3>
            <p className="text-sm text-foreground">{doc.ai_summary}</p>
          </section>
        )}

        {/* Versions */}
        {doc.versions && doc.versions.length > 0 && (
          <section>
            <h3 className="text-sm font-medium text-muted-foreground mb-3">
              Версии файла ({doc.versions.length})
            </h3>
            <div className="space-y-2">
              {doc.versions
                .sort((a, b) => b.version_number - a.version_number)
                .map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between rounded-lg border px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        v{v.version_number} — {v.file_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(v.file_size)} · {formatDate(v.created_at)}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        window.open(`/api/v1/documents/${doc.id}/download?version_id=${v.id}`, "_blank");
                      }}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

const MetaField: FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <p className="text-xs font-medium text-muted-foreground">{label}</p>
    <p className="text-sm text-foreground mt-0.5">{value}</p>
  </div>
);

export default DocumentDetailPage;
