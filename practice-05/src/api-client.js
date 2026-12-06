export class ApiError extends Error {
  constructor(message, {
    kind,
    status = null,
    code = null,
    details = null,
    url = null,
    cause,
  } = {}) {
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
  if (typeof baseUrl !== "string" || typeof path !== "string") {
    throw new TypeError("baseUrl и path должны быть строками");
  }
  if (!query || typeof query !== "object" || Array.isArray(query)) {
    throw new TypeError("query должен быть объектом");
  }

  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const normalizedPath = path.replace(/^\/+/, "");
  const url = new URL(`${normalizedBase}/${normalizedPath}`);

  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value) || (typeof value === "object")) {
      throw new TypeError(`Недопустимое значение query-параметра: ${key}`);
    }
    url.searchParams.set(key, String(value));
  }
  return url.toString();
}

export function createApiClient({
  baseUrl,
  fetchFn = globalThis.fetch,
  timeoutMs = 2000,
} = {}) {
  if (typeof baseUrl !== "string" || !baseUrl.trim()) {
    throw new TypeError("Необходимо указать baseUrl");
  }
  let parsedBase;
  try {
    parsedBase = new URL(baseUrl);
  } catch {
    throw new TypeError("baseUrl должен быть абсолютным URL");
  }
  if (!["http:", "https:"].includes(parsedBase.protocol)
      || parsedBase.search || parsedBase.hash) {
    throw new TypeError("baseUrl должен использовать HTTP(S) и не содержать query/hash");
  }
  if (typeof fetchFn !== "function") {
    throw new TypeError("fetchFn должен быть функцией");
  }
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) {
    throw new TypeError("timeoutMs должен быть положительным целым числом");
  }

  const normalizedBase = parsedBase.toString().replace(/\/+$/, "");

  async function requestJson(path, {
    query,
    signal: externalSignal,
    timeoutMs: requestTimeoutMs = timeoutMs,
  } = {}) {
    if (!Number.isSafeInteger(requestTimeoutMs) || requestTimeoutMs <= 0) {
      throw new TypeError("timeoutMs должен быть положительным целым числом");
    }
    if (externalSignal !== undefined
        && (!externalSignal || typeof externalSignal.addEventListener !== "function")) {
      throw new TypeError("signal должен быть AbortSignal");
    }

    const url = buildUrl(normalizedBase, path, query);
    const controller = new AbortController();
    let timedOut = false;
    let externallyAborted = Boolean(externalSignal?.aborted);
    const onExternalAbort = () => {
      externallyAborted = true;
      controller.abort(externalSignal.reason);
    };

    if (externalSignal) {
      if (externalSignal.aborted) onExternalAbort();
      else externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }

    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort(new Error("Превышено время ожидания запроса"));
    }, requestTimeoutMs);

    try {
      let response;
      try {
        response = await fetchFn(url, {
          method: "GET",
          headers: { Accept: "application/json" },
          signal: controller.signal,
        });
      } catch (cause) {
        if (timedOut) {
          throw new ApiError("Превышено время ожидания запроса", {
            kind: "timeout", url, cause,
          });
        }
        if (externallyAborted || externalSignal?.aborted) {
          throw new ApiError("Запрос отменён", {
            kind: "aborted", url, cause,
          });
        }
        throw new ApiError("Сетевая ошибка при выполнении запроса", {
          kind: "network", url, cause,
        });
      }

      if (!response || typeof response.ok !== "boolean"
          || !response.headers || typeof response.text !== "function") {
        throw new ApiError("Сервер вернул объект, не являющийся HTTP-ответом", {
          kind: "invalid-response", url,
        });
      }

      const contentType = response.headers.get("content-type") ?? "";
      const isJson = /^\s*application\/json\b/i.test(contentType);

      if (!response.ok) {
        let payload = null;
        if (isJson) {
          try {
            payload = await response.json();
          } catch {
            // При HTTP-ошибке сохраняем прежде всего HTTP-статус.
          }
        }
        const apiError = payload?.error;
        throw new ApiError(
          typeof apiError?.message === "string"
            ? apiError.message
            : `HTTP ошибка ${response.status}`,
          {
            kind: "http",
            status: response.status,
            code: apiError?.code ?? null,
            details: apiError?.details ?? null,
            url,
          },
        );
      }

      if (response.status === 204) return null;
      if (!isJson) {
        throw new ApiError("Успешный ответ имеет неверный Content-Type (ожидался JSON)", {
          kind: "invalid-response", status: response.status, url,
        });
      }

      try {
        return await response.json();
      } catch (cause) {
        throw new ApiError("Не удалось разобрать JSON в ответе сервера", {
          kind: "invalid-response", status: response.status, url, cause,
        });
      }
    } finally {
      clearTimeout(timer);
      externalSignal?.removeEventListener("abort", onExternalAbort);
    }
  }

  return { requestJson };
}
