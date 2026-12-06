import { ApiError } from "./api-client.js";
import { validateTaskDraft } from "./form-validation.js";

export function messageForError(error) {
  if (!(error instanceof ApiError)) return "Не удалось выполнить операцию.";
  if (error.kind === "timeout") return "Сервер не ответил вовремя. Попробуйте ещё раз.";
  if (error.kind === "network") return "Нет соединения с учебным API. Проверьте, запущен ли npm start.";
  if (error.kind === "invalid-response") return "Сервер вернул ответ неожиданного формата.";
  if (error.kind === "http" && error.status === 404) return "Запись уже отсутствует на сервере. Обновите список.";
  if (error.kind === "http") return error.message || `Сервер вернул ошибку ${error.status}.`;
  return "Не удалось выполнить операцию.";
}

export function createAppController({ api, view, validateDraft = validateTaskDraft } = {}) {
  const requiredApi = ["loadInitialData", "getTasks", "createTask", "updateTask", "setTaskCompleted", "deleteTask", "resetDemoData"];
  if (!api || requiredApi.some((name) => typeof api[name] !== "function")
      || !view || ["setListState", "setTasks", "setCategories", "setTotal", "setFormTask", "showFormErrors", "setMutationPending", "notify"].some((name) => typeof view[name] !== "function")
      || typeof validateDraft !== "function") throw new TypeError("Неверные зависимости контроллера.");

  let tasks = [];
  let categories = [];
  let filters = {};
  let editingId = null;
  let categoriesLoaded = false;
  let loadController = null;
  let loadVersion = 0;
  let destroyed = false;

  function currentTask(id) { return tasks.find((task) => task.id === id); }
  function isCurrent(version) { return !destroyed && version === loadVersion; }
  function setList(tasksValue, meta) {
    tasks = tasksValue;
    view.setTasks(tasks, categories);
    view.setTotal(meta?.total ?? tasks.length);
    view.setListState(tasks.length ? "ready" : "empty");
  }

  async function load({ initial = false } = {}) {
    loadController?.abort();
    const controller = new AbortController();
    loadController = controller;
    const version = ++loadVersion;
    view.setListState("loading");
    try {
      if (initial || !categoriesLoaded) {
        const result = await api.loadInitialData(filters, { signal: controller.signal });
        if (!isCurrent(version)) return;
        categories = result.categories;
        categoriesLoaded = true;
        view.setCategories(categories);
        setList(result.tasks, result.meta);
      } else {
        const result = await api.getTasks(filters, { signal: controller.signal });
        if (!isCurrent(version)) return;
        setList(result.tasks, result.meta);
      }
    } catch (error) {
      if (!isCurrent(version) || error?.kind === "aborted" || controller.signal.aborted) return;
      view.setListState("error", messageForError(error));
    }
  }

  async function start(initialFilters = {}) {
    filters = { ...initialFilters };
    return load({ initial: true });
  }
  async function applyFilters(nextFilters = {}) {
    filters = { ...nextFilters };
    return load({ initial: !categoriesLoaded });
  }
  async function refresh() { return load({ initial: !categoriesLoaded }); }

  async function mutate(action, successMessage) {
    view.setMutationPending(true);
    view.notify("");
    try {
      await action();
      editingId = null;
      view.setFormTask(null);
      view.showFormErrors({});
      await load({ initial: !categoriesLoaded });
      view.notify(successMessage, "success");
    } catch (error) {
      if (error?.kind !== "aborted") view.notify(messageForError(error), "error");
    } finally {
      view.setMutationPending(false);
    }
  }

  async function submit(draft) {
    const result = validateDraft(draft, categories);
    view.showFormErrors(result.errors);
    if (!result.valid) return;
    if (editingId === null) {
      await mutate(() => api.createTask(result.value), "Задача успешно добавлена.");
    } else {
      const id = editingId;
      await mutate(() => api.updateTask(id, result.value), "Изменения сохранены.");
    }
  }
  function beginEdit(id) {
    const task = currentTask(id);
    if (!task) return;
    editingId = id;
    view.setFormTask(task);
    view.showFormErrors({});
  }
  function cancelEdit() {
    editingId = null;
    view.setFormTask(null);
    view.showFormErrors({});
  }
  async function toggleTask(id) {
    const task = currentTask(id);
    if (!task) return;
    await mutate(() => api.setTaskCompleted(id, !task.completed), "Статус задачи обновлён.");
  }
  async function deleteTask(id) {
    if (!currentTask(id)) return;
    await mutate(() => api.deleteTask(id), "Задача удалена.");
  }
  async function resetData() {
    await mutate(() => api.resetDemoData(), "Исходные данные восстановлены.");
  }
  function destroy() {
    destroyed = true;
    loadVersion += 1;
    loadController?.abort();
  }
  return { start, applyFilters, refresh, submit, beginEdit, cancelEdit, toggleTask, deleteTask, resetData, destroy };
}
