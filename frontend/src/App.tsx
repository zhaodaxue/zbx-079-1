import { Routes, Route } from 'react-router-dom';
import Layout from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import Inventory from '@/pages/Inventory';
import StockIn from '@/pages/StockIn';
import Pickup from '@/pages/Pickup';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/inventory" element={<Inventory />} />
        <Route path="/stock-in" element={<StockIn />} />
        <Route path="/pickup" element={<Pickup />} />
      </Routes>
    </Layout>
  );
}
