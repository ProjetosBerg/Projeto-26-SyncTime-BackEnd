import { ServerError } from "@/data/errors/ServerError";
import {
  InboxRepositoryProtocol,
  InboxSourceItem,
} from "@/infra/db/interfaces/inboxRepositoryProtocol";
import {
  GetInboxUserUseCaseProtocol,
  InboxItem,
} from "../interfaces/users/getInboxUserUseCaseProtocol";

export class GetInboxUserUseCase implements GetInboxUserUseCaseProtocol {
  constructor(
    private readonly inboxRepository: InboxRepositoryProtocol
  ) {}

  private formatItem(source: InboxSourceItem): InboxItem {
    const { id, title, updated_at, type } = source;
    const common = { id, title: title ?? "", updated_at, type };

    switch (source.type) {
      case "note":
        return {
          ...common,
          title: title || "Sem título",
          entityName: "Anotação",
          path: "/anotacoes",
          entityRef: {
            routineId: source.routineId,
            categoryId: source.categoryId ?? undefined,
          },
        };
      case "category":
        return { ...common, entityName: "Categoria", path: "/categoria" };
      case "monthly_record": {
        const displayDate = new Date(updated_at);
        displayDate.setDate(displayDate.getDate() - 1);
        displayDate.setHours(displayDate.getHours() + 21);

        return {
          ...common,
          title: title || "Registro mensal",
          updated_at: displayDate,
          path: `/relatorios/categoria/relatorio-mesal/${source.categoryId}`,
          entityName: "Relatório Mensal",
        };
      }
      case "routine":
        return { ...common, entityName: "Rotina", path: "/anotacoes" };
      case "Custom_fields":
        return { ...common, entityName: "Custom Fields", path: "/custom-fields" };
    }
  }

  async handle(data: GetInboxUserUseCaseProtocol.Params): Promise<InboxItem[]> {
    try {
      const sources = await this.inboxRepository.findRecent(data.userId, 3);
      const items = sources.map((source) => this.formatItem(source));

      items.sort(
        (a, b) =>
          new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      );

      return items.slice(0, 12);
    } catch (error: any) {
      throw new ServerError(`Erro ao carregar inbox: ${error.message}`);
    }
  }
}
