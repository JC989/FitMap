
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  MapPin,
  Star,
  Wrench,
  Building2,
  Dumbbell,
} from 'lucide-react'

import WaveBackground from '../components/WaveBackground'
import './Home.css'

const features = [
  {
    icon: MapPin,
    title: 'Discover',
    description:
      'Explore free outdoor fitness areas and find the right equipment for your workout.',
  },
  {
    icon: Star,
    title: 'Review',
    description:
      'Share your experience and help others find their next outdoor gym.',
  },
  {
    icon: Wrench,
    title: 'Improve',
    description:
      'Report damaged equipment and help keep public fitness spaces in good condition.',
  },
]

function Home() {
  return (
    <main className="home">

      {/* Hero section */}
      <section className="home-hero">
        <WaveBackground color="#447fa5" opacity={0.15} />

        <div className="hero-content">
          <span className="hero-eyebrow">
            YOUR CITY. YOUR GYM.
          </span>

          <h1>
            Fitness without
            <br />
            <span>limits.</span>
          </h1>

          <p>
            Find, rate and keep up with every free outdoor gym,
            with the cities that run them.
          </p>

          <div className="hero-actions">
            <Link to="/explore" className="primary-button">
              Explore gyms
              <ArrowRight size={19} />
            </Link>

            <Link to="/about" className="secondary-button">
              Learn more
            </Link>
          </div>

          <div className="hero-note">
            <MapPin size={17} />
            Free outdoor fitness. Open to everyone.
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-image-placeholder">
            <Dumbbell size={80} strokeWidth={1} />
            <span>FITNESS BEYOND FOUR WALLS</span>
          </div>

          <div className="hero-image-caption">
            <MapPin size={18} />
            <div>
              <strong>Find your next workout.</strong>
              <span>Explore your city's outdoor gyms.</span>
            </div>
          </div>
        </div>
      </section>

      {/* Feature section */}
      <section className="home-features">
        <div className="section-heading">
          <span className="section-eyebrow">HOW IT WORKS</span>
          <h2>Your workout starts here.</h2>
          <p>
            Connecting people with public fitness spaces
            and the communities that maintain them.
          </p>
        </div>

        <div className="feature-grid">
          {features.map(({ icon: Icon, title, description }) => (
            <article className="feature-card" key={title}>
              <div className="feature-icon">
                <Icon size={29} strokeWidth={1.7} />
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Municipal section */}
      <section className="municipal-section">
        <WaveBackground color="#ffffff" opacity={0.16} />

        <div className="municipal-content">
          <Building2 size={35} strokeWidth={1.5} />

          <span className="section-eyebrow">
            FOR MUNICIPALITIES
          </span>

          <h2>Build stronger communities.</h2>

          <p>
            Register outdoor gyms, manage equipment inventories,
            track maintenance requests and understand how your
            public fitness spaces are being used.
          </p>

          <Link to="/municipal" className="municipal-button">
            Municipal portal
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="home-footer">
        <Link to="/" className="footer-logo">
          FitMap
        </Link>

        <p>Free fitness. Stronger communities.</p>

        <span>
          © {new Date().getFullYear()} FitMap
        </span>
      </footer>

    </main>
  )
}

export default Home
