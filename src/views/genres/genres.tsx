import { useCallback, useState } from 'react';
import { useHistory } from 'react-router-dom';
import Item from '@enact/moonstone/Item';
import groupBy from 'lodash/groupBy';
import map from 'lodash/map';
import styled from 'styled-components';

import { Gender } from '../../api';
import Button from '../../components/button';
import Scrollable from '../../components/scrollable';
import Text from '../../components/text';
import useApi from '../../hooks/useApi';
import MainLayout from '../../layouts/main';
import { PATHS, generatePath } from '../../routes';
import storage from '../../storage';

const FAVORITES_KEY = 'favorite_genres';

const TYPE_LABELS: Record<string, string> = {
  movie: 'Movies & Series',
  music: 'Music & Concerts',
  docu: 'Documentary',
};

const PanelWrapper = styled.div`
  display: flex;
  flex: 1;
  height: 100%;
  overflow: hidden;
`;

const GenreListPanel = styled.div`
  flex: 1;
  min-width: 0;
  height: 100%;
`;

const FavoritesPanel = styled.div`
  width: 14rem;
  height: 100%;
  border-left: 1px solid rgba(255, 255, 255, 0.15);
  padding: 0 0.5rem;
  overflow: hidden;
  display: flex;
  flex-direction: column;
`;

const GroupTitle = styled(Text)`
  margin-top: 1rem;
  opacity: 0.6;
  font-size: 0.85rem;
  text-transform: uppercase;
  display: block;
`;

const GenreRow = styled.div`
  display: flex;
  align-items: center;
`;

const GenreItemText = styled(Item)`
  flex: 1;
  min-width: 0;
`;

const StarButton = styled(Button)`
  min-width: 2.8rem !important;
  padding: 0 !important;
`;

const FavPanelTitle = styled(Text)`
  margin-top: 0.5rem;
  margin-bottom: 0.25rem;
  opacity: 0.6;
  font-size: 0.85rem;
  text-transform: uppercase;
  display: block;
  flex-shrink: 0;
`;

const FavItem = styled(Item)``;

const EmptyHint = styled(Text)`
  opacity: 0.35;
  font-size: 0.8rem;
  padding: 0.5rem 0;
  display: block;
`;

function loadFavorites(): string[] {
  try {
    const raw = storage.getItem<string>(FAVORITES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveFavorites(ids: string[]) {
  storage.setItem(FAVORITES_KEY, JSON.stringify(ids));
}

type Props = {};

const GenresView: React.FC<Props> = () => {
  const history = useHistory();
  const { data, isLoading } = useApi('genders');
  const genreList: Gender[] = data?.items ?? [];
  const grouped = groupBy(genreList, 'type');

  const [favorites, setFavorites] = useState<string[]>(loadFavorites);

  const isFavorite = useCallback((id: string) => favorites.includes(id), [favorites]);

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveFavorites(next);
      return next;
    });
  }, []);

  const handleToggleFavorite = useCallback(
    (id: string) => () => toggleFavorite(id),
    [toggleFavorite],
  );

  const favoriteGenres = genreList.filter((g) => favorites.includes(g.id));

  const handleGenreClick = useCallback(
    (genre: Gender) => () => {
      history.push(generatePath(PATHS.Genre, { genreId: genre.id }), { genre });
    },
    [history],
  );

  return (
    <MainLayout>
      <PanelWrapper>
        <GenreListPanel>
          <Scrollable>
            {isLoading && <Text>Loading...</Text>}
            {map(grouped, (genres, type) => (
              <div key={type}>
                <GroupTitle>{TYPE_LABELS[type] || type}</GroupTitle>
                {map(genres, (genre) => (
                  <GenreRow key={genre.id}>
                    <GenreItemText onClick={handleGenreClick(genre)}>
                      {genre.title}
                    </GenreItemText>
                    <StarButton
                      iconOnly
                      icon={isFavorite(genre.id) ? 'star' : 'star_border'}
                      onClick={handleToggleFavorite(genre.id)}
                    />
                  </GenreRow>
                ))}
              </div>
            ))}
          </Scrollable>
        </GenreListPanel>

        <FavoritesPanel>
          <FavPanelTitle>Favorites</FavPanelTitle>
          {favoriteGenres.length === 0 ? (
            <EmptyHint>Press ★ to add</EmptyHint>
          ) : (
            map(favoriteGenres, (genre) => (
              <FavItem key={genre.id} onClick={handleGenreClick(genre)}>
                ★ {genre.title}
              </FavItem>
            ))
          )}
        </FavoritesPanel>
      </PanelWrapper>
    </MainLayout>
  );
};

export default GenresView;
