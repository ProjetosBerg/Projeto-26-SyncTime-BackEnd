import { getManager } from "typeorm";
import { CustomFieldModel } from "@/domain/entities/mongo/CustomFieldsSchema";
import {
  InboxRepositoryProtocol,
  InboxSourceItem,
} from "./interfaces/inboxRepositoryProtocol";

const RECENT_POSTGRES_ITEMS = `
  (SELECT id, activity AS title, updated_at, 'note' AS type,
          category_id AS "categoryId", routine_id AS "routineId", 1 AS source_order
   FROM notes WHERE user_id = $1
   ORDER BY updated_at DESC, id ASC LIMIT $2)
  UNION ALL
  (SELECT id, name AS title, updated_at, 'category' AS type,
          NULL, NULL, 2
   FROM categories WHERE user_id = $1
   ORDER BY updated_at DESC, id ASC LIMIT $2)
  UNION ALL
  (SELECT id, title, updated_at, 'monthly_record' AS type,
          category_id, NULL, 3
   FROM monthly_records WHERE user_id = $1
   ORDER BY updated_at DESC, id ASC LIMIT $2)
  UNION ALL
  (SELECT id, type AS title, updated_at, 'routine' AS type,
          NULL, NULL, 4
   FROM routines WHERE user_id = $1
   ORDER BY updated_at DESC, id ASC LIMIT $2)
  ORDER BY source_order, updated_at DESC, id ASC
`;

export class InboxRepository implements InboxRepositoryProtocol {
  async findRecent(
    userId: string,
    limitPerSource: number
  ): Promise<InboxSourceItem[]> {
    const [postgresItems, customFields] = await Promise.all([
      getManager().query<InboxSourceItem[]>(RECENT_POSTGRES_ITEMS, [
        userId,
        limitPerSource,
      ]),
      CustomFieldModel.find({ user_id: userId })
        .select({ id: 1, label: 1, updated_at: 1, _id: 0 })
        .sort({ updated_at: -1 })
        .limit(limitPerSource)
        .lean()
        .exec(),
    ]);

    return [
      ...postgresItems,
      ...customFields.map(
        (field): InboxSourceItem => ({
          id: String(field.id),
          title: field.label,
          updated_at: field.updated_at,
          type: "Custom_fields",
        })
      ),
    ];
  }
}
