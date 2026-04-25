import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import flatMap from 'lodash/flatMap';
import uniqBy from 'lodash/uniqBy';
import ItemsList from '../../components/itemsList';
import useApiInfinite from '../../hooks/useApiInfinite';
import MainLayout from '../../layouts/main';
import { RouteParams } from '../../routes';

type Props = {};

const GenreView: React.FC<Props> = () => {
  const { genreId } = useParams<RouteParams>();
  const [canFetchNextPage, setCanFetchNextPage] = useState(false);

  // Pass genre ID to items() — pageParam lands as `page` argument (3rd positional)
  // perpage is left at server default (20) to avoid large payloads that freeze the TV
  const { data, isLoading, isFetchingNextPage, fetchNextPage } = useApiInfinite('items', { genre: genreId });

  const items = useMemo(
    () =>
      uniqBy(
        flatMap(data?.pages, (page) => page.items),
        'id',
      ),
    [data?.pages],
  );

  // Fix: always reset canFetchNextPage after new items arrive
  useEffect(() => {
    setCanFetchNextPage(true);
  }, [items.length]);

  const handleLoadMore = useCallback(() => {
    if (canFetchNextPage) {
      fetchNextPage();
      // Fix: block further calls until the new page arrives and items.length changes
      setCanFetchNextPage(false);
    }
  }, [canFetchNextPage, fetchNextPage]);

  return (
    <MainLayout>
      <ItemsList items={items} loading={isLoading || isFetchingNextPage} onLoadMore={handleLoadMore} />
    </MainLayout>
  );
};

export default GenreView;
