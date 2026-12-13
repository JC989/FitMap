
import { ChartNoAxesCombined, ExternalLink } from 'lucide-react'
import './TableauDashboard.css'

const TABLEAU_URL =
  'https://public.tableau.com/views/FitMapOperations_17971029098930/FitMapOperations'

function TableauDashboard() {
  return (
    <section className="tableau-dashboard">
      <div className="tableau-header">
        <div className="tableau-heading">
          <div className="tableau-icon">
            <ChartNoAxesCombined size={24} />
          </div>

          <div>
            <h2>FitMap Operations Analytics</h2>
            <p>Interactive data visualizations powered by Tableau.</p>
          </div>
        </div>

        <a
          href={TABLEAU_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="tableau-external-link"
        >
          Open in Tableau
          <ExternalLink size={16} />
        </a>
      </div>

      <div className="tableau-description">
        Explore operational trends and insights across the FitMap
        network through the interactive dashboard below.
      </div>

      <div className="tableau-embed-container">
        <tableau-viz
          id="fitmap-operations-viz"
          src={TABLEAU_URL}
          width="100%"
          height="800"
          toolbar="bottom"
          hide-tabs=""
        />
      </div>

      <div className="tableau-footer">
        <span>Powered by Tableau Public</span>
        <span>Published operations dashboard</span>
      </div>
    </section>
  )
}

export default TableauDashboard
