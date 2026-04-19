import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Home } from './pages/Home';
import { Divination } from './pages/Divination';
import './index.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/divination" element={<Divination />} />
        {/* Additional routes like /profile, /login can be added here later */}
      </Routes>
    </Router>
  );
}

export default App;
