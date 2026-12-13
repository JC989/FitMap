
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'

import Navbar from './components/Navbar'
import Home from './pages/Home'
import Explore from './pages/Explore'
import GymDetails from './pages/GymDetails'
import About from './pages/About'
import Municipal from './pages/Municipal'
import Admin from './pages/Admin'
import Login from './pages/Login'

import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'

import './App.css'

function PlaceholderPage({ title, description }) {
  return (
    <main className="placeholder-page">
      <span className="section-eyebrow">FITMAP</span>

      <h1>{title}</h1>

      <p>{description}</p>

      <span className="development-label">
        Currently in development
      </span>

      <Link to="/" className="primary-button">
        Back to home
      </Link>
    </main>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Navbar />

        <Routes>
          <Route path="/" element={<Home />} />

          <Route path="/explore" element={<Explore />} />

          <Route path="/about" element={<About />} />

          <Route path="/login" element={<Login />} />

          <Route
            path="/municipal"
            element={
              <ProtectedRoute
                roles={['municipal_admin', 'developer']}
              >
                <Municipal />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['developer']}>
                <Admin />
              </ProtectedRoute>
            }
          />

          <Route
            path="/gyms/:gymId"
            element={<GymDetails />}
          />

          <Route
            path="*"
            element={
              <PlaceholderPage
                title="Page not found"
                description="The page you are looking for does not exist."
              />
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
