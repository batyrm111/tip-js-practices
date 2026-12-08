const priorityLabels = { low: 'Низкий', medium: 'Средний', high: 'Высокий' };

export default function TaskItem({ task, categoryName, onToggle, onEdit, onDelete }) {
  return (
    <li className={task.completed ? 'task completed' : 'task'}>
      <div>
        <strong>{task.title}</strong>
        <p className="task-meta">
          Категория: {categoryName} · Приоритет: {priorityLabels[task.priority]}
          · Статус: {task.completed ? 'Выполнена' : 'В работе'}
        </p>
      </div>
      <div className="actions">
        <button type="button" onClick={() => onToggle(task.id)}>
          {task.completed ? 'Вернуть в работу' : 'Выполнить'}
        </button>
        <button type="button" onClick={() => onEdit(task.id)}>Редактировать</button>
        <button type="button" onClick={() => onDelete(task.id)}>Удалить</button>
      </div>
    </li>
  );
}
