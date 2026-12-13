
import { useState, useEffect, useCallback } from 'react'
import {
  DollarSign,
  TrendingUp,
  Megaphone,
  CalendarCheck,
  Download,
  RefreshCw,
  Building2,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'

import { reportService } from '../services/reportService'
import './Admin.css'

const COLORS = ['#447fa5', '#91b4ca']

const currency = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(value) || 0)

const formatMonth = (month) =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString(
    'en-US',
    { month: 'short', year: 'numeric' }
  )

function MetricCard({ label, value, description, icon: Icon }) {
  return (
    <div className="admin-metric-card">
      <div className="admin-metric-top">
        <span>{label}</span>

        <div className="admin-metric-icon">
          <Icon size={20} />
        </div>
      </div>

      <h2>{value}</h2>
      <p>{description}</p>
    </div>
  )
}

function Admin() {
  const [commissions, setCommissions] = useState([])
  const [promotions, setPromotions] = useState([])
  const [planTiers, setPlanTiers] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)

  const loadReports = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [commissionData, promotionData, planData] =
        await Promise.all([
          reportService.getCommissions(),
          reportService.getPromotions(),
          reportService.getPlanTiers(),
        ])

      setCommissions(commissionData)
      setPromotions(promotionData)
      setPlanTiers(planData)
      setLastUpdated(new Date())
    } catch (err) {
      setError(err.message || 'Unable to load reports.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadReports()
  }, [loadReports])

  const totalCommission = commissions.reduce(
    (sum, item) => sum + Number(item.fitmap_commission || 0),
    0
  )

  const totalPromotionFees = promotions.reduce(
    (sum, item) => sum + Number(item.total_paid || 0),
    0
  )

  const totalSessions = commissions.reduce(
    (sum, item) => sum + Number(item.sessions || 0),
    0
  )

  const totalTrainerRevenue = commissions.reduce(
    (sum, item) => sum + Number(item.trainer_revenue || 0),
    0
  )

  const totalRevenue = totalCommission + totalPromotionFees

  const totalPromotions = promotions.reduce(
    (sum, item) => sum + Number(item.promotions || 0),
    0
  )

  const activePromotions = promotions.reduce(
    (sum, item) => sum + Number(item.running_now || 0),
    0
  )

  const totalMunicipalities = planTiers.reduce(
    (sum, item) => sum + Number(item.cities || 0),
    0
  )

  const totalGyms = planTiers.reduce(
    (sum, item) => sum + Number(item.gyms || 0),
    0
  )

  const totalFeaturedGyms = planTiers.reduce(
    (sum, item) => sum + Number(item.featured_gyms || 0),
    0
  )

  const revenueBreakdown = [
    {
      name: 'Promotional Fees',
      value: totalPromotionFees,
    },
    {
      name: 'Trainer Commissions',
      value: totalCommission,
    },
  ]

  const monthlyData = commissions.map((item) => ({
    month: formatMonth(item.month),
    commission: Number(item.fitmap_commission || 0),
  }))

  function exportReport() {
    const rows = [
      ['FitMap Financial Report'],
      ['Generated', new Date().toLocaleString()],
      [],
      ['Revenue Summary', 'Amount (USD)'],
      ['Trainer Commissions', totalCommission.toFixed(2)],
      ['Recorded Promotional Fees', totalPromotionFees.toFixed(2)],
      ['Total Recorded Platform Revenue', totalRevenue.toFixed(2)],
      ['Gross Trainer Booking Revenue', totalTrainerRevenue.toFixed(2)],
      ['Completed Trainer Sessions', totalSessions],
      [],
      ['Monthly Trainer Commission Report'],
      ['Month', 'Sessions', 'Trainer Revenue', 'FitMap Commission'],
      ...commissions.map((item) => [
        item.month,
        item.sessions,
        item.trainer_revenue,
        item.fitmap_commission,
      ]),
      [],
      ['Business Promotion Report'],
      ['Business', 'Promotions', 'Active Promotions', 'Recorded Fees'],
      ...promotions.map((item) => [
        item.business,
        item.promotions,
        item.running_now,
        item.total_paid,
      ]),
      [],
      ['Municipal Membership Report'],
      ['Plan Tier', 'Municipalities', 'Gyms', 'Featured Gyms'],
      ...planTiers.map((item) => [
        item.plan_tier,
        item.cities,
        item.gyms,
        item.featured_gyms,
      ]),
    ]

    const csv = rows
      .map((row) =>
        row
          .map((value) => {
            let safeValue = String(value ?? '')

            if (
              typeof value === 'string' &&
              /^[=+\-@\t\r\n]/.test(safeValue)
            ) {
              safeValue = "'" + safeValue
            }

            return `"${safeValue.replace(/"/g, '""')}"`
          })
          .join(',')
      )
      .join('\r\n')

    const blob = new Blob(['\uFEFF', csv], {
      type: 'text/csv;charset=utf-8;',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `fitmap-financial-report-${
      new Date().toISOString().split('T')[0]
    }.csv`

    document.body.appendChild(link)
    link.click()
    link.remove()

    URL.revokeObjectURL(url)
  }

  return (
    <main className="admin-page">

      {/* Dashboard header */}
      <header className="admin-header">
        <div>
          <div className="admin-eyebrow">
            <ShieldCheck size={16} />
            FITMAP DEVELOPER PORTAL
          </div>

          <h1>Revenue Dashboard</h1>

          <p>
            Monitor platform earnings, business promotions,
            and municipal membership activity.
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            className="admin-button admin-button-secondary"
            onClick={loadReports}
            disabled={loading}
          >
            <RefreshCw
              size={17}
              className={loading ? 'admin-spinning' : ''}
            />
            Refresh
          </button>

          <button
            className="admin-button admin-button-primary"
            onClick={exportReport}
            disabled={loading || Boolean(error)}
          >
            <Download size={17} />
            Export Report
          </button>
        </div>
      </header>

      {lastUpdated && (
        <p className="admin-last-updated">
          Last updated: {lastUpdated.toLocaleString()}
        </p>
      )}

      {error && (
        <div className="admin-error">
          <AlertCircle size={20} />
          <span>{error}</span>

          <button onClick={loadReports}>
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <div className="admin-loading">
          <RefreshCw size={28} className="admin-spinning" />
          <p>Loading financial reports...</p>
        </div>
      ) : !error && (
        <>
          {/* Financial summary */}
          <section className="admin-section">
            <div className="admin-section-heading">
              <h2>Financial Overview</h2>
              <p>Recorded earnings across platform revenue streams.</p>
            </div>

            <div className="admin-metrics-grid">
              <MetricCard
                label="Total Recorded Revenue"
                value={currency(totalRevenue)}
                description="Commissions and promotional fees"
                icon={DollarSign}
              />

              <MetricCard
                label="Trainer Commissions"
                value={currency(totalCommission)}
                description={`${currency(totalTrainerRevenue)} in gross bookings`}
                icon={TrendingUp}
              />

              <MetricCard
                label="Promotional Fees"
                value={currency(totalPromotionFees)}
                description={`${totalPromotions} business promotions`}
                icon={Megaphone}
              />

              <MetricCard
                label="Completed Sessions"
                value={totalSessions}
                description="Completed trainer bookings"
                icon={CalendarCheck}
              />
            </div>
          </section>

          {/* Financial charts */}
          <section className="admin-charts-grid">
            <div className="admin-panel">
              <h3>Monthly Trainer Commissions</h3>

              <p className="admin-panel-description">
                Platform commission from completed sessions.
              </p>

              <div className="admin-chart">
                {monthlyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e5edf3"
                      />

                      <XAxis
                        dataKey="month"
                        tickLine={false}
                        axisLine={false}
                      />

                      <YAxis
                        tickFormatter={(value) => `$${value}`}
                        tickLine={false}
                        axisLine={false}
                      />

                      <Tooltip
                        formatter={(value) => [
                          currency(value),
                          'Commission',
                        ]}
                      />

                      <Bar
                        dataKey="commission"
                        fill="#447fa5"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={70}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="admin-empty">
                    No commission records available.
                  </div>
                )}
              </div>
            </div>

            <div className="admin-panel">
              <h3>Revenue Breakdown</h3>

              <p className="admin-panel-description">
                Distribution of recorded platform revenue.
              </p>

              <div className="admin-chart">
                {totalRevenue > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={revenueBreakdown}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={65}
                        outerRadius={95}
                        paddingAngle={3}
                      >
                        {revenueBreakdown.map((item, index) => (
                          <Cell
                            key={item.name}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>

                      <Tooltip
                        formatter={(value) => currency(value)}
                      />

                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="admin-empty">
                    No revenue records available.
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Monthly commission report */}
          <section className="admin-panel">
            <h3>Trainer Commission Report</h3>

            <p className="admin-panel-description">
              Monthly booking activity and FitMap's commission.
            </p>

            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Completed Sessions</th>
                    <th>Gross Booking Revenue</th>
                    <th>FitMap Commission</th>
                  </tr>
                </thead>

                <tbody>
                  {commissions.map((item) => (
                    <tr key={item.month}>
                      <td>{formatMonth(item.month)}</td>
                      <td>{item.sessions}</td>
                      <td>{currency(item.trainer_revenue)}</td>
                      <td className="admin-money">
                        {currency(item.fitmap_commission)}
                      </td>
                    </tr>
                  ))}

                  {commissions.length === 0 && (
                    <tr>
                      <td colSpan={4}>No commission records.</td>
                    </tr>
                  )}
                </tbody>

                <tfoot>
                  <tr>
                    <td>Total</td>
                    <td>{totalSessions}</td>
                    <td>{currency(totalTrainerRevenue)}</td>
                    <td>{currency(totalCommission)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          {/* Business promotions */}
          <section className="admin-panel">
            <h3>Business Promotion Report</h3>

            <p className="admin-panel-description">
              Promotional activity and recorded fees by business.
            </p>

            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Business</th>
                    <th>Total Promotions</th>
                    <th>Currently Active</th>
                    <th>Recorded Fees</th>
                  </tr>
                </thead>

                <tbody>
                  {promotions.map((item) => (
                    <tr key={item.business}>
                      <td>{item.business.replace(/_/g, ' ')}</td>
                      <td>{item.promotions}</td>

                      <td>
                        <span className="admin-status">
                          {item.running_now} active
                        </span>
                      </td>

                      <td className="admin-money">
                        {currency(item.total_paid)}
                      </td>
                    </tr>
                  ))}

                  {promotions.length === 0 && (
                    <tr>
                      <td colSpan={4}>No promotion records.</td>
                    </tr>
                  )}
                </tbody>

                <tfoot>
                  <tr>
                    <td>Total</td>
                    <td>{totalPromotions}</td>
                    <td>{activePromotions}</td>
                    <td>{currency(totalPromotionFees)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          {/* Municipal memberships */}
          <section className="admin-section">
            <div className="admin-section-heading">
              <h2>Municipal Memberships</h2>
              <p>Municipal participation and membership distribution.</p>
            </div>

            <div className="admin-membership-grid">
              <MetricCard
                label="Municipalities"
                value={totalMunicipalities}
                description="Registered municipal entities"
                icon={Building2}
              />

              <MetricCard
                label="Registered Gyms"
                value={totalGyms}
                description="Across all membership plans"
                icon={Building2}
              />

              <MetricCard
                label="Featured Gyms"
                value={totalFeaturedGyms}
                description="Featured municipal listings"
                icon={TrendingUp}
              />
            </div>
          </section>

          <section className="admin-panel">
            <h3>Membership Tier Report</h3>

            <p className="admin-panel-description">
              Gym listings and featured placements by membership tier.
            </p>

            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Membership Tier</th>
                    <th>Municipalities</th>
                    <th>Registered Gyms</th>
                    <th>Featured Gyms</th>
                  </tr>
                </thead>

                <tbody>
                  {planTiers.map((item) => (
                    <tr key={item.plan_tier}>
                      <td>
                        <span
                          className={`admin-plan admin-plan-${item.plan_tier}`}
                        >
                          {item.plan_tier}
                        </span>
                      </td>

                      <td>{item.cities}</td>
                      <td>{item.gyms}</td>
                      <td>{item.featured_gyms}</td>
                    </tr>
                  ))}

                  {planTiers.length === 0 && (
                    <tr>
                      <td colSpan={4}>No membership records.</td>
                    </tr>
                  )}
                </tbody>

                <tfoot>
                  <tr>
                    <td>Total</td>
                    <td>{totalMunicipalities}</td>
                    <td>{totalGyms}</td>
                    <td>{totalFeaturedGyms}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          <div className="admin-report-note">
            <ShieldCheck size={18} />

            <p>
              Reports are generated from FitMap's database.
              Promotional fees represent recorded amounts, not
              independently verified payments. Membership revenue
              is excluded from financial totals.
            </p>
          </div>
        </>
      )}
    </main>
  )
}

export default Admin
