import axios from 'axios'

export const api = axios.create({ baseURL: '/api', timeout: 10_000 })

/** The error code sent by our API, if the request got that far. */
export function errorCode(error: unknown): string | undefined {
  return axios.isAxiosError<{ code?: string }>(error)
    ? error.response?.data?.code
    : undefined
}
