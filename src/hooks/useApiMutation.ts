import { useMutation } from 'react-query';

import ApiClient from '../api/client';
import { Method, Methods } from './useApi';

// Singleton — один экземпляр на всё приложение
const apiClient = new ApiClient();

function useApiMutation<TMethod extends Method, TData = Methods[TMethod], TError = string, TVariables = Parameters<ApiClient[TMethod]>>(
  method: TMethod,
) {
  // @ts-expect-error
  const mutation = useMutation<TData, TError, TVariables>([method], (params) => apiClient[method](...params));

  return Object.assign({}, mutation, {
    [method]: mutation.mutate,
    [`${method}Async`]: mutation.mutateAsync,
  });
}

export default useApiMutation;
