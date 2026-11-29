import type { OrgLabels } from "@/lib/labels";
import type { OrgStatus, UserRole } from "@/server/db/schema";

export type AppSession = {
  userId: string;
  profile: {
    fullName: string;
    username: string;
    phone: string | null;
    role: UserRole;
    orgId: string | null;
    isActive: boolean;
    mustChangePassword: boolean;
  };
  org: {
    id: string;
    name: string;
    city: string;
    phone: string;
    status: OrgStatus;
    plan: string;
    labels: OrgLabels;
  } | null;
};

export type Role = UserRole;
