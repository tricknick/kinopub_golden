import React from 'react';

/** Call this once when critical home-screen data is ready to dismiss the splash. */
const SplashContext = React.createContext<() => void>(() => {});

export default SplashContext;
