-- Индивидуальный запрос-заготовка. Уточните условие по номеру варианта
-- из методички и замените этот SELECT на требуемый запрос.
-- Пример: вывести задачи с названием категории, отсортированные по приоритету.
SELECT t.id, t.title, t.priority, c.name AS category_name
FROM public.tasks t
JOIN public.categories c ON c.id = t.category_id
ORDER BY CASE t.priority
           WHEN 'high' THEN 1
           WHEN 'medium' THEN 2
           WHEN 'low' THEN 3
         END, t.id;
