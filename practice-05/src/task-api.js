import { ApiError } from "./api-client.js";

const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);
const ALLOWED_FILTERS = new Set(["completed", "priority", "categoryId", "q"]);

function invalidResponse(message) {
  return new ApiError(message, { kind: "invalid-response" });
}

function isPositiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isTask(value) {
  return Boolean(
    value
    && typeof value === "object"
    && !Array.isArray(value)
    && isPositiveSafeInteger(value.id)
    && typeof value.title === "string"
    && value.title.trim().length >= 1
    && value.title.trim().length <= 100
    && typeof value.completed === "boolean"
    && ALLOWED_PRIORITIES.has(value.priority)
    && isPositiveSafeInteger(value.categoryId),
  );
}

function isCategory(value) {
  return Boolean(
    value
    && typeof value === "object"
    && !Array.isArray(value)
    && isPositiveSafeInteger(value.id)
    && typeof value.name === "string"
    && value.name.trim().length >= 1
    && value.name.trim().length <= 100,
  );
}

function normalizeFilters(filters = {}) {
  if (!filters || typeof filters !== "object" || Array.isArray(filters)) {
    throw new TypeError("Фильтры должны быть объектом");
  }
  const normalized = {};
  for (const [key, value] of Object.entries(filters)) {
    if (!ALLOWED_FILTERS.has(key)) {
      throw new TypeError(`Неизвестный фильтр: ${key}`);
    }
    if (key === "completed") {
      if (typeof value !== "boolean") throw new TypeError("completed должен быть boolean");
      normalized.completed = value;
    } else if (key === "priority") {
      if (!ALLOWED_PRIORITIES.has(value)) throw new TypeError("Недопустимый priority");
      normalized.priority = value;
    } else if (key === "categoryId") {
      if (!isPositiveSafeInteger(value)) throw new TypeError("categoryId должен быть положительным целым числом");
      normalized.categoryId = value;
    } else if (key === "q") {
      if (typeof value !== "string" || value.trim().length > 100) {
        throw new TypeError("q должен быть строкой длиной не более 100 символов");
      }
      normalized.q = value.trim();
    }
  }
  return normalized;
}

function validateTaskCollection(payload) {
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.data)
      || !payload.meta || !Number.isSafeInteger(payload.meta.total)
      || payload.meta.total < 0 || payload.meta.total !== payload.data.length
      || !payload.meta.filters || typeof payload.meta.filters !== "object"
      || Array.isArray(payload.meta.filters)) {
    throw invalidResponse("Ответ со списком задач не соответствует контракту API");
  }
  const ids = new Set();
  for (const task of payload.data) {
    if (!isTask(task) || ids.has(task.id)) {
      throw invalidResponse("Ответ содержит некорректную задачу или повторяющийся id");
    }
    ids.add(task.id);
  }
  return { tasks: payload.data, meta: payload.meta };
}

function validateCategories(payload) {
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.data)
      || !payload.meta || payload.meta.total !== payload.data.length) {
    throw invalidResponse("Ответ с категориями не соответствует контракту API");
  }
  const ids = new Set();
  for (const category of payload.data) {
    if (!isCategory(category) || ids.has(category.id)) {
      throw invalidResponse("Ответ содержит некорректную категорию или повторяющийся id");
    }
    ids.add(category.id);
  }
  return payload.data;
}

export function createTaskApi(client) {
  if (!client || typeof client.requestJson !== "function") {
    throw new TypeError("Ожидается клиент с методом requestJson");
  }

  async function getTasks(filters = {}) {
    const query = normalizeFilters(filters);
    const payload = await client.requestJson("/tasks", { query });
    return validateTaskCollection(payload);
  }

  async function getTaskById(id) {
    if (!isPositiveSafeInteger(id)) {
      throw new TypeError("id должен быть положительным безопасным целым числом");
    }
    const payload = await client.requestJson(`/tasks/${id}`);
    if (!payload || typeof payload !== "object" || !isTask(payload.data)) {
      throw invalidResponse("Ответ с задачей не соответствует контракту API");
    }
    return payload.data;
  }

  async function getCategories() {
    const payload = await client.requestJson("/categories");
    return validateCategories(payload);
  }

  async function loadInitialData(filters = {}) {
    const [taskResult, categories] = await Promise.all([
      getTasks(filters),
      getCategories(),
    ]);
    return {
      tasks: taskResult.tasks,
      categories,
      meta: taskResult.meta,
    };
  }

  return { getTasks, getTaskById, getCategories, loadInitialData };
}
