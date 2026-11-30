import { Any, getRepository } from "typeorm";
import { Authentication } from "@/domain/entities/postgres/Authentication";
import { UserMonthlyEntryRank } from "@/domain/entities/postgres/UserMonthlyEntryRank";
import { UserMonthlyEntryRankRepository } from "@/infra/db/postgres/userMonthlyEntryRankRepository";

jest.mock("typeorm", () => ({
  ...jest.requireActual("typeorm"),
  getRepository: jest.fn(),
}));

describe("UserMonthlyEntryRankRepository.findUsersWhoLostPositions", () => {
  const repository = new UserMonthlyEntryRankRepository();
  const now = new Date("2026-11-14T14:00:00Z");

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(now);
    jest.clearAllMocks();
  });

  afterEach(() => jest.useRealTimers());

  test("looks up affected users in a single query and preserves the notification window", async () => {
    const find = jest.fn().mockResolvedValue([
      {
        userId: "notified",
        lastNotifiedRank: 2,
        lastPositionLossNotifiedAt: new Date(now.getTime() - 60_000),
      },
      {
        userId: "different-rank",
        lastNotifiedRank: 4,
        lastPositionLossNotifiedAt: new Date(now.getTime() - 60_000),
      },
    ]);
    const authQuery = {
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([
        { userId: "current", totalEntries: "30" },
        { userId: "notified", totalEntries: "20" },
        { userId: "different-rank", totalEntries: "10" },
        { userId: "unnotified", totalEntries: "5" },
      ]),
    };
    jest.mocked(getRepository).mockImplementation((entity) => {
      if (entity === Authentication) {
        return { createQueryBuilder: jest.fn().mockReturnValue(authQuery) } as any;
      }
      if (entity === UserMonthlyEntryRank) {
        return { find } as any;
      }
      throw new Error("Unexpected repository");
    });

    const result = await repository.findUsersWhoLostPositions({
      userId: "current",
      currentTime: now,
      year: 2026,
      month: 11,
      previousRanks: [
        { userId: "notified", rank: 1 },
        { userId: "different-rank", rank: 2 },
        { userId: "unnotified", rank: 3 },
      ],
    });

    expect(authQuery.getRawMany).toHaveBeenCalledTimes(1);
    expect(find).toHaveBeenCalledTimes(1);
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        userId: Any(["notified", "different-rank", "unnotified"]),
        year: 2026,
        month: 11,
      },
    }));
    expect(result).toEqual([
      { userId: "different-rank", currentPosition: 3, positionsLost: 1 },
      { userId: "unnotified", currentPosition: 4, positionsLost: 1 },
    ]);
  });

  test("skips rank reads when no prior users can have lost a position", async () => {
    await expect(
      repository.findUsersWhoLostPositions({
        userId: "current",
        currentTime: now,
        year: 2026,
        month: 11,
        previousRanks: [],
      })
    ).resolves.toEqual([]);

    expect(getRepository).not.toHaveBeenCalled();
  });
});
