import { type FC, useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreateDocument, useUploadFile } from "./useDocuments";
import { Upload } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DOC_TYPES = [
  { value: "contract", label: "Договор" },
  { value: "invoice", label: "Счёт" },
  { value: "act", label: "Акт" },
  { value: "letter", label: "Письмо" },
  { value: "order", label: "Приказ" },
  { value: "memo", label: "Служебная записка" },
  { value: "report", label: "Отчёт" },
  { value: "other", label: "Другое" },
];

export const DocumentUploadDialog: FC<Props> = ({ open, onOpenChange }) => {
  const [title, setTitle] = useState("");
  const [docType, setDocType] = useState("other");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [createdDocId, setCreatedDocId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const createDoc = useCreateDocument();
  const uploadFile = useUploadFile(createdDocId || "");

  const resetForm = () => {
    setTitle("");
    setDocType("other");
    setDescription("");
    setFile(null);
    setCreatedDocId(null);
    setUploading(false);
  };

  const handleSubmit = async () => {
    if (!title.trim()) return;
    setUploading(true);

    try {
      const doc = await createDoc.mutateAsync({
        title: title.trim(),
        doc_type: docType,
        description: description.trim() || undefined,
      });

      if (file) {
        setCreatedDocId(doc.id);
        await uploadFile.mutateAsync(file);
      }

      resetForm();
      onOpenChange(false);
    } catch {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) setFile(droppedFile);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  return (
    <Dialog open={open} onOpenChange={(val) => { if (!uploading) { onOpenChange(val); resetForm(); } }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Новый документ</DialogTitle>
          <DialogDescription>Создайте документ и загрузите файл</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <label className="text-sm font-medium text-foreground">Название *</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Название документа"
              className="mt-1"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Тип документа</label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {DOC_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Описание</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Краткое описание документа"
              rows={2}
              className="mt-1 flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 resize-none"
            />
          </div>

          {/* File drop zone */}
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/25 px-6 py-8 cursor-pointer hover:border-primary/50 transition-colors"
          >
            <Upload className="h-8 w-8 text-muted-foreground mb-2" />
            {file ? (
              <p className="text-sm text-foreground font-medium">{file.name}</p>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">Перетащите файл сюда</p>
                <p className="text-xs text-muted-foreground mt-1">или нажмите для выбора</p>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setFile(f);
              }}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => { onOpenChange(false); resetForm(); }} disabled={uploading}>
            Отмена
          </Button>
          <Button onClick={handleSubmit} disabled={!title.trim() || uploading}>
            {uploading ? "Создание..." : "Создать"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
