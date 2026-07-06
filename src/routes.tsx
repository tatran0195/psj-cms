// React Router v7 route configuration.
// Uses createBrowserRouter with a single layout route for the app shell.

import { createBrowserRouter } from 'react-router-dom';
import App from './App';

/**
 * Route tree — single entry point that delegates to App component.
 * The App component handles all section/document routing internally.
 *
 * In a full migration, individual document routes would be extracted
 * with proper loaders, but this keeps the current architecture working.
 */
export const router = createBrowserRouter([
  {
    path: '/*',
    element: <App />,
  },
]);
