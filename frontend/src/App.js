import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Analyzer from './pages/Analyzer';
import Playbook from './pages/Playbook';
import Observability from './pages/Observability';
import Posts from './pages/Posts';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="analyze" element={<Analyzer />} />
          <Route path="playbook" element={<Playbook />} />
          <Route path="posts" element={<Posts />} />
          <Route path="observability" element={<Observability />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
