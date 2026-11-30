import { UserRepositoryProtocol } from "@/infra/db/interfaces/userRepositoryProtocol";
import { MonthlyRecordRepositoryProtocol } from "@/infra/db/interfaces/monthlyRecordRepositoryProtocol";
import { NotFoundError } from "@/data/errors/NotFoundError";
import { ServerError } from "@/data/errors/ServerError";
import { ValidationError } from "yup";
import { mockMonthlyRecord } from "@/tests/unit/mocks/monthlyRecord/mockMonthlyRecord";
import { mockTransaction } from "@/tests/unit/mocks/transaction/mockTransaction";
import { mockUser } from "@/tests/unit/mocks/user/mockUser";
import { TransactionRepositoryProtocol } from "@/infra/db/interfaces/transactionRepositoryProtocol";
import { GetByUserIdTransactionUseCase } from "@/data/usecases/transactions/getByUserIdTransactionUseCase";
import { TransactionCustomFieldRepositoryProtocol } from "@/infra/db/interfaces/TransactionCustomFieldRepositoryProtocol";
import { mockCustomField } from "@/tests/unit/mocks/customFields/mockCustomFields";
import { CustomFieldsRepositoryProtocol } from "@/infra/db/interfaces/customFieldsRepositoryProtocol";
import { CategoryRepositoryProtocol } from "@/infra/db/interfaces/categoryRepositoryProtocol";
import { mockCategory } from "@/tests/unit/mocks/category/mockCategory";
import { mockCustomFieldMultiple } from "@/tests/unit/mocks/customFields/mockCustomFieldMultiple";

export const makeTransactionRepository =
  (): jest.Mocked<TransactionRepositoryProtocol> => ({
    create: jest.fn(),
    findByUserIdAndMonthlyRecordId: jest
      .fn()
      .mockResolvedValue([mockTransaction]),
    findPaginatedByUserIdAndMonthlyRecordId: jest.fn().mockResolvedValue({
      transactions: [mockTransaction],
      total: 1,
      totalAmount: Number(mockTransaction.amount),
    }),
    ...({} as any),
  });

export const makeUserRepository = (): jest.Mocked<UserRepositoryProtocol> => ({
  findOne: jest.fn().mockResolvedValue(mockUser),
  ...({} as any),
});

export const makeMonthlyRecordRepository =
  (): jest.Mocked<MonthlyRecordRepositoryProtocol> => ({
    create: jest.fn(),
    findOneMonthlyRecord: jest.fn(),
    findByUserId: jest.fn(),
    findByIdAndUserId: jest.fn().mockResolvedValue(mockMonthlyRecord),
    update: jest.fn(),
    delete: jest.fn(),
    ...({} as any),
  });

export const makeCustomFieldsRepository =
  (): jest.Mocked<CustomFieldsRepositoryProtocol> => ({
    create: jest.fn().mockResolvedValue(mockCustomField),
    findByNameAndUserId: jest.fn().mockResolvedValue(null),
    findByRecordTypeId: jest.fn().mockResolvedValue({
      customFields: [mockCustomField, mockCustomFieldMultiple],
      total: 2,
    }),
    ...({} as any),
  });

export const makeTransactionCustomFieldsRepository =
  (): jest.Mocked<TransactionCustomFieldRepositoryProtocol> => ({
    create: jest.fn().mockResolvedValue(mockTransaction),
    findByNameAndUserId: jest.fn().mockResolvedValue(null),
    findByIdAndUserId: jest.fn().mockResolvedValue(mockTransaction),
    update: jest.fn().mockResolvedValue(mockTransaction),
    findByTransactionId: jest.fn().mockResolvedValue([]),
    findByTransactionIds: jest.fn().mockResolvedValue([]),
    findByIdsAndUserId: jest.fn().mockResolvedValue([mockCustomField]),
    deleteByTransactionId: jest.fn().mockResolvedValue(undefined),
    ...({} as any),
  });

export const makeCategoryRepository =
  (): jest.Mocked<CategoryRepositoryProtocol> => ({
    create: jest.fn().mockResolvedValue(mockCategory),
    findByNameAndUserId: jest.fn().mockResolvedValue(null),
    findByIdAndUserId: jest.fn().mockResolvedValue(mockCategory),
    ...({} as any),
  });

