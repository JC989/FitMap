
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  MapPin,
  Dumbbell,
  Accessibility,
  Star,
  Users,
  Building2,
  Database,
  Heart,
  Wrench,
} from 'lucide-react'

import WaveBackground from '../components/WaveBackground'
import './About.css'

const features = [
  {
    icon: MapPin,
    title: 'Discover outdoor gyms',
    description:
      'Find free outdoor fitness areas using an interactive map and location-based search.',
  },
  {
    icon: Dumbbell,
    title: 'Explore equipment',
    description:
      'Filter gyms by equipment type and view available equipment before visiting.',
  },
  {
    icon: Accessibility,
    title: 'Accessible fitness',
    description:
      'Find wheelchair-accessible fitness areas that meet your needs.',
  },
  {
    icon: Star,
    title: 'Ratings and reviews',
    description:
      'View gym ratings and visitor reviews to help choose your next workout location.',
  },
]

const technologies = [
  { name: 'React', role: 'Frontend interface' },
  { name: 'Node.js & Express', role: 'Backend API' },
  { name: 'PostgreSQL', role: 'Relational database' },
  { name: 'Supabase', role: 'Database platform' },
  { name: 'Leaflet', role: 'Interactive maps' },
  { name: 'OpenStreetMap', role: 'Map data' },
]

function About() {
  return (
    <main className="about-page">

      {/* Introduction */}
      <section className="about-hero">
        <WaveBackground color="#447fa5" opacity={0.15} />

        <div className="about-hero-content">
          <span className="about-eyebrow">
            ABOUT FITMAP
          </span>

          <h1>
            Free fitness.
            <br />
            <span>Stronger communities.</span>
          </h1>

          <p>
            FitMap connects people with free outdoor fitness
            spaces, making it easier to discover gyms, explore
            equipment and stay active in their communities.
          </p>

          <Link to="/explore" className="primary-button">
            Explore gyms
            <ArrowRight size={19} />
          </Link>
        </div>
      </section>

      {/* Mission */}
      <section className="about-mission">
        <div className="about-mission-icon">
          <Heart size={48} strokeWidth={1.5} />
        </div>

        <div className="about-mission-content">
          <span className="about-eyebrow">OUR MISSION</span>

          <h2>Fitness should be accessible to everyone.</h2>

          <p>
            Finding a place to exercise should not depend on
            an expensive gym membership. FitMap helps people
            discover public outdoor gyms and make informed
            decisions about where to work out.
          </p>

          <p>
            Our goal is to encourage healthier lifestyles,
            improve awareness of public fitness resources
            and support stronger local communities.
          </p>
        </div>
      </section>

      {/* Available features */}
      <section className="about-features">
        <div className="about-section-heading">
          <span className="about-eyebrow">
            WHAT WE OFFER
          </span>

          <h2>Find the right place to work out.</h2>

          <p>
            Explore outdoor fitness spaces with the
            information you need before your visit.
          </p>
        </div>

        <div className="about-feature-grid">
          {features.map(({ icon: Icon, title, description }) => (
            <article className="about-feature-card" key={title}>
              <div className="about-feature-icon">
                <Icon size={28} strokeWidth={1.7} />
              </div>

              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Community and municipal benefits */}
      <section className="about-community">
        <div className="about-section-heading">
          <span className="about-eyebrow">
            BUILT FOR COMMUNITIES
          </span>

          <h2>More than just a gym finder.</h2>
        </div>

        <div className="about-community-grid">
          <article className="about-community-card">
            <Users size={36} strokeWidth={1.5} />

            <h3>For visitors</h3>

            <p>
              Discover free fitness spaces, compare equipment,
              check accessibility and explore outdoor gyms
              in your area.
            </p>
          </article>

          <article className="about-community-card">
            <Building2 size={36} strokeWidth={1.5} />

            <h3>For municipalities</h3>

            <p>
              FitMap is designed to support equipment inventory
              management, maintenance tracking and data-driven
              decisions about public fitness spaces.
            </p>

            <span className="about-planned-label">
              In development
            </span>
          </article>

          <article className="about-community-card">
            <Wrench size={36} strokeWidth={1.5} />

            <h3>For better facilities</h3>

            <p>
              Planned maintenance reporting and review
              submission features will help communities
              identify issues and improve outdoor gyms.
            </p>

            <span className="about-planned-label">
              Planned features
            </span>
          </article>
        </div>
      </section>

      {/* Technology */}
      <section className="about-technology">
        <div className="about-section-heading">
          <Database size={38} strokeWidth={1.5} />

          <span className="about-eyebrow">
            BEHIND THE PLATFORM
          </span>

          <h2>Powered by data and technology.</h2>

          <p>
            FitMap combines a relational database, backend
            services and an interactive frontend to make
            outdoor gym information easier to access.
          </p>
        </div>

        <div className="about-tech-grid">
          {technologies.map(({ name, role }) => (
            <article className="about-tech-card" key={name}>
              <h3>{name}</h3>
              <p>{role}</p>
            </article>
          ))}
        </div>

        <p className="about-project-note">
          FitMap is a student group project developed for
          CSC 33600 — Database Systems.
        </p>
      </section>

      {/* Call to action */}
      <section className="about-cta">
        <WaveBackground color="#ffffff" opacity={0.16} />

        <div className="about-cta-content">
          <Dumbbell size={42} strokeWidth={1.5} />

          <h2>Your next workout starts here.</h2>

          <p>
            Discover free outdoor fitness spaces
            and explore what your city has to offer.
          </p>

          <Link to="/explore" className="about-cta-button">
            Explore gyms
            <ArrowRight size={19} />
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

export default About
