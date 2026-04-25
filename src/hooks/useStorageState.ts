import { useCallback, useEffect, useState } from 'react';

import storage, { Key, Value } from '../storage';

function useStorageState<T extends Value = Value>(key: Key) {
  // Lazy init: читаем из storage синхронно при первом рендере,
  // чтобы не было перехода null → actual_value (он вызывал двойную загрузку главного экрана)
  const [value, _setValue] = useState<T>(() => storage.getItem<T>(key));
  const setValue = useCallback(
    (newValue: Value, expire?: number) => {
      storage.setItem(key, newValue, expire);
    },
    [key],
  );

  useEffect(() => {
    const listener = () => {
      _setValue(storage.getItem<T>(key));
    };

    const unsubscribe = storage.subscribe(listener);

    listener();

    return unsubscribe;
  }, [key]);

  return [value, setValue] as const;
}

export default useStorageState;
