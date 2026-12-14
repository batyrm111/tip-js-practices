-- Q1: Все задачи вместе с названием категории.
SELECT t.id, t.title, t.completed, t.priority, c.name AS category_name
FROM public.tasks t
JOIN public.categories c ON c.id = t.category_id
ORDER BY t.id;

-- Q2: Незавершённые задачи высокого приоритета в категории 2.
SELECT id, title, completed, priority, category_id
FROM public.tasks
WHERE completed = false AND priority = 'high' AND category_id = 2
ORDER BY id;

-- Q3: Названия, содержащие ПРОВЕР, без учёта регистра.
SELECT id, title
FROM public.tasks
WHERE title ILIKE '%ПРОВЕР%'
ORDER BY id;

-- Q4: Количество задач в каждой категории, включая пустые.
SELECT c.id, c.name, count(t.id) AS task_count
FROM public.categories c
LEFT JOIN public.tasks t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q5: Выполненные и невыполненные задачи по категориям.
SELECT c.id, c.name,
       count(t.id) FILTER (WHERE t.completed = true) AS completed_count,
       count(t.id) FILTER (WHERE t.completed = false) AS active_count
FROM public.categories c
LEFT JOIN public.tasks t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q6: Категории, в которых не менее четырёх задач.
SELECT c.id, c.name, count(t.id) AS task_count
FROM public.categories c
JOIN public.tasks t ON t.category_id = c.id
GROUP BY c.id, c.name
HAVING count(t.id) >= 4
ORDER BY c.id;

-- Q7: Задача с id 4; category_id имеет алиас categoryId.
SELECT id, title, completed, priority, category_id AS "categoryId"
FROM public.tasks
WHERE id = 4
ORDER BY id;
