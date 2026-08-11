import { BrowserRouter, Route, Routes } from 'react-router-dom';

import Header from './components/Header';
import RepoListPage from './components/RepoListPage';
import WorkspacePage from './components/workspace/WorkspacePage';

export default function App() {
  return (
    <BrowserRouter>
      <Header />
      <Routes>
        <Route path="/" element={<RepoListPage />} />
        <Route path="/repo/:repoId" element={<WorkspacePage />} />
      </Routes>
    </BrowserRouter>
  );
}
