
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'

import Navbar from './components/Navbar'
import Home from './pages/Home'
import Explore from './pages/Explore'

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
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />

       <Route path="/explore" element={<Explore />} />

        <Route
          path="/about"
          element={
            <PlaceholderPage
              title="About FitMap"
              description="Connecting communities through free outdoor fitness."
            />
          }
        />

        <Route
          path="/municipal"
          element={
            <PlaceholderPage
              title="Municipal Portal"
              description="Manage gyms, equipment and maintenance requests."
            />
          }
        />

<Route
  path="/gyms/:gymId"
  element={
    <PlaceholderPage
      title="Gym Details"
      description="View equipment, reviews and accessibility information."
    />
  }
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
    </BrowserRouter>
  )
}

export default App
