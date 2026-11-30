import { InboxSourceType } from "@/infra/db/interfaces/inboxRepositoryProtocol";

export interface InboxItem {
  id: string;
  title: string;
  updated_at: Date;
  path: string;
  type: InboxSourceType;
  entityName:
    | "Anotação"
    | "Categoria"
    | "Relatório Mensal"
    | "Rotina"
    | "Custom Fields";
  entityRef?: Record<string, any>;
}

export interface GetInboxUserUseCaseProtocol {
  handle(data: GetInboxUserUseCaseProtocol.Params): Promise<InboxItem[]>;
}

export namespace GetInboxUserUseCaseProtocol {
  export type Params = {
    userId: string;
  };
}
