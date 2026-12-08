export default function TaskFilters({ filters, categories, onChange }) {
  function update(field, value) {
    onChange(current => ({ ...current, [field]: value }));
  }
  function reset() {
    onChange({ q: '', completed: '', priority: '', categoryId: '' });
  }
  return (
    <section aria-label="Фильтры">
      <h2>Поиск и фильтрация</h2>
      <label>
        Поиск по названию
        <input value={filters.q} onChange={event => update('q', event.target.value)} placeholder="Введите название..." />
      </label>
      <div className="filter-grid">
        <label>
          Статус
          <select value={filters.completed} onChange={event => update('completed', event.target.value)}>
            <option value="">Все задачи</option>
            <option value="false">В работе</option>
            <option value="true">Выполненные</option>
          </select>
        </label>
        <label>
          Приоритет
          <select value={filters.priority} onChange={event => update('priority', event.target.value)}>
            <option value="">Любой</option>
            <option value="low">Низкий</option>
            <option value="medium">Средний</option>
            <option value="high">Высокий</option>
          </select>
        </label>
        <label>
          Категория
          <select value={filters.categoryId} onChange={event => update('categoryId', event.target.value)}>
            <option value="">Все категории</option>
            {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
      </div>
      <button type="button" onClick={reset}>Сбросить фильтры</button>
    </section>
  );
}
