import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AppRouter from './router/AppRouter';

// One QueryClient instance for the whole app's lifetime - it holds the
// cache for every useQuery/useMutation call (e.g. the `/auth/me` cache key
// `['currentUser']` used by ProtectedRoute).
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppRouter />
    </QueryClientProvider>
  );
}