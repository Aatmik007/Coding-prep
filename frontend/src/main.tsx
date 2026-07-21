import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// React 18's createRoot API (replacing the older ReactDOM.render) enables
// concurrent rendering features. StrictMode double-invokes certain
// lifecycle/effect functions in development only, to surface side-effect
// bugs early - it has no effect in production builds.
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);