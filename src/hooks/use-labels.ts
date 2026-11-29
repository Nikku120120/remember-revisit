"use client";

import type { OrgLabels } from "@/lib/labels";
import { labelPresets } from "@/lib/labels";

export function useLabels(labels?: OrgLabels | null): OrgLabels {
  return labels ?? labelPresets.generic;
}