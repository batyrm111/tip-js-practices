const PRIORITIES = ["low", "medium", "high"];

function validId(id) {
  return Number.isSafeInteger(id) && id > 0;
}

function validTitle(title) {
  return typeof title === "string" && title.trim().length >= 1 && title.trim().length <= 100;
}

function failure(error) {
  return { ok: false, error };
}

export function createTask(id, title, priority = "medium") {
  if (!validId(id)) return failure("Идентификатор должен быть положительным безопасным целым числом.");
  if (!validTitle(title)) return failure("Название должно содержать от 1 до 100 символов.");
  if (!PRIORITIES.includes(priority)) return failure("Недопустимый приоритет задачи.");
  return {
    ok: true,
    task: { id, title: title.trim(), completed: false, priority },
  };
}

export function findTaskById(tasks, id) {
  return tasks.find((task) => task.id === id);
}

export function getPendingTasks(tasks) {
  return tasks.filter((task) => !task.completed);
}

export function getTaskTitles(tasks) {
  return tasks.map((task) => task.title);
}

export function getTaskStats(tasks) {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const pending = total - completed;
  return { total, completed, pending, progress: total === 0 ? 0 : completed / total * 100 };
}

export function addTask(tasks, id, title, priority = "medium") {
  if (!Array.isArray(tasks)) return failure("Список задач должен быть массивом.");
  if (findTaskById(tasks, id)) return failure("Задача с таким идентификатором уже существует.");
  const result = createTask(id, title, priority);
  if (!result.ok) return result;
  return { ok: true, tasks: [...tasks, result.task] };
}

export function setTaskCompleted(tasks, id, completed) {
  if (!validId(id)) return failure("Некорректный идентификатор задачи.");
  if (typeof completed !== "boolean") return failure("Статус должен иметь логическое значение.");
  const index = tasks.findIndex((task) => task.id === id);
  if (index < 0) return failure("Задача не найдена.");
  return {
    ok: true,
    tasks: tasks.map((task, i) => i === index ? { ...task, completed } : task),
  };
}

export function renameTask(tasks, id, title) {
  if (!validId(id)) return failure("Некорректный идентификатор задачи.");
  if (!validTitle(title)) return failure("Название должно содержать от 1 до 100 символов.");
  const index = tasks.findIndex((task) => task.id === id);
  if (index < 0) return failure("Задача не найдена.");
  return {
    ok: true,
    tasks: tasks.map((task, i) => i === index ? { ...task, title: title.trim() } : task),
  };
}

export function removeTask(tasks, id) {
  if (!validId(id)) return failure("Некорректный идентификатор задачи.");
  const index = tasks.findIndex((task) => task.id === id);
  if (index < 0) return failure("Задача не найдена.");
  return { ok: true, tasks: tasks.filter((task) => task.id !== id) };
}

export function updateTask(tasks, id, title, priority) {
  if (!validId(id)) return failure("Некорректный идентификатор задачи.");
  const index = tasks.findIndex((task) => task.id === id);
  if (index < 0) return failure("Задача не найдена.");
  if (!validTitle(title)) return failure("Название должно содержать от 1 до 100 символов.");
  if (!PRIORITIES.includes(priority)) return failure("Недопустимый приоритет задачи.");
  return {
    ok: true,
    tasks: tasks.map((task, i) => i === index
      ? { ...task, title: title.trim(), priority }
      : task),
  };
}
