import { ApiError } from './errors.js';

const PRIORITIES = new Set(['low', 'medium', 'high']);
const ALLOWED_FIELDS = new Set(['title', 'priority', 'categoryId', 'completed']);

export function validateTaskInput(value, { partial = false, categoryIds } = {}) {
  const details = Object.create(null);
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Тело запроса должно быть объектом.', { body: 'Ожидается JSON-объект.' });
  }

  for (const key of Object.keys(value)) {
    if (key === 'id' || !ALLOWED_FIELDS.has(key)) {
      details[key] = 'Поле запрещено или неизвестно.';
    }
  }

  const result = {};
  if (!partial || Object.hasOwn(value, 'title')) {
    if (typeof value.title !== 'string' || value.title.trim().length < 1 || value.title.trim().length > 100) {
      details.title = 'Название должно содержать от 1 до 100 символов.';
    } else result.title = value.title.trim();
  }
  if (!partial || Object.hasOwn(value, 'priority')) {
    if (!PRIORITIES.has(value.priority)) details.priority = 'Приоритет должен быть low, medium или high.';
    else result.priority = value.priority;
  }
  if (!partial || Object.hasOwn(value, 'categoryId')) {
    if (!Number.isSafeInteger(value.categoryId) || value.categoryId <= 0 || !categoryIds?.has(value.categoryId)) {
      details.categoryId = 'Укажите существующий положительный id категории.';
    } else result.categoryId = value.categoryId;
  }
  if (Object.hasOwn(value, 'completed')) {
    if (typeof value.completed !== 'boolean') details.completed = 'completed должен быть boolean.';
    else result.completed = value.completed;
  }
  if (partial && Object.keys(result).length === 0 && Object.keys(details).length === 0) {
    details.body = 'Передайте хотя бы одно разрешённое поле.';
  }
  if (Object.keys(details).length) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Данные задачи не прошли проверку.', { ...details });
  }
  return result;
}
