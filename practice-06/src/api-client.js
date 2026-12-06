export class ApiError extends Error {
  constructor(message, { kind, status = null, code = null, details = null, url = null, cause } = {}) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.details = details;
    this.url = url;
  }
}

export function buildUrl(baseUrl, path, query = {}) {
  if (typeof baseUrl !== "string" || typeof path !== "string" || !path.startsWith("/")) {
    throw new TypeError("baseUrl и абсолютный path должны быть строками.");
  }
  const url = new URL(`${baseUrl.replace(/\/+$/, "")}${path}`);
  if (query == null || typeof query !== "object" || Array.isArray(query)) {
    throw new TypeError("query должен быть объектом.");
  }
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value) || typeof value === "object") throw new TypeError(`Недопустимое значение query: ${key}`);
    url.searchParams.set(key, String(value));
  }
  return url.href;
}

export function createApiClient({ baseUrl, fetchFn = globalThis.fetch, timeoutMs = 3000 } = {}) {
  if (typeof baseUrl !== "string" || !baseUrl.trim()) throw new TypeError("Укажите baseUrl.");
  let parsed;
  try { parsed = new URL(baseUrl); } catch { throw new TypeError("baseUrl должен быть абсолютным URL."); }
  if (!["http:", "https:"].includes(parsed.protocol) || parsed.search || parsed.hash) {
    throw new TypeError("baseUrl должен использовать HTTP(S) и не содержать query/hash.");
  }
  if (typeof fetchFn !== "function") throw new TypeError("fetchFn должен быть функцией.");
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new TypeError("timeoutMs должен быть положительным числом.");

  async function requestJson(path, { method = "GET", query = {}, body, signal, timeoutMs: requestTimeout = timeoutMs } = {}) {
    const verb = String(method).toUpperCase();
    if (!["GET", "POST", "PATCH", "DELETE"].includes(verb)) throw new TypeError("Метод должен быть GET, POST, PATCH или DELETE.");
    if (verb === "GET" && body !== undefined) throw new TypeError("GET не поддерживает body.");
    if (signal !== undefined && !(signal instanceof AbortSignal)) throw new TypeError("signal должен быть AbortSignal.");
    if (!Number.isFinite(requestTimeout) || requestTimeout <= 0) throw new TypeError("timeoutMs должен быть положительным числом.");

    const url = buildUrl(parsed.href.replace(/\/$/, ""), path, query);
    const controller = new AbortController();
    let timedOut = false;
    const abortFromCaller = () => controller.abort(signal?.reason);
    if (signal?.aborted) abortFromCaller();
    else signal?.addEventListener("abort", abortFromCaller, { once: true });
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, requestTimeout);
    const headers = new Headers({ Accept: "application/json" });
    const options = { method: verb, headers, signal: controller.signal };
    if (body !== undefined) {
      headers.set("Content-Type", "application/json");
      options.body = JSON.stringify(body);
    }
    try {
      let response;
      try {
        response = await fetchFn(url, options);
      } catch (cause) {
        if (timedOut) throw new ApiError("Время ожидания ответа истекло.", { kind: "timeout", url, cause });
        if (signal?.aborted || controller.signal.aborted) throw new ApiError("Запрос отменён.", { kind: "aborted", url, cause });
        throw new ApiError("Не удалось подключиться к серверу.", { kind: "network", url, cause });
      }
      if (!response.ok) {
        let payload = null;
        const contentType = response.headers.get("content-type") ?? "";
        if (contentType.includes("application/json")) {
          try { payload = await response.json(); } catch { /* HTTP-статус важнее тела */ }
        }
        const data = payload?.error ?? {};
        throw new ApiError(data.message || `HTTP ${response.status}`, {
          kind: "http", status: response.status, code: data.code ?? null,
          details: data.details ?? null, url,
        });
      }
      if (response.status === 204) return null;
      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.toLowerCase().includes("application/json")) {
        throw new ApiError("Сервер вернул ответ не в формате JSON.", { kind: "invalid-response", url });
      }
      try { return await response.json(); }
      catch (cause) { throw new ApiError("Сервер вернул повреждённый JSON.", { kind: "invalid-response", url, cause }); }
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abortFromCaller);
    }
  }
  return { requestJson };
}
