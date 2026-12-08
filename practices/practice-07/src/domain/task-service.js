const priorities = ['low', 'medium', 'high'];

export function validateTaskDraft(draft, categories) {
  const errors = {};
  const title = typeof draft?.title === 'string' ? draft.title.trim() : '';
  if (!title) errors.title = 'Введите название задачи.';
  else if (title.length > 100) errors.title = 'Название не должно превышать 100 символов.';

  const priority = draft?.priority;
  if (!priorities.includes(priority)) errors.priority = 'Выберите корректный приоритет.';

  const rawCategory = draft?.categoryId;
  const categoryId = typeof rawCategory === 'number' ? rawCategory :
    (typeof rawCategory === 'string' && rawCategory.trim() !== '' ? Number(rawCategory) : NaN);
  if (!Number.isInteger(categoryId) || !categories.some(category => category.id === categoryId)) {
    errors.categoryId = 'Выберите существующую категорию.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    value: { title, priority, categoryId },
    errors,
  };
}

export function selectTasks(tasks, filters = {}) {
  const query = typeof filters.q === 'string' ? filters.q.trim().toLocaleLowerCase('ru') : '';
  return tasks.filter(task => {
    if (query && !task.title.toLocaleLowerCase('ru').includes(query)) return false;
    if (filters.completed === 'true' && !task.completed) return false;
    if (filters.completed === 'false' && task.completed) return false;
    if (filters.priority && task.priority !== filters.priority) return false;
    if (filters.categoryId && String(task.categoryId) !== String(filters.categoryId)) return false;
    return true;
  });
}

export function getTaskStats(tasks) {
  const completed = tasks.filter(task => task.completed).length;
  return { total: tasks.length, completed, active: tasks.length - completed };
}

export function addTask(tasks, value, id) {
  if (!Number.isInteger(id) || id <= 0 || tasks.some(task => task.id === id)) {
    throw new Error('Идентификатор должен быть положительным целым числом и быть уникальным.');
  }
  return [...tasks, { id, ...value, completed: false }];
}

export function updateTask(tasks, id, value) {
  return tasks.map(task => task.id === id
    ? { ...task, title: value.title, priority: value.priority, categoryId: value.categoryId }
    : task);
}

export function toggleTask(tasks, id) {
  return tasks.map(task => task.id === id ? { ...task, completed: !task.completed } : task);
}

export function removeTask(tasks, id) {
  return tasks.filter(task => task.id !== id);
}
