import React, { useEffect, useState } from 'react';
import styled, { css, keyframes } from 'styled-components';

// ─── Keyframes ───────────────────────────────────────────────────────────────

const logoGlow = keyframes`
  0%, 100% { opacity: 0.85; transform: scale(1); }
  50%       { opacity: 1;    transform: scale(1.06); }
`;

const fadeOutOverlay = keyframes`
  from { opacity: 1; }
  to   { opacity: 0; }
`;

/**
 * Each icon animates from its outer start position to the logo center.
 * Values are baked in at build time (no CSS variables) for max compat with
 * the old webOS Chromium build.
 */
const absorbAnim = (x: number, y: number, spin: number) => keyframes`
  0% {
    transform: translate(${x}px, ${y}px) scale(1) rotate(0deg);
    opacity: 0;
  }
  8% {
    transform: translate(${x}px, ${y}px) scale(1) rotate(0deg);
    opacity: 0.6;
  }
  88% {
    transform: translate(${x * 0.04}px, ${y * 0.04}px) scale(0.1) rotate(${spin}deg);
    opacity: 0.1;
  }
  100% {
    transform: translate(0px, 0px) scale(0) rotate(${spin}deg);
    opacity: 0;
  }
`;

// ─── Styled components ────────────────────────────────────────────────────────

const Overlay = styled.div<{ $exiting: boolean }>`
  position: fixed;
  inset: 0;
  background: #000;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  ${({ $exiting }) =>
    $exiting &&
    css`
      animation: ${fadeOutOverlay} 0.9s ease forwards;
    `}
`;

const Center = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.8rem;
  position: relative;
  z-index: 2;
  user-select: none;
`;

const Logo = styled.img`
  width: 110px;
  height: 110px;
  border-radius: 22px;
  animation: ${logoGlow} 2.2s ease-in-out infinite;
  /* Subtle white glow to match absorption theme */
  filter: drop-shadow(0 0 18px rgba(255, 255, 255, 0.25));
`;

const AppName = styled.div`
  font-size: 4rem;
  font-weight: 300;
  color: #ffffff;
  letter-spacing: 0.22em;
  font-family: system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif;
  text-transform: uppercase;
`;

const LoadingDots = styled.div`
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.35);
  letter-spacing: 0.35em;
  text-transform: uppercase;
`;

const IconsLayer = styled.div`
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
`;

const FloatingIcon = styled.div<{
  $x: number;
  $y: number;
  $spin: number;
  $delay: number;
  $dur: number;
  $size: number;
}>`
  position: absolute;
  top: 50%;
  left: 50%;
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
  margin-top: -${({ $size }) => $size / 2}px;
  margin-left: -${({ $size }) => $size / 2}px;
  color: rgba(255, 255, 255, 0.45);
  will-change: transform, opacity;
  ${({ $x, $y, $spin, $delay, $dur }) => css`
    animation: ${absorbAnim($x, $y, $spin)} ${$dur}s ease-in ${$delay}s infinite;
  `}
