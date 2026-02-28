import { type FC } from "react";
import { useNavigate } from "react-router-dom";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Document } from "@/shared/types";
import { cn } from "@/shared/components/cn";

interface Props {
  documents: Document[];
}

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

function formatAmount(amount: number | null, currency: string): string {
  if (amount == null) return "—";
  return new Intl.NumberFormat("ru-RU", { style: "currency", currency }).format(amount);
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export const DocumentTable: FC<Props> = ({ documents }) => {
  const navigate = useNavigate();

  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
        <p className="text-lg font-medium">Документов пока нет</p>
        <p className="text-sm mt-1">Загрузите первый документ или попросите AI создать его</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Название</TableHead>
          <TableHead>Тип</TableHead>
          <TableHead>Статус</TableHead>
          <TableHead>Контрагент</TableHead>
          <TableHead className="text-right">Сумма</TableHead>
          <TableHead>Дата</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {documents.map((doc) => {
          const statusCfg = STATUS_CONFIG[doc.status] || STATUS_CONFIG.draft;
          return (
            <TableRow
              key={doc.id}
              className="cursor-pointer"
              onClick={() => navigate(`/documents/${doc.id}`)}
            >
              <TableCell className="font-medium max-w-[300px] truncate">
                {doc.title}
              </TableCell>
              <TableCell>{DOC_TYPE_LABELS[doc.doc_type] || doc.doc_type}</TableCell>
              <TableCell>
                <Badge
                  variant="outline"
                  className={cn("text-xs", statusCfg.className)}
                >
                  {statusCfg.label}
                </Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {doc.counterparty || "—"}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatAmount(doc.amount, doc.currency)}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {formatDate(doc.created_at)}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};
