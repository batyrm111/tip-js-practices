import { useEffect, useRef, useState } from 'react';

const emptySnapshot = { tasks: [], categories: [], meta: { total: 0 } };

export function useTaskData({ api, filters }) {
  const [snapshot, setSnapshot] = useState(emptySnapshot);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [pending, setPending] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Ref блокирует повторную запись синхронно, не дожидаясь React-рендера.
  const mutationLock = useRef(false);
  const mutationController = useRef(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      mutationController.current?.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setStatus('loading');
    setError(null);

    api.loadInitialData(filters, { signal: controller.signal })
      .then((result) => {
        if (!active) return;
        setSnapshot({
          tasks: result.tasks,
          categories: result.categories,
          meta: result.meta,
        });
        setError(null);
        setStatus('ready');
      })
      .catch((cause) => {
        if (!active || controller.signal.aborted) return;
        setError(cause);
        setStatus('error');
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [api, filters, refreshKey]);

  function refresh() {
    setRefreshKey((value) => value + 1);
  }

  async function mutate(operation) {
    if (mutationLock.current || !mounted.current) return false;

    mutationLock.current = true;
    const controller = new AbortController();
    mutationController.current = controller;
    setPending(true);
    setMutationError(null);

    try {
      await operation({ signal: controller.signal });
      if (!mounted.current || controller.signal.aborted) return false;
      // Запись уже успешна: последующая загрузка списка — отдельная операция.
      setRefreshKey((value) => value + 1);
      return true;
    } catch (cause) {
      if (!mounted.current || controller.signal.aborted) return false;
      setMutationError(cause);
      return false;
    } finally {
      if (mutationController.current === controller) {
        mutationController.current = null;
        mutationLock.current = false;
        if (mounted.current) setPending(false);
      }
    }
  }

  function saveTask(id, value) {
    return mutate(({ signal }) => id == null
      ? api.createTask(value, { signal })
      : api.updateTask(id, value, { signal }));
  }

  function toggleTask(task) {
    return mutate(({ signal }) => api.setTaskCompleted(task.id, !task.completed, { signal }));
  }

  function deleteTask(id) {
    return mutate(({ signal }) => api.deleteTask(id, { signal }));
  }

  function resetData() {
    return mutate(({ signal }) => api.resetDemoData({ signal }));
  }

  return {
    snapshot, status, error, mutationError, pending,
    refresh, saveTask, toggleTask, deleteTask, resetData,
  };
}
