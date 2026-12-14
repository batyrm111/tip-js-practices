import { notImplemented } from './errors.js';
import { buildListTasksQuery, buildUpdateTaskQuery, taskColumns } from './query-builders.js';

const noFilters = { completed: null, priority: null, categoryId: null, q: '' };

export function createPostgresStore(pool) {
  if (!pool || typeof pool.query !== 'function') throw new TypeError('Требуется пул PostgreSQL.');

  return {
    async ping() {
      const result = await pool.query('SELECT 1 AS ok');
      return result.rows[0]?.ok === 1;
    },

    async listCategories() {
      const result = await pool.query('SELECT id, name FROM public.categories ORDER BY id');
      return result.rows;
    },

    async listTasks(filters = noFilters) {
      const query = buildListTasksQuery(filters);
      const result = await pool.query(query);
      return result.rows;
    },

    async getTask(id) {
      // TODO: параметризованный SELECT по id; вернуть строку или null.
      // Использовать taskColumns и не подставлять id в SQL-строку.
      const result = await pool.query(`SELECT ${taskColumns} FROM public.tasks WHERE id = $1`, [id]);\n      return result.rows[0] ?? null;
    },

    async createTask(value) {
      // TODO: INSERT title, priority, category_id; completed назначает БД.
      // Использовать $1–$3 и RETURNING taskColumns. Вернуть созданную строку.
      const result = await pool.query(`INSERT INTO public.tasks (title, priority, category_id) VALUES ($1, $2, $3) RETURNING ${taskColumns}`, [value.title, value.priority, value.categoryId]);\n      return result.rows[0];
    },

    async updateTask(id, changes) {
      // TODO: выполнить buildUpdateTaskQuery(id, changes), вернуть строку
      // RETURNING либо null, если запись уже удалена.
      const result = await pool.query(buildUpdateTaskQuery(id, changes));\n      return result.rows[0] ?? null;
    },

    async deleteTask(id) {
      // TODO: DELETE ... WHERE id = $1; вернуть result.rowCount === 1.
      const result = await pool.query('DELETE FROM public.tasks WHERE id = $1', [id]);\n      return result.rowCount === 1;
    },

    async reset() {
      // TODO: получить ОДИН client через pool.connect(). На нём выполнить
      // BEGIN; DELETE tasks; DELETE categories; загрузить исходные категории
      // и 12 задач из sql/02_seed.sql; синхронизировать обе sequence; COMMIT.
      // При любой ошибке выполнить ROLLBACK и пробросить ошибку, а в finally
      // всегда вызвать client.release(). Вернуть { reset: true, total: 12 }.
      const client = await pool.connect();
      const categories = [[1,'Учёба'],[2,'Проект'],[3,'Организация']];
      const tasks = [[1,'Изучить функции',true,'medium',1],[4,'Подготовить модель задач',false,'high',2],[7,'Проверить методы массивов',false,'low',1],[10,'Оформить README',true,'medium',3],[13,'Разобрать Promise',false,'high',1],[16,'Проверить учебный API',true,'high',2],[19,'Описать контракт запросов',false,'medium',3],[22,'Подготовить демонстрацию',false,'low',2],[25,'Исправить обработку ошибок',true,'high',2],[28,'Добавить фильтры API',false,'medium',2],[31,'Сверить отчёт',true,'low',3],[34,'Провести рефакторинг клиента',false,'high',2]];
      try {
        await client.query('BEGIN'); await client.query('DELETE FROM public.tasks'); await client.query('DELETE FROM public.categories');
        for (const row of categories) await client.query('INSERT INTO public.categories (id,name) VALUES ($1,$2)',row);
        for (const row of tasks) await client.query('INSERT INTO public.tasks (id,title,completed,priority,category_id) VALUES ($1,$2,$3,$4,$5)',row);
        await client.query(`SELECT setval(pg_get_serial_sequence('public.categories','id'), (SELECT max(id) FROM public.categories), true)`);
        await client.query(`SELECT setval(pg_get_serial_sequence('public.tasks','id'), (SELECT max(id) FROM public.tasks), true)`);
        await client.query('COMMIT'); return {reset:true,total:tasks.length};
      } catch(error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
    },
  };
}