`;

// ─── SVG icons (24×24 viewBox, monochrome) ───────────────────────────────────

const FilmReel = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="100%" height="100%">
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="3" />
    <circle cx="12"   cy="5"    r="1.4" fill="currentColor" stroke="none" />
    <circle cx="17.6" cy="8.5"  r="1.4" fill="currentColor" stroke="none" />
    <circle cx="17.6" cy="15.5" r="1.4" fill="currentColor" stroke="none" />
    <circle cx="12"   cy="19"   r="1.4" fill="currentColor" stroke="none" />
    <circle cx="6.4"  cy="15.5" r="1.4" fill="currentColor" stroke="none" />
    <circle cx="6.4"  cy="8.5"  r="1.4" fill="currentColor" stroke="none" />
  </svg>
);

const PlayCircle = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="100%" height="100%">
    <circle cx="12" cy="12" r="9" />
    <path d="M10 8.5l6 3.5-6 3.5V8.5z" fill="currentColor" stroke="none" />
  </svg>
);

const TvMonitor = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="100%" height="100%">
    <rect x="2" y="3" width="20" height="14" rx="2" />
    <path d="M8 21h8M12 17v4" strokeLinecap="round" />
  </svg>
);

const Clapperboard = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="100%" height="100%">
    <rect x="2" y="8" width="20" height="13" rx="1" />
    <path d="M2 8h20M7 3L5 8M12 3l-2 5M17 3l-2 5" strokeLinecap="round" />
  </svg>
);

const FilmStrip = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="100%" height="100%">
    <rect x="2" y="4" width="20" height="16" rx="1" />
    <path d="M7 4v16M17 4v16" strokeLinecap="round" />
    <rect x="3.5" y="7"  width="2" height="2" fill="currentColor" stroke="none" />
    <rect x="3.5" y="11" width="2" height="2" fill="currentColor" stroke="none" />
    <rect x="3.5" y="15" width="2" height="2" fill="currentColor" stroke="none" />
    <rect x="18.5" y="7"  width="2" height="2" fill="currentColor" stroke="none" />
    <rect x="18.5" y="11" width="2" height="2" fill="currentColor" stroke="none" />
    <rect x="18.5" y="15" width="2" height="2" fill="currentColor" stroke="none" />
  </svg>
);

const StarIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" width="100%" height="100%">
    <path d="M12 2l2.9 8.9H23l-7.5 5.4 2.9 8.9L12 19.8l-6.4 5.4 2.9-8.9L1 10.9h8.1L12 2z" />
  </svg>
);

const VideoCamera = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="100%" height="100%">
    <rect x="1" y="6" width="14" height="12" rx="2" />
    <path d="M15 10l7-4v12l-7-4V10z" strokeLinejoin="round" />
  </svg>
);

const Headphones = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="100%" height="100%">
    <path d="M3 18v-6a9 9 0 0118 0v6" strokeLinecap="round" />
    <path d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3v5zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3v5z" />
  </svg>
);

const Ticket = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="100%" height="100%">
    <path d="M2 9a2 2 0 012-2h16a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H4a2 2 0 01-2-2v-2a2 2 0 000-4V9z" />
    <line x1="9" y1="7" x2="9" y2="17" strokeDasharray="2 2" />
  </svg>
);

const Satellite = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" width="100%" height="100%">
    <path d="M16.2 3.8a9 9 0 010 12.4M7.8 3.8a9 9 0 000 12.4" />
    <path d="M14.1 7.9a4 4 0 010 5.7M9.9 7.9a4 4 0 000 5.7" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
    <path d="M12 13.5V19M9 21h6" />
  </svg>
);

const Disc = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="100%" height="100%">
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
  </svg>
);

const Photo = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="100%" height="100%">
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" stroke="none" />
    <path d="M21 15l-5-5L5 21" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// ─── Icon layout ──────────────────────────────────────────────────────────────
// Positions (x, y) relative to screen center. Spread across the full 1920×1080.
// Delay offset keeps icons arriving at different times for a continuous vortex feel.

const ICONS = [
  { id: 1,  x: -700, y: -210, spin: -50,  delay: 0,    dur: 3.8, size: 54, icon: <FilmReel />    },
  { id: 2,  x: -440, y: -410, spin:  30,  delay: 0.45, dur: 3.5, size: 46, icon: <Clapperboard /> },
  { id: 3,  x: -100, y: -500, spin: -20,  delay: 0.9,  dur: 4.0, size: 50, icon: <PlayCircle />   },
  { id: 4,  x:  290, y: -470, spin:  65,  delay: 1.35, dur: 3.6, size: 58, icon: <TvMonitor />    },
  { id: 5,  x:  530, y: -295, spin: -38,  delay: 1.8,  dur: 3.9, size: 44, icon: <StarIcon />     },
  { id: 6,  x:  710, y:  -75, spin:  22,  delay: 2.25, dur: 3.7, size: 52, icon: <VideoCamera />  },
  { id: 7,  x:  640, y:  255, spin: -58,  delay: 2.7,  dur: 4.1, size: 48, icon: <FilmStrip />    },
  { id: 8,  x:  330, y:  460, spin:  42,  delay: 3.15, dur: 3.6, size: 56, icon: <Headphones />   },
  { id: 9,  x:  -55, y:  510, spin: -28,  delay: 3.6,  dur: 3.8, size: 46, icon: <Ticket />       },
  { id: 10, x: -370, y:  445, spin:  55,  delay: 0.22, dur: 4.0, size: 50, icon: <Satellite />    },
  { id: 11, x: -630, y:  195, spin: -65,  delay: 1.12, dur: 3.7, size: 54, icon: <Disc />         },
  { id: 12, x: -570, y: -375, spin:  18,  delay: 2.02, dur: 3.5, size: 44, icon: <Photo />        },
];

// ─── Component ────────────────────────────────────────────────────────────────

type Props = {
  /** When true the splash will fade out and call onDone. */
  isReady: boolean;
  onDone: () => void;
};

const Splash: React.FC<Props> = ({ isReady, onDone }) => {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!isReady) return;
    setExiting(true);
    const t = setTimeout(onDone, 900); // matches fadeOutOverlay duration
    return () => clearTimeout(t);
  }, [isReady, onDone]);

  return (
    <Overlay $exiting={exiting}>
      <IconsLayer>
        {ICONS.map(({ id, x, y, spin, delay, dur, size, icon }) => (
          <FloatingIcon
            key={id}
            $x={x} $y={y} $spin={spin}
            $delay={delay} $dur={dur} $size={size}
          >
            {icon}
          </FloatingIcon>
        ))}
      </IconsLayer>

      <Center>
        <Logo src="./icon.png" alt="KinoPub" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
        <AppName>KinoPub</AppName>
        <LoadingDots>Loading</LoadingDots>
      </Center>
    </Overlay>
  );
};

export default Splash;
