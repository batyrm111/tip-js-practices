import { useMemo, useState } from 'react';
import { tasks as initialTasks, categories } from './data.js';
import { createInitialFilters } from './variant.js';
import {
  addTask, getTaskStats, removeTask, selectTasks, toggleTask,
  updateTask, validateTaskDraft,
} from './domain/task-service.js';
import TaskForm from './components/TaskForm.jsx';
import TaskFilters from './components/TaskFilters.jsx';
import TaskList from './components/TaskList.jsx';
import TaskStats from './components/TaskStats.jsx';

export default function App() {
  const [tasks, setTasks] = useState(() => initialTasks.map(task => ({ ...task })));
  const [filters, setFilters] = useState(createInitialFilters);
  const [editingId, setEditingId] = useState(null);

  const visibleTasks = useMemo(() => selectTasks(tasks, filters), [tasks, filters]);
  const stats = useMemo(() => getTaskStats(tasks), [tasks]);
  const editingTask = tasks.find(task => task.id === editingId) ?? null;

  function saveTask(draft) {
    const result = validateTaskDraft(draft, categories);
    if (!result.valid) return { errors: result.errors };

    if (editingId !== null) {
      setTasks(current => updateTask(current, editingId, result.value));
      setEditingId(null);
    } else {
      const nextId = tasks.reduce((max, task) => Math.max(max, task.id), 0) + 1;
      setTasks(current => addTask(current, result.value, nextId));
    }
    return { errors: {} };
  }

  function deleteTask(id) {
    const task = tasks.find(item => item.id === id);
    if (task && window.confirm(`Удалить задачу «${task.title}»?`)) {
      setTasks(current => removeTask(current, id));
      if (editingId === id) setEditingId(null);
    }
  }

  return (
    <main>
      <header className="page-header">
        <p className="eyebrow">Практическая работа №7 · React</p>
        <h1>Менеджер задач</h1>
        <p>Создавайте задачи, меняйте их статус и управляйте списком с помощью фильтров.</p>
      </header>
      <TaskStats stats={stats} />
      <TaskFilters filters={filters} categories={categories} onChange={setFilters} />
      <TaskForm key={editingId ?? 'new'} categories={categories} initialTask={editingTask}
        onSave={saveTask} onCancel={() => setEditingId(null)} />
      <TaskList tasks={visibleTasks} categories={categories}
        onToggle={id => setTasks(current => toggleTask(current, id))}
        onEdit={setEditingId} onDelete={deleteTask} />
      <footer>Индивидуальный вариант №8 · Данные хранятся в памяти браузера.</footer>
    </main>
  );
}
