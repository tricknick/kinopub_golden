import { useQuery } from 'react-query';

import ApiClient from '../api';

type Unpromise<T> = T extends Promise<infer U> ? U : T;

export type Methods = {
  [method in keyof ApiClient]: ApiClient[method] extends Function ? Unpromise<ReturnType<ApiClient[method]>> : never;
};

export type Method = keyof ApiClient & string;

// Singleton — один экземпляр на всё приложение, не пересоздаётся при рендере
const apiClient = new ApiClient();

function useApi<T extends Method>(method: T, ...params: Parameters<ApiClient[T]>) {
  const query = useQuery<Methods[T]>(
    [method, ...params],
    () =>
      // @ts-expect-error
      apiClient[method](...params) as Methods[T],
  );

  return query;
}

export default useApi;
