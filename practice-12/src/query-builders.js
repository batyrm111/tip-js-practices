export const taskColumns = `id, title, completed, priority, category_id AS "categoryId"`;
export function escapeLikePattern(value) { return value.replace(/[\\%_]/g, '\\$&'); }
export function buildListTasksQuery(filters = {}) {
 const conditions=[], values=[];
 for (const [key,column] of [['completed','completed'],['priority','priority'],['categoryId','category_id']]) {
  if (filters[key] !== null && filters[key] !== undefined) { values.push(filters[key]); conditions.push(`${column} = $${values.length}`); }
 }
 if (filters.q) { values.push(`%${escapeLikePattern(filters.q)}%`); conditions.push(`title ILIKE $${values.length} ESCAPE '\\'`); }
 return {text:`SELECT ${taskColumns} FROM public.tasks${conditions.length?` WHERE ${conditions.join(' AND ')}`:''} ORDER BY id`,values};
}
export function buildUpdateTaskQuery(id,changes) {
 const mapping=[['title','title'],['completed','completed'],['priority','priority'],['categoryId','category_id']],values=[],sets=[];
 for(const [key,column] of mapping) if(Object.hasOwn(changes,key)){values.push(changes[key]);sets.push(`${column} = $${values.length}`);}
 if(!sets.length) throw new TypeError('Необходимо указать поля для изменения.');
 for(const key of Object.keys(changes)) if(!mapping.some(([allowed])=>allowed===key)) throw new TypeError(`Неизвестное поле: ${key}`);
 values.push(id); return {text:`UPDATE public.tasks SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING ${taskColumns}`,values};
}
