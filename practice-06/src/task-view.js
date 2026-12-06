const PRIORITY_LABELS = Object.freeze({ low: "Низкий", medium: "Средний", high: "Высокий" });

function actionButton(action, label, className = "button-secondary") {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.action = action;
  button.className = className;
  const span = document.createElement("span");
  span.className = "action-label";
  span.textContent = label;
  button.append(span);
  return button;
}

export function createTaskElement(task, category) {
  const item = document.createElement("li");
  item.className = `task-card${task.completed ? " is-completed" : ""}`;
  item.dataset.taskId = String(task.id);

  const content = document.createElement("div");
  content.className = "task-content";
  const heading = document.createElement("h3");
  heading.className = "task-title";
  heading.textContent = task.title;
  const meta = document.createElement("p");
  meta.className = "task-meta";
  const categoryNode = document.createElement("span");
  categoryNode.className = "task-category";
  categoryNode.textContent = category?.name ?? "Без категории";
  const priority = document.createElement("span");
  priority.className = "task-priority";
  priority.textContent = `Приоритет: ${PRIORITY_LABELS[task.priority] ?? task.priority}`;
  const status = document.createElement("span");
  status.className = "task-status";
  status.textContent = task.completed ? "Выполнена" : "В работе";
  meta.append(categoryNode, document.createTextNode(" · "), priority, document.createTextNode(" · "), status);
  content.append(heading, meta);

  const actions = document.createElement("div");
  actions.className = "task-actions";
  actions.append(
    actionButton("toggle", task.completed ? "Вернуть в работу" : "Выполнить"),
    actionButton("edit", "Изменить"),
    actionButton("delete", "Удалить"),
  );
  item.append(content, actions);
  return item;
}

export function renderTaskList(list, tasks, categories) {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const fragment = document.createDocumentFragment();
  for (const task of tasks) fragment.append(createTaskElement(task, byId.get(task.categoryId)));
  list.replaceChildren(fragment);
}
