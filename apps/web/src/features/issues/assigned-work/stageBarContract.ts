import type { ReactNode } from "react";

export type StageBarContent = {
  headline: string;
  detail?: ReactNode;
  message?: ReactNode;
  primary?: ReactNode;
  secondary?: ReactNode;
};

export type StageSubTab = { id: string; label: string; disabled?: boolean; panel: ReactNode };

export type SubTabFocus = { id: string; nonce: number };

export type StageSubTabsConfig = { items: StageSubTab[]; flowId: string; label: string; focus?: SubTabFocus | null };
