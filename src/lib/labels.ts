export const labelPresetIds = ["generic", "clinic", "salon"] as const;

export type LabelPresetId = (typeof labelPresetIds)[number];

export type OrgLabels = {
  preset: LabelPresetId | "custom";
  customer: string;
  customers: string;
  visit: string;
  visits: string;
  admin: string;
  staff: string;
};

export const labelPresets: Record<LabelPresetId, OrgLabels> = {
  generic: {
    preset: "generic",
    customer: "Customer",
    customers: "Customers",
    visit: "Visit",
    visits: "Visits",
    admin: "Admin",
    staff: "Staff",
  },
  clinic: {
    preset: "clinic",
    customer: "Patient",
    customers: "Patients",
    visit: "Sitting",
    visits: "Sittings",
    admin: "Doctor",
    staff: "Staff",
  },
  salon: {
    preset: "salon",
    customer: "Client",
    customers: "Clients",
    visit: "Appointment",
    visits: "Appointments",
    admin: "Owner",
    staff: "Staff",
  },
};

export const presetChoices: { id: LabelPresetId; name: string }[] = [
  { id: "generic", name: "Generic" },
  { id: "clinic", name: "Clinic" },
  { id: "salon", name: "Salon" },
];

function filled(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

export type LabelPresetKey = LabelPresetId;

export function resolveLabels(value: unknown): OrgLabels {
  const record =
    value && typeof value === "object" ? (value as Partial<OrgLabels>) : {};
  const preset =
    record.preset === "clinic" ||
    record.preset === "salon" ||
    record.preset === "generic" ||
    record.preset === "custom"
      ? record.preset
      : "generic";
  const fallback =
    preset !== "custom" ? labelPresets[preset] : labelPresets.generic;
  return {
    preset,
    customer: filled(record.customer, fallback.customer),
    customers: filled(record.customers, fallback.customers),
    visit: filled(record.visit, fallback.visit),
    visits: filled(record.visits, fallback.visits),
    admin: filled(record.admin, fallback.admin),
    staff: filled(record.staff, fallback.staff),
  };
}

export function labelsFromPreset(preset: LabelPresetId): OrgLabels {
  return { ...labelPresets[preset] };
}

export const parseOrgLabels = resolveLabels;
