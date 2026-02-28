import type { TipDefinition } from "./types";
import { documentTips } from "./documentTips";
import { searchTips } from "./searchTips";
import { workflowTips } from "./workflowTips";
import { generalTips } from "./generalTips";

export const tipRegistry: TipDefinition[] = [
  ...documentTips,
  ...searchTips,
  ...workflowTips,
  ...generalTips,
  // ...approvalTips,      <- добавить при появлении модуля согласований
  // ...signatureTips,     <- добавить при появлении ЭЦП
  // ...analyticsTips,     <- добавить при появлении аналитики
];

export type { TipDefinition, UserRole, TipCategory, ChatContext } from "./types";
