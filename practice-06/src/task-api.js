import { ApiError } from "./api-client.js";

const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);
const ALLOWED_FILTERS = new Set(["completed", "priority", "categoryId", "q"]);
function invalidResponse(message) { return new ApiError(message, { kind: "invalid-response" }); }
function isPositiveSafeInteger(value) { return Number.isSafeInteger(value) && value > 0; }

export function isTask(value) {
  return Boolean(value && typeof value === "object" && isPositiveSafeInteger(value.id)
    && typeof value.title === "string" && value.title.trim().length >= 1 && value.title.trim().length <= 100
    && typeof value.completed === "boolean" && ALLOWED_PRIORITIES.has(value.priority)
    && isPositiveSafeInteger(value.categoryId));
}
export function isCategory(value) {
  return Boolean(value && typeof value === "object" && isPositiveSafeInteger(value.id)
    && typeof value.name === "string" && value.name.trim().length >= 1 && value.name.trim().length <= 100);
}
function requireTask(payload) {
  if (!payload || !isTask(payload.data)) throw invalidResponse("Ответ API не содержит корректную задачу.");
  return payload.data;
}
function requireCategories(payload) {
  if (!payload || !Array.isArray(payload.data) || !payload.data.every(isCategory)) throw invalidResponse("Ответ API содержит некорректные категории.");
  return payload.data;
}
function normalizeId(id) {
  if (!isPositiveSafeInteger(id)) throw new TypeError("id должен быть положительным целым числом.");
  return id;
}
export function createTaskApi(client) {
  if (!client || typeof client.requestJson !== "function") throw new TypeError("Нужен HTTP-клиент с requestJson.");
  async function getTasks(filters = {}, { signal } = {}) {
    if (!filters || typeof filters !== "object" || Array.isArray(filters)) throw new TypeError("filters должен быть объектом.");
    const query = {};
    for (const [key, value] of Object.entries(filters)) {
      if (!ALLOWED_FILTERS.has(key)) throw new TypeError(`Неизвестный фильтр: ${key}`);
      if (key === "completed" && typeof value !== "boolean") throw new TypeError("completed должен быть boolean.");
      if (key === "priority" && !ALLOWED_PRIORITIES.has(value)) throw new TypeError("Недопустимый priority.");
      if (key === "categoryId" && !isPositiveSafeInteger(value)) throw new TypeError("categoryId должен быть положительным целым числом.");
      if (key === "q" && (typeof value !== "string" || value.trim().length > 100)) throw new TypeError("q должен содержать не более 100 символов.");
      if (key === "q") { if (value.trim()) query.q = value.trim(); }
      else query[key] = value;
    }
    const payload = await client.requestJson("/tasks", { query, signal });
    if (!payload || !Array.isArray(payload.data) || !payload.data.every(isTask)
      || !payload.meta || !Number.isSafeInteger(payload.meta.total) || payload.meta.total < 0) {
      throw invalidResponse("Ответ списка задач имеет неверную структуру.");
    }
    return { tasks: payload.data, meta: payload.meta };
  }
  async function getCategories({ signal } = {}) {
    const payload = await client.requestJson("/categories", { signal });
    return requireCategories(payload);
  }
  async function loadInitialData(filters = {}, { signal } = {}) {
    const [taskResult, categories] = await Promise.all([getTasks(filters, { signal }), getCategories({ signal })]);
    return { tasks: taskResult.tasks, categories, meta: taskResult.meta };
  }
  async function getTaskById(id, { signal } = {}) {
    return requireTask(await client.requestJson(`/tasks/${normalizeId(id)}`, { signal }));
  }
  async function createTask(draft, { signal } = {}) {
    return requireTask(await client.requestJson("/tasks", { method: "POST", body: draft, signal }));
  }
  async function updateTask(id, changes, { signal } = {}) {
    return requireTask(await client.requestJson(`/tasks/${normalizeId(id)}`, { method: "PATCH", body: changes, signal }));
  }
  async function setTaskCompleted(id, value, { signal } = {}) {
    if (typeof value !== "boolean") throw new TypeError("completed должен быть boolean.");
    return requireTask(await client.requestJson(`/tasks/${normalizeId(id)}`, { method: "PATCH", body: { completed: value }, signal }));
  }
  async function deleteTask(id, { signal } = {}) {
    const result = await client.requestJson(`/tasks/${normalizeId(id)}`, { method: "DELETE", signal });
    if (result !== null) throw invalidResponse("DELETE должен вернуть пустой ответ 204.");
    return null;
  }
  async function resetDemoData({ signal } = {}) {
    const payload = await client.requestJson("/debug/reset", { method: "POST", signal });
    if (!payload?.data || payload.data.reset !== true || !Number.isSafeInteger(payload.data.total)) {
      throw invalidResponse("Ответ сброса данных имеет неверную структуру.");
    }
    return payload.data;
  }
  return { getTasks, getTaskById, getCategories, loadInitialData, createTask, updateTask, setTaskCompleted, deleteTask, resetDemoData };
}
