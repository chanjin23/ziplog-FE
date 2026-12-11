import { createBrowserRouter } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { RouteError } from './components/RouteError';
import { BudgetPage } from './pages/BudgetPage';
import { BuildingPage } from './pages/BuildingPage';
import { DongPage } from './pages/DongPage';
import { GuPage } from './pages/GuPage';
import { LandingPage } from './pages/LandingPage';
import { MapPage } from './pages/MapPage';
import { NotFoundPage } from './pages/NotFoundPage';

/** 히스토리 모드. 경로는 데모에서 # 만 뺐다. 없는 경로는 404 (TRD FE4) */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    // 화면 전체를 덮는 에러 경계는 여기 하나만 둔다 (TRD FE17)
    errorElement: <RouteError />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'map', element: <MapPage /> },
      { path: 'gu/:sggCd', element: <GuPage /> },
      { path: 'dong/:bjdCd', element: <DongPage /> },
      { path: 'building/:buildingId', element: <BuildingPage /> },
      { path: 'budget', element: <BudgetPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
