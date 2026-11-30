export type InboxSourceType =
  | "note"
  | "category"
  | "monthly_record"
  | "routine"
  | "Custom_fields";

export interface InboxSourceItem {
  id: string;
  title: string | null;
  updated_at: Date;
  type: InboxSourceType;
  categoryId?: string | null;
  routineId?: string | null;
}

export interface InboxRepositoryProtocol {
  findRecent(userId: string, limitPerSource: number): Promise<InboxSourceItem[]>;
}
