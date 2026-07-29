export type OrderPriority = "urgent" | "next" | "conditional";

export interface CalciumOrderItem {
  id: string;
  label: string;
  shortLabel?: string;
  category: string;
  priority: OrderPriority;
  purpose: string;
  explanation: string;
  impact: string;
  sources: string[];
  caution?: string;
}

export interface SuggestedOrder extends CalciumOrderItem {
  measured: boolean;
  repeatRecommended: boolean;
}

export interface OrderGuidanceResult {
  orders: SuggestedOrder[];
  rationale: string;
  chartNote: string;
  pearls: string[];
  redFlag: boolean;
}

