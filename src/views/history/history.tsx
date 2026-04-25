import { useCallback, useEffect, useMemo, useState } from 'react';
import flatMap from 'lodash/flatMap';
import uniqBy from 'lodash/uniqBy';
import map from 'lodash/map';

import ItemsList from '../../components/itemsList';
import useApiInfinite from '../../hooks/useApiInfinite';
import MainLayout from '../../layouts/main';

type Props = {};

const HistoryView: React.FC<Props> = () => {
  const [canFetchNextPage, setCanFetchNextPage] = useState(false);
  const { data, isLoading, isFetchingNextPage, fetchNextPage } = useApiInfinite('history');
  const items = useMemo(
    () =>
      uniqBy(
        map(flatMap(data?.pages, (page) => page.history), (entry) => entry.item),
        'id',
      ),
    [data?.pages],
  );

  const handleLoadMore = useCallback(() => {
    if (canFetchNextPage) {
      fetchNextPage();
    }
  }, [canFetchNextPage, fetchNextPage]);

  useEffect(() => {
    setCanFetchNextPage(true);
  }, [items.length]);

  return (
    <MainLayout>
      <ItemsList items={items} loading={isLoading || isFetchingNextPage} onLoadMore={handleLoadMore} />
    </MainLayout>
  );
};

export default HistoryView;
