"use client";

import { createContext, useContext } from "react";
import { labelPresets, type OrgLabels } from "@/lib/labels";

const LabelsContext = createContext<OrgLabels>(labelPresets.generic);

export function LabelsProvider({
  labels,
  children,
}: {
  labels: OrgLabels;
  children: React.ReactNode;
}) {
  return (
    <LabelsContext.Provider value={labels}>{children}</LabelsContext.Provider>
  );
}

export function useLabels() {
  return useContext(LabelsContext);
}
