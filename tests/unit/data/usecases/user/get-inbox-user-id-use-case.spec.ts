import { ServerError } from "@/data/errors/ServerError";
import { GetInboxUserUseCase } from "@/data/usecases/users/getInboxUserUseCase";
import {
  InboxRepositoryProtocol,
  InboxSourceItem,
} from "@/infra/db/interfaces/inboxRepositoryProtocol";

const makeSut = () => {
  const repository: jest.Mocked<InboxRepositoryProtocol> = {
    findRecent: jest.fn().mockResolvedValue([]),
  };
  return { sut: new GetInboxUserUseCase(repository), repository };
};

describe("GetInboxUserUseCase", () => {
  test("returns items from every source ordered by their displayed date", async () => {
    const { sut, repository } = makeSut();
    const day = new Date("2025-11-18T10:00:00Z");
    const older = new Date("2025-11-17T10:00:00Z");

    repository.findRecent.mockResolvedValue([
      {
        id: "category-1",
        title: "Categoria",
        type: "category",
        updated_at: older,
      },
      {
        id: "record-1",
        title: "Registro",
        type: "monthly_record",
        categoryId: "category-1",
        updated_at: day,
      },
      {
        id: "note-1",
        title: "Anotação",
        type: "note",
        routineId: "routine-1",
        categoryId: "category-1",
        updated_at: day,
      },
      { id: "routine-1", title: "Rotina", type: "routine", updated_at: older },
      { id: "field-1", title: "Campo", type: "Custom_fields", updated_at: day },
    ]);

    const result = await sut.handle({ userId: "user-123" });

    expect(repository.findRecent).toHaveBeenCalledWith("user-123", 3);
    expect(result.map((item) => item.type)).toEqual([
      "note",
      "Custom_fields",
      "monthly_record",
      "category",
      "routine",
    ]);
    expect(result[0]).toMatchObject({
      path: "/anotacoes",
      entityName: "Anotação",
      entityRef: { routineId: "routine-1", categoryId: "category-1" },
    });
    expect(result[2]).toMatchObject({
      id: "record-1",
      path: "/relatorios/categoria/relatorio-mesal/category-1",
      entityName: "Relatório Mensal",
      updated_at: new Date("2025-11-18T07:00:00Z"),
    });
    expect(result[1].path).toBe("/custom-fields");
    expect(result[3].path).toBe("/categoria");
    expect(result[4].path).toBe("/anotacoes");
  });

  test("returns an empty array when there are no items", async () => {
    const { sut } = makeSut();
    await expect(sut.handle({ userId: "user-123" })).resolves.toEqual([]);
  });

  test("limits the response to its 12 most recent items", async () => {
    const { sut, repository } = makeSut();
    const items = Array.from(
      { length: 15 },
      (_, index): InboxSourceItem => ({
        id: `note-${index}`,
        title: `Atividade ${index}`,
        type: "note",
        updated_at: new Date(Date.UTC(2025, 10, 18, 20 - index)),
      })
    );
    repository.findRecent.mockResolvedValue(items);

    const result = await sut.handle({ userId: "user-123" });

    expect(result).toHaveLength(12);
    expect(result[0].title).toBe("Atividade 0");
    expect(result[11].title).toBe("Atividade 11");
  });

  test("wraps repository errors", async () => {
    const { sut, repository } = makeSut();

    repository.findRecent.mockRejectedValue(new Error("Connection timeout"));

    await expect(sut.handle({ userId: "user-123" })).rejects.toThrow(
      new ServerError("Erro ao carregar inbox: Connection timeout")
    );
  });

  test("uses a fallback title and omits the category for uncategorized notes", async () => {
    const { sut, repository } = makeSut();

    repository.findRecent.mockResolvedValue([
      {
        id: "note-1",
        title: null,
        categoryId: null,
        routineId: "routine-1",
        type: "note",
        updated_at: new Date(),
      },
    ]);

    const [result] = await sut.handle({ userId: "user-123" });

    expect(result.title).toBe("Sem título");
    expect(result.entityRef).toEqual({ routineId: "routine-1" });
  });
});
