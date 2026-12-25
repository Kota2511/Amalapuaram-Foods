import { Route, Routes } from 'react-router';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { ReplaceCartModal } from './components/ReplaceCartModal';
import { CartProvider } from './hooks/useCart';
import { RestaurantsProvider } from './hooks/useRestaurants';
import { AboutPage } from './pages/AboutPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ExplorePage } from './pages/ExplorePage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RestaurantDetailPage } from './pages/RestaurantDetailPage';
import { TopRatedPage } from './pages/TopRatedPage';

export default function App() {
  return (
    <ErrorBoundary>
      <RestaurantsProvider>
        <CartProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="/explore" element={<ExplorePage />} />
              <Route path="/top-rated" element={<TopRatedPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/restaurants/:placeId" element={<RestaurantDetailPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
          <CartDrawer />
          <ReplaceCartModal />
        </CartProvider>
      </RestaurantsProvider>
    </ErrorBoundary>
  );
}
