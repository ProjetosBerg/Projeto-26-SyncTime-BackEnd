import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSessionInboxNotificationIndexes1792800001000 implements MigrationInterface {
  name = "AddSessionInboxNotificationIndexes1792800001000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_authentication_active_user_session_created"
       ON "authentication" ("userId", "sessionId", "createdAt") WHERE "logoutAt" IS NULL`
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_authentication_user_login"
       ON "authentication" ("userId", "loginAt")`
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_authentication_login"
       ON "authentication" ("loginAt")`
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_monthly_entry_rank_period_total"
       ON "user_monthly_entry_rank" ("year", "month", "totalEntries")`
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_notifications_user_created"
       ON "notifications" ("user_id", "created_at")`
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_notifications_user_new"
       ON "notifications" ("user_id") WHERE "isNew" = true`
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_routines_user_updated"
       ON "routines" ("user_id", "updated_at")`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_routines_user_updated"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_notifications_user_new"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_notifications_user_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_monthly_entry_rank_period_total"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_authentication_login"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_authentication_user_login"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_authentication_active_user_session_created"`
    );
  }
}
