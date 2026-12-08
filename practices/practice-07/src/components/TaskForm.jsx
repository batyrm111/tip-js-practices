import { useEffect, useState } from 'react';

const emptyDraft = { title: '', priority: 'medium', categoryId: '' };

export default function TaskForm({ categories, initialTask = null, onSave, onCancel }) {
  const [draft, setDraft] = useState(emptyDraft);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setDraft(initialTask
      ? { title: initialTask.title, priority: initialTask.priority, categoryId: String(initialTask.categoryId) }
      : emptyDraft);
    setErrors({});
  }, [initialTask]);

  function change(field, value) {
    setDraft(current => ({ ...current, [field]: value }));
    setErrors(current => ({ ...current, [field]: '' }));
  }

  function submit(event) {
    event.preventDefault();
    const result = onSave(draft);
    if (result?.errors) setErrors(result.errors);
  }

  return (
    <section aria-label="Форма задачи">
      <h2>{initialTask ? 'Редактирование задачи' : 'Новая задача'}</h2>
      <form onSubmit={submit} noValidate>
        <label>
          Название
          <input value={draft.title} maxLength={120} onChange={event => change('title', event.target.value)} />
        </label>
        {errors.title && <p className="error" role="alert">{errors.title}</p>}
        <label>
          Приоритет
          <select value={draft.priority} onChange={event => change('priority', event.target.value)}>
            <option value="low">Низкий</option>
            <option value="medium">Средний</option>
            <option value="high">Высокий</option>
          </select>
        </label>
        {errors.priority && <p className="error" role="alert">{errors.priority}</p>}
        <label>
          Категория
          <select value={draft.categoryId} onChange={event => change('categoryId', event.target.value)}>
            <option value="">Выберите категорию</option>
            {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        {errors.categoryId && <p className="error" role="alert">{errors.categoryId}</p>}
        <div className="actions">
          <button type="submit">{initialTask ? 'Сохранить изменения' : 'Добавить задачу'}</button>
          {initialTask && <button type="button" onClick={onCancel}>Отмена</button>}
        </div>
      </form>
    </section>
  );
}
