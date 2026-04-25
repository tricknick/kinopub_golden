import { useLocation } from 'react-router-dom';
import map from 'lodash/map';
import styled from 'styled-components';

import Link from '../../components/link';
import { PATHS, generatePath } from '../../routes';

const Nav = styled.nav`
  display: flex;
  flex-direction: column;
  justify-content: space-between;
`;

const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

const ListItem = styled.li<{ active: boolean }>`
  color: ${(props) => props.active && 'var(--main-color)'};
`;

const menuItems: {
  name: string;
  icon: string;
  href: string;
}[][] = [
  [
    {
      name: 'Home',
      icon: 'home',
      href: PATHS.Index,
    },
    {
      name: 'Search',
      icon: 'search',
      href: PATHS.Search,
    },
    {
      name: 'Watching',
      icon: 'notifications_active',
      href: PATHS.Watching,
    },
    {
      name: 'Bookmarks',
      icon: 'bookmark',
      href: PATHS.Bookmarks,
    },
    {
      name: 'History',
      icon: 'history',
      href: PATHS.History,
    },
    {
      name: 'Collections',
      icon: 'list',
      href: PATHS.Collections,
    },
    {
      name: 'Genres',
      icon: 'category',
      href: PATHS.Genres,
    },
  ],
  [
    {
      name: 'Movies',
      icon: 'movie',
      href: generatePath(PATHS.Category, { categoryId: 'movie' }),
    },
    {
      name: 'Series',
      icon: 'tv',
      href: generatePath(PATHS.Category, { categoryId: 'serial' }),
    },
    {
      name: 'Concerts',
      icon: 'library_music',
      href: generatePath(PATHS.Category, { categoryId: 'concert' }),
    },
    {
      name: 'Docu-Films',
      icon: 'archive',
      href: generatePath(PATHS.Category, { categoryId: 'documovie' }),
    },
    {
      name: 'Docu-Series',
      icon: 'description',
      href: generatePath(PATHS.Category, { categoryId: 'docuserial' }),
    },
    {
      name: 'TV Shows',
      icon: 'live_tv',
      href: generatePath(PATHS.Category, { categoryId: 'tvshow' }),
    },
    {
      name: 'Sports',
      icon: 'sports_soccer',
      href: generatePath(PATHS.Channels),
    },
  ],
  [
    {
      name: 'Speed Test',
      icon: 'speed',
      href: PATHS.Speed,
    },
    {
      name: 'Settings',
      icon: 'settings',
      href: PATHS.Settings,
    },
  ],
];

type Props = {};

const Menu: React.FC<Props> = (props) => {
  const location = useLocation();

  return (
    <Nav {...props}>
      {map(menuItems, (list, idx) => (
        <List key={idx}>
          {map(list, (item) => (
            <ListItem key={item.href} active={location.pathname === item.href}>
              <Link href={item.href} icon={item.icon}>
                {item.name}
              </Link>
            </ListItem>
          ))}
        </List>
      ))}
    </Nav>
  );
};

export default Menu;
