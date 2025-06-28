type Params = Record<string, string | number | null | undefined>

type Path = {
  url: string
  pathParams?: Params
  queryParams?: Params
}

/**
 * Creates a request function that can be used to fetch data from an API.
 * @param path - The options for the request.
 * @param path.url - The URL to fetch data from.
 * @param path.pathParams - The path parameters to replace in the URL.
 * @param path.queryParams - The query parameters to append to the URL.
 * @param init - The request options.
 * @returns A function that can be used to fetch data from an API.
 */
export function createRequest({ url, pathParams = {}, queryParams = {} }: Path, init?: RequestInit) {
  return (signal: AbortSignal) => {
    // replace path params in the URL
    let resolvedUrl = url
    for (const [key, value] of Object.entries(pathParams)) {
      resolvedUrl = resolvedUrl.replace(`:${key}`, encodeURIComponent(String(value)))
    }

    // append query string
    const searchParams = new URLSearchParams()
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== null && value !== undefined && value !== "") {
        searchParams.append(key, String(value))
      }
    }
    const queryString = searchParams.toString()
    if (queryString) {
      resolvedUrl += `?${queryString}`
    }

    return fetch(resolvedUrl, { ...init, signal })
  }
}
