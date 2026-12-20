import { HashRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Curriculum } from './pages/Curriculum';
import { ModulePage } from './pages/ModulePage';
import { LessonPage } from './pages/LessonPage';
import { LabPage, Playground } from './pages/Playground';
import { Build } from './pages/Build';
import { ProgressPage } from './pages/ProgressPage';
import { Glossary } from './pages/Glossary';
import { About } from './pages/About';
import { NotFound } from './pages/NotFound';

/** Hash routing keeps the site working from any static host or straight from the dist folder. */
export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="curriculum" element={<Curriculum />} />
          <Route path="learn/:moduleSlug" element={<ModulePage />} />
          <Route path="learn/:moduleSlug/:slug" element={<LessonPage />} />
          <Route path="playground" element={<Playground />} />
          <Route path="playground/:simId" element={<LabPage />} />
          <Route path="build" element={<Build />} />
          <Route path="progress" element={<ProgressPage />} />
          <Route path="glossary" element={<Glossary />} />
          <Route path="about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