const makeSut = () => {
  const transactionRepositorySpy = makeTransactionRepository();
  const userRepositorySpy = makeUserRepository();
  const monthlyRecordRepositorySpy = makeMonthlyRecordRepository();
  const customFieldsRepositorySpy = makeCustomFieldsRepository();
  const transactionCustomFieldsRepositorySpy =
    makeTransactionCustomFieldsRepository();
  const categoryRepositorySpy = makeCategoryRepository();
  const sut = new GetByUserIdTransactionUseCase(
    transactionRepositorySpy,
    userRepositorySpy,
    monthlyRecordRepositorySpy,
    customFieldsRepositorySpy,
    transactionCustomFieldsRepositorySpy,
    categoryRepositorySpy
  );

  return {
    sut,
    transactionRepositorySpy,
    userRepositorySpy,
    monthlyRecordRepositorySpy,
    transactionCustomFieldsRepositorySpy,
  };
};

describe("GetByUserIdTransactionUseCase", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should retrieve transactions successfully", async () => {
    const {
      sut,
      transactionRepositorySpy,
      userRepositorySpy,
      monthlyRecordRepositorySpy,
      transactionCustomFieldsRepositorySpy,
    } = makeSut();
    userRepositorySpy.findOne.mockResolvedValue(mockUser);
    monthlyRecordRepositorySpy.findByIdAndUserId.mockResolvedValue(
      mockMonthlyRecord
    );
    transactionRepositorySpy.findByUserIdAndMonthlyRecordId.mockResolvedValue([
      mockTransaction,
    ]);

    const input = {
      userId: mockUser.id,
      monthlyRecordId: mockMonthlyRecord.id,
    };

    const result = await sut.handle(input);

    expect(result).toEqual({
      transactions: [
        {
          transaction: {
            ...mockTransaction,
          },
          customFields: [],
          recordTypeId: 1,
        },
      ],
      totalAmount: 150.75,
      pagination: {
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1,
      },
    });

    expect(userRepositorySpy.findOne).toHaveBeenCalledWith({
      id: input.userId,
    });
    expect(userRepositorySpy.findOne).toHaveBeenCalledTimes(1);
    expect(monthlyRecordRepositorySpy.findByIdAndUserId).toHaveBeenCalledWith({
      id: input.monthlyRecordId,
      userId: input.userId,
      includeTransactions: false,
    });
    expect(monthlyRecordRepositorySpy.findByIdAndUserId).toHaveBeenCalledTimes(
      1
    );
    expect(
      transactionRepositorySpy.findByUserIdAndMonthlyRecordId
    ).toHaveBeenCalledWith({
      userId: input.userId,
      monthlyRecordId: input.monthlyRecordId,
    });
    expect(
      transactionRepositorySpy.findByUserIdAndMonthlyRecordId
    ).toHaveBeenCalledTimes(1);
    expect(
      transactionCustomFieldsRepositorySpy.findByTransactionIds
    ).toHaveBeenCalledWith({
      transaction_ids: [mockTransaction.id],
      user_id: input.userId,
    });
    expect(
      transactionCustomFieldsRepositorySpy.findByTransactionId
    ).not.toHaveBeenCalled();
  });

  test("should return empty array if no transactions are found", async () => {
    const {
      sut,
      transactionRepositorySpy,
      userRepositorySpy,
      monthlyRecordRepositorySpy,
    } = makeSut();
    userRepositorySpy.findOne.mockResolvedValue(mockUser);
    monthlyRecordRepositorySpy.findByIdAndUserId.mockResolvedValue(
      mockMonthlyRecord
    );
    transactionRepositorySpy.findByUserIdAndMonthlyRecordId.mockResolvedValue(
      []
    );

    const input = {
      userId: "user-123",
      monthlyRecordId: mockMonthlyRecord.id,
    };

    const result = await sut.handle(input);

    expect(result).toEqual({
      transactions: [],
      totalAmount: 0,
      pagination: {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
      },
    });
    expect(userRepositorySpy.findOne).toHaveBeenCalledWith({
      id: input.userId,
    });
    expect(userRepositorySpy.findOne).toHaveBeenCalledTimes(1);
    expect(monthlyRecordRepositorySpy.findByIdAndUserId).toHaveBeenCalledWith({
      id: input.monthlyRecordId,
      userId: input.userId,
      includeTransactions: false,
    });
    expect(monthlyRecordRepositorySpy.findByIdAndUserId).toHaveBeenCalledTimes(
      1
    );
    expect(
      transactionRepositorySpy.findByUserIdAndMonthlyRecordId
    ).toHaveBeenCalledWith({
      userId: input.userId,
      monthlyRecordId: input.monthlyRecordId,
    });
    expect(
      transactionRepositorySpy.findByUserIdAndMonthlyRecordId
    ).toHaveBeenCalledTimes(1);
  });

  test("should paginate results and keep the total amount", async () => {
    const {
      sut,
      transactionRepositorySpy,
      transactionCustomFieldsRepositorySpy,
    } = makeSut();
    const secondTransaction = {
      ...mockTransaction,
      id: "transaction-456",
      title: "Second transaction",
      amount: 49.25,
    };
    transactionRepositorySpy.findPaginatedByUserIdAndMonthlyRecordId.mockResolvedValue(
      {
        transactions: [secondTransaction],
        total: 2,
        totalAmount: 200,
      }
    );

    const result = await sut.handle({
      userId: mockUser.id,
      monthlyRecordId: mockMonthlyRecord.id,
      page: 2,
      limit: 1,
      sortBy: "amount",
      order: "desc",
      filters: [{ field: "amount", operator: "gt", value: 0 }],
    });

    expect(result.transactions).toEqual([
      expect.objectContaining({ transaction: secondTransaction }),
    ]);
    expect(result.totalAmount).toBe(200);
    expect(result.pagination).toEqual({
      page: 2,
      limit: 1,
      total: 2,
      totalPages: 2,
    });
    expect(
      transactionRepositorySpy.findPaginatedByUserIdAndMonthlyRecordId
    ).toHaveBeenCalledWith({
      userId: mockUser.id,
      monthlyRecordId: mockMonthlyRecord.id,
      page: 2,
      limit: 1,
      sortBy: "amount",
      order: "desc",
      filters: [{ field: "amount", operator: "gt", value: 0 }],
    });
    expect(
      transactionRepositorySpy.findByUserIdAndMonthlyRecordId
    ).not.toHaveBeenCalled();
    expect(
      transactionCustomFieldsRepositorySpy.findByTransactionIds
    ).toHaveBeenCalledWith({
      transaction_ids: [secondTransaction.id],
      user_id: mockUser.id,
    });
  });

  test("should keep in-memory pagination for custom field filters", async () => {
    const {
      sut,
      transactionRepositorySpy,
      transactionCustomFieldsRepositorySpy,
    } = makeSut();
    transactionCustomFieldsRepositorySpy.findByTransactionIds.mockResolvedValue(
      [
        {
          id: "custom-value-123",
          transaction_id: mockTransaction.id,
          custom_field_id: mockCustomField.id,
          value: "Matching value",
          user_id: mockUser.id,
        },
      ]
    );

    const result = await sut.handle({
      userId: mockUser.id,
      monthlyRecordId: mockMonthlyRecord.id,
      page: 1,
      limit: 10,
      filters: [
        {
          field: "customFields.custom_text_field",
          operator: "contains",
          value: "matching",
        },
      ],
    });

    expect(result.transactions).toHaveLength(1);
    expect(result.pagination).toEqual({
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    });
    expect(
      transactionRepositorySpy.findByUserIdAndMonthlyRecordId
    ).toHaveBeenCalledWith({
      userId: mockUser.id,
      monthlyRecordId: mockMonthlyRecord.id,
    });
    expect(
      transactionRepositorySpy.findPaginatedByUserIdAndMonthlyRecordId
    ).not.toHaveBeenCalled();
  });

  test("should reject a page size greater than 100", async () => {
    const { sut, userRepositorySpy, transactionRepositorySpy } = makeSut();

    await expect(
      sut.handle({
        userId: mockUser.id,
        monthlyRecordId: mockMonthlyRecord.id,
        page: 1,
        limit: 101,
      })
    ).rejects.toThrow(ValidationError);

    expect(userRepositorySpy.findOne).not.toHaveBeenCalled();
    expect(
      transactionRepositorySpy.findByUserIdAndMonthlyRecordId
    ).not.toHaveBeenCalled();
  });

  test("should throw ValidationError if userId is empty", async () => {
    const {
      sut,
      transactionRepositorySpy,
      userRepositorySpy,
      monthlyRecordRepositorySpy,
    } = makeSut();
    const input = {
      userId: "",
      monthlyRecordId: mockMonthlyRecord.id,
    };

    await expect(sut.handle(input)).rejects.toThrow(ValidationError);
    await expect(sut.handle(input)).rejects.toMatchObject({
      errors: expect.arrayContaining(["ID do Usuário é obrigatório"]),
    });
    expect(userRepositorySpy.findOne).not.toHaveBeenCalled();
    expect(monthlyRecordRepositorySpy.findByIdAndUserId).not.toHaveBeenCalled();
    expect(
      transactionRepositorySpy.findByUserIdAndMonthlyRecordId
    ).not.toHaveBeenCalled();
  });

  test("should throw ValidationError if monthlyRecordId is empty", async () => {
    const {
      sut,
      transactionRepositorySpy,
      userRepositorySpy,
      monthlyRecordRepositorySpy,
    } = makeSut();
    const input = {
      userId: mockUser.id,
      monthlyRecordId: "",
    };

    await expect(sut.handle(input)).rejects.toThrow(ValidationError);
    await expect(sut.handle(input)).rejects.toMatchObject({
      errors: expect.arrayContaining(["Registro mensal é obrigatório"]),
    });
    expect(userRepositorySpy.findOne).not.toHaveBeenCalled();
    expect(monthlyRecordRepositorySpy.findByIdAndUserId).not.toHaveBeenCalled();
    expect(
      transactionRepositorySpy.findByUserIdAndMonthlyRecordId
    ).not.toHaveBeenCalled();
  });

  test("should throw NotFoundError if user does not exist", async () => {
    const {
      sut,
      transactionRepositorySpy,
      userRepositorySpy,
      monthlyRecordRepositorySpy,
    } = makeSut();
    userRepositorySpy.findOne.mockResolvedValue(null);

    const input = {
      userId: mockUser.id,
      monthlyRecordId: mockMonthlyRecord.id,
    };

    await expect(sut.handle(input)).rejects.toThrow(
      new NotFoundError(`Usuário com ID ${input.userId} não encontrado`)
    );
    expect(userRepositorySpy.findOne).toHaveBeenCalledWith({
      id: input.userId,
    });
    expect(userRepositorySpy.findOne).toHaveBeenCalledTimes(1);
    expect(monthlyRecordRepositorySpy.findByIdAndUserId).not.toHaveBeenCalled();
    expect(
      transactionRepositorySpy.findByUserIdAndMonthlyRecordId
    ).not.toHaveBeenCalled();
  });

  test("should throw NotFoundError if monthly record does not exist", async () => {
    const {
      sut,
      transactionRepositorySpy,
      userRepositorySpy,
      monthlyRecordRepositorySpy,
    } = makeSut();
    userRepositorySpy.findOne.mockResolvedValue(mockUser);
    monthlyRecordRepositorySpy.findByIdAndUserId.mockResolvedValue(null);

    const input = {
      userId: mockUser.id,
      monthlyRecordId: mockMonthlyRecord.id,
    };

    await expect(sut.handle(input)).rejects.toThrow(
      new NotFoundError(
        `Registro mensal com ID ${input.monthlyRecordId} não encontrado para este usuário`
      )
    );
    expect(userRepositorySpy.findOne).toHaveBeenCalledWith({
      id: input.userId,
    });
    expect(userRepositorySpy.findOne).toHaveBeenCalledTimes(1);
    expect(monthlyRecordRepositorySpy.findByIdAndUserId).toHaveBeenCalledWith({
      id: input.monthlyRecordId,
      userId: input.userId,
      includeTransactions: false,
    });
    expect(monthlyRecordRepositorySpy.findByIdAndUserId).toHaveBeenCalledTimes(
      1
    );
    expect(
      transactionRepositorySpy.findByUserIdAndMonthlyRecordId
    ).not.toHaveBeenCalled();
  });

  test("should throw ServerError on unexpected error", async () => {
    const {
      sut,
      transactionRepositorySpy,
      userRepositorySpy,
      monthlyRecordRepositorySpy,
    } = makeSut();
    userRepositorySpy.findOne.mockResolvedValue(mockUser);
    monthlyRecordRepositorySpy.findByIdAndUserId.mockResolvedValue(
      mockMonthlyRecord
    );
    transactionRepositorySpy.findByUserIdAndMonthlyRecordId.mockRejectedValue(
      new Error("Database error")
    );

    const input = {
      userId: mockUser.id,
      monthlyRecordId: mockMonthlyRecord.id,
    };

    await expect(sut.handle(input)).rejects.toThrow(
      new ServerError("Falha na busca das transações: Database error")
    );
    expect(userRepositorySpy.findOne).toHaveBeenCalledWith({
      id: input.userId,
    });
    expect(userRepositorySpy.findOne).toHaveBeenCalledTimes(1);
    expect(monthlyRecordRepositorySpy.findByIdAndUserId).toHaveBeenCalledWith({
      id: input.monthlyRecordId,
      userId: input.userId,
      includeTransactions: false,
    });
    expect(monthlyRecordRepositorySpy.findByIdAndUserId).toHaveBeenCalledTimes(
      1
    );
    expect(
      transactionRepositorySpy.findByUserIdAndMonthlyRecordId
    ).toHaveBeenCalledWith({
      userId: input.userId,
      monthlyRecordId: input.monthlyRecordId,
    });
    expect(
      transactionRepositorySpy.findByUserIdAndMonthlyRecordId
    ).toHaveBeenCalledTimes(1);
  });
});
