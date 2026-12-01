import {useCallback} from 'react';
import {MemoryRouter, Route, Routes, useLocation} from 'react-router-dom';
import {useAppNavigationHandler} from '../../os/hooks/useAppNavigationHandler';
import {useAppNavigate} from './navigation';
import {HomePage, MessagesPage, ExplorePage, TripsPage, MePage} from './pages/MainPages';
import {OrdersPage, OrderDetailPage} from './pages/OrderPages';
import {FlightsPage, HotelsPage} from './pages/SearchPages';
import './style.css';

function NavigationHandler() {
  const location = useLocation();
  const {back,go} = useAppNavigate();
  const onBack = useCallback(() => {
    if (location.pathname === '/' && !location.search) return false;
    if (['/messages','/explore','/trips','/me'].includes(location.pathname)) {go('tab.home');return true;}
    back(); return true;
  }, [location.pathname, location.search, back, go]);
  useAppNavigationHandler('ctrip', {onBack});
  return null;
}
export default function CtripApp() {
  return <MemoryRouter><NavigationHandler/><Routes>
    <Route path="/" element={<HomePage/>}/>
    <Route path="/messages" element={<MessagesPage/>}/>
    <Route path="/explore" element={<ExplorePage/>}/>
    <Route path="/trips" element={<TripsPage/>}/>
    <Route path="/me" element={<MePage/>}/>
    <Route path="/orders" element={<OrdersPage/>}/>
    <Route path="/orders/:orderId" element={<OrderDetailPage/>}/>
    <Route path="/flights" element={<FlightsPage/>}/>
    <Route path="/hotels" element={<HotelsPage/>}/>
  </Routes></MemoryRouter>;
}
