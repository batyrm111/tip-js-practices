const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);

export function validateTaskDraft(draft, tasks, editingId = null) {
  const errors = {};
  let id;

  if (editingId === null) {
    if (typeof draft?.id === "string" && draft.id.trim() === "") {
      errors.id = "Укажите идентификатор задачи.";
    } else {
      id = Number(draft?.id);
      if (!Number.isSafeInteger(id) || id <= 0) {
        errors.id = "Идентификатор должен быть положительным целым числом.";
      } else if (tasks.some((task) => task.id === id)) {
        errors.id = "Задача с таким идентификатором уже существует.";
      }
    }
  } else {
    id = editingId;
    if (!Number.isSafeInteger(editingId) || editingId <= 0 || !tasks.some((task) => task.id === editingId)) {
      errors.id = "Редактируемая задача не найдена.";
    }
  }

  if (typeof draft?.title !== "string") {
    errors.title = "Введите название задачи.";
  } else {
    const title = draft.title.trim();
    if (title.length < 1 || title.length > 100) {
      errors.title = "Название должно содержать от 1 до 100 символов.";
    }
  }

  if (!ALLOWED_PRIORITIES.has(draft?.priority)) {
    errors.priority = "Выберите допустимый приоритет.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { id, title: draft.title.trim(), priority: draft.priority },
  };
}
