import type { NotificationDelivery, NotificationDeliveryDao } from "../../database/dao/notificationDeliveryDao";

export function createTelegramQuestionProgress(delivery: NotificationDelivery, deliveries: NotificationDeliveryDao, chatId: string) {
  const stored = delivery.refs.telegramQuestionProgress;
  const progress = typeof stored === "object" && stored !== null ? stored as { chatId?: unknown; questionKeys?: unknown } : {};
  const sentKeys = progress.chatId === chatId && Array.isArray(progress.questionKeys) ? progress.questionKeys.filter((key): key is string => typeof key === "string") : [];
  return { sentKeys, record: async (questionKey: string) => {
    const questionKeys = [...sentKeys, questionKey];
    await deliveries.saveTelegramQuestionProgress({ id: delivery.id, chatId, questionKeys });
    sentKeys.push(questionKey);
  } };
}
