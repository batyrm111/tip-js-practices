import { ApiError } from './errors.js';

// Принимается только каноническая запись положительного безопасного целого.
export function parsePositiveId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

export function parseFilters(searchParams) {
  const allowed = new Set(['completed', 'priority', 'categoryId', 'q']);
  const values = Object.fromEntries([...allowed].map(key => [key, searchParams.getAll(key)]));

  for (const key of searchParams.keys()) {
    if (!allowed.has(key)) {
      throw new ApiError(400, 'INVALID_QUERY', `Неизвестный параметр: ${key}.`);
    }
  }
  for (const key of allowed) {
    if (values[key].length > 1) {
      throw new ApiError(400, 'INVALID_QUERY', `Параметр ${key} нельзя указывать повторно.`);
    }
  }

  const completedRaw = values.completed[0];
  let completed = null;
  if (completedRaw !== undefined) {
    if (completedRaw !== 'true' && completedRaw !== 'false') {
      throw new ApiError(400, 'INVALID_QUERY', 'Параметр completed должен быть true или false.');
    }
    completed = completedRaw === 'true';
  }

  const priorityRaw = values.priority[0];
  let priority = null;
  if (priorityRaw !== undefined) {
    if (!['low', 'medium', 'high'].includes(priorityRaw)) {
      throw new ApiError(400, 'INVALID_QUERY', 'Недопустимое значение priority.');
    }
    priority = priorityRaw;
  }

  const categoryRaw = values.categoryId[0];
  let categoryId = null;
  if (categoryRaw !== undefined) {
    categoryId = parsePositiveId(categoryRaw);
    if (categoryId === null) {
      throw new ApiError(400, 'INVALID_QUERY', 'categoryId должен быть положительным целым числом.');
    }
  }

  const q = (values.q[0] ?? '').trim();
  if (q.length > 100) {
    throw new ApiError(400, 'INVALID_QUERY', 'Параметр q не должен превышать 100 символов.');
  }

  return { completed, priority, categoryId, q };
}
