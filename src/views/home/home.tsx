import { useContext, useEffect, useRef } from 'react';

import ItemsList from '../../components/itemsList';
import Scrollable from '../../components/scrollable';
import Text from '../../components/text';
import SplashContext from '../../contexts/splash';
import useApi from '../../hooks/useApi';
import MainLayout from '../../layouts/main';

// First section — calls markSplashReady when data arrives so the splash can fade out.
const PopularMoviesSection: React.FC = () => {
  const markReady = useContext(SplashContext);
  const called = useRef(false);
  const { data, isLoading } = useApi('itemsPopular', 'movie', 0, 12);

  useEffect(() => {
    if (!called.current && data?.items?.length) {
      called.current = true;
      markReady();
    }
  }, [data?.items, markReady]);

  return <ItemsList items={data?.items} loading={isLoading} scrollable={false} />;
};

const NewMoviesSection: React.FC = () => {
  const { data, isLoading } = useApi('items', { type: 'movie', sort: 'created-' }, 0, 12);
  return <ItemsList items={data?.items} loading={isLoading} scrollable={false} />;
};

const PopularSerialsSection: React.FC = () => {
  const { data, isLoading } = useApi('items', { type: 'serial', sort: 'watchers-' }, 0, 12);
  return <ItemsList items={data?.items} loading={isLoading} scrollable={false} />;
};

const NewSerialsSection: React.FC = () => {
  const { data, isLoading } = useApi('items', { type: 'serial', sort: 'created-' }, 0, 12);
  return <ItemsList items={data?.items} loading={isLoading} scrollable={false} />;
};

const NewConcertsSection: React.FC = () => {
  const { data, isLoading } = useApi('items', { type: 'concert', sort: 'created-' }, 0, 12);
  return <ItemsList items={data?.items} loading={isLoading} scrollable={false} />;
};

const NewDocuMoviesSection: React.FC = () => {
  const { data, isLoading } = useApi('items', { type: 'documovie', sort: 'created-' }, 0, 12);
  return <ItemsList items={data?.items} loading={isLoading} scrollable={false} />;
};

const NewDocuSerialsSection: React.FC = () => {
  const { data, isLoading } = useApi('items', { type: 'docuserial', sort: 'created-' }, 0, 12);
  return <ItemsList items={data?.items} loading={isLoading} scrollable={false} />;
};

const NewTVShowsSection: React.FC = () => {
  const { data, isLoading } = useApi('items', { type: 'tvshow', sort: 'created-' }, 0, 12);
  return <ItemsList items={data?.items} loading={isLoading} scrollable={false} />;
};

type Props = {};

const HomeView: React.FC<Props> = () => {
  return (
    <MainLayout>
      <Scrollable>
        <Text>Popular Movies</Text>
        <PopularMoviesSection />
        <Text>New Movies</Text>
        <NewMoviesSection />
        <Text>Popular Series</Text>
        <PopularSerialsSection />
        <Text>New Series</Text>
        <NewSerialsSection />
        <Text>New Concerts</Text>
        <NewConcertsSection />
        <Text>New Documentaries</Text>
        <NewDocuMoviesSection />
        <Text>New Documentary Series</Text>
        <NewDocuSerialsSection />
        <Text>New TV Shows</Text>
        <NewTVShowsSection />
      </Scrollable>
    </MainLayout>
  );
};

export default HomeView;
