import { AxiosError } from 'axios';

export function getErrorMessage(error: unknown, fallback = 'Ocurrió un error inesperado'): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as any;
    if (!data) return fallback;

    if (typeof data.detail === 'string') {
      return data.detail;
    }

    if (data.detail && typeof data.detail === 'object') {
      if ('message' in data.detail && typeof data.detail.message === 'string') {
        return data.detail.message;
      }
    }

    if (Array.isArray(data.detail) && data.detail.length > 0) {
      return data.detail[0].msg;
    }

    if (typeof data.message === 'string') {
      return data.message;
    }
  }
  return fallback;
}
