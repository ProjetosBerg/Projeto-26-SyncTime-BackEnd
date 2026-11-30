import { GetInboxUserUseCase } from "@/data/usecases/users/getInboxUserUseCase";
import { InboxRepository } from "@/infra/db/inboxRepository";

export const makeGetInboxUserUseCaseFactory = () => {
  return new GetInboxUserUseCase(new InboxRepository());
};
