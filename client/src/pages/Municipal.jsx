
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { municipalService } from '../services/municipalService';
import { gymService } from '../services/gymService';
import './Municipal.css';

const tabs = [
  'Overview',
  'Gyms',
  'Inventory',
  'Maintenance',
  'Analytics',
];

function formatLabel(value) {
  if (!value) return 'Not available';

  return String(value)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value) {
  if (!value) return '—';

  return new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function StatusBadge({ value }) {
  return (
    <span className={`municipal-status status-${value}`}>
      {formatLabel(value)}
    </span>
  );
}

function StatCard({ label, value, description }) {
  return (
    <article className="municipal-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{description}</small>
    </article>
  );
}

function EmptyState({ message }) {
  return <div className="municipal-empty">{message}</div>;
}

function Municipal() {
  const [municipalities, setMunicipalities] = useState([]);
  const [gyms, setGyms] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [equipmentTypes, setEquipmentTypes] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [repairQueue, setRepairQueue] = useState([]);

  const [selectedId, setSelectedId] = useState('');
  const [activeTab, setActiveTab] = useState('Overview');
  const [loading, setLoading] = useState(true);
  const [queueLoading, setQueueLoading] = useState(false);
  const [error, setError] = useState('');
  const [queueError, setQueueError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  // Load dashboard data from the existing backend.
  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      setLoading(true);
      setError('');

      try {
        const [
          municipalData,
          gymData,
          inventoryData,
          equipmentData,
          maintenanceData,
          analyticsData,
        ] = await Promise.all([
          municipalService.getAll(),
          gymService.getAll(),
          municipalService.getInventory(),
          municipalService.getEquipmentTypes(),
          municipalService.getMaintenanceRequests(),
          municipalService.getEquipmentDemand(),
        ]);

        if (cancelled) return;

        setMunicipalities(municipalData);
        setGyms(gymData);
        setInventory(inventoryData);
        setEquipmentTypes(equipmentData);
        setMaintenance(maintenanceData);
        setAnalytics(analyticsData);

        setSelectedId((current) =>
          municipalData.some(
            (item) => String(item.municipal_id) === current
          )
            ? current
            : String(municipalData[0]?.municipal_id ?? '')
        );
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load dashboard.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // Load the repair queue for the selected municipality.
  useEffect(() => {
    if (!selectedId) return;

    let cancelled = false;

    async function loadRepairQueue() {
      setQueueLoading(true);
      setQueueError('');
      setRepairQueue([]);

      try {
        const data =
          await municipalService.getRepairQueue(selectedId);

        if (!cancelled) setRepairQueue(data);
      } catch (err) {
        if (!cancelled) {
          setQueueError(
            err.message || 'Unable to load repair queue.'
          );
        }
      } finally {
        if (!cancelled) setQueueLoading(false);
      }
    }

    loadRepairQueue();

    return () => {
      cancelled = true;
    };
  }, [selectedId, refreshKey]);

  const municipality = municipalities.find(
    (item) => String(item.municipal_id) === selectedId
  );

  const municipalGyms = gyms.filter(
    (gym) => String(gym.municipal_id) === selectedId
  );

  const gymIds = new Set(
    municipalGyms.map((gym) => String(gym.gym_id))
  );

  const municipalInventory = inventory.filter(
    (item) => gymIds.has(String(item.gym_id))
  );

  const municipalMaintenance = maintenance.filter(
    (item) => gymIds.has(String(item.gym_id))
  );

  const gymNames = new Map(
    gyms.map((gym) => [String(gym.gym_id), gym.name])
  );

  const equipmentNames = new Map(
    equipmentTypes.map((item) => [
      String(item.equipment_type_id),
      item.name,
    ])
  );

  const totalUnits = municipalInventory.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  );

  const accessibleGyms = municipalGyms.filter(
    (gym) => gym.wheelchair_accessible
  ).length;

  const openRequests = municipalMaintenance.filter(
    (item) => item.status === 'open'
  ).length;

  const scheduledRequests = municipalMaintenance.filter(
    (item) => item.status === 'scheduled'
  ).length;

  const resolvedRequests = municipalMaintenance.filter(
    (item) => item.status === 'resolved'
  ).length;

  const activeRequests = openRequests + scheduledRequests;

  const conditions = [
    'good',
    'fair',
    'needs_repair',
    'out_of_service',
  ].map((condition) => ({
    condition,
    quantity: municipalInventory
      .filter((item) => item.condition === condition)
      .reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
      ),
  }));

  function renderRepairQueue() {
    if (queueLoading) {
      return <EmptyState message="Loading repair queue..." />;
    }

    if (queueError) {
      return <EmptyState message={queueError} />;
    }

    if (!repairQueue.length) {
      return <EmptyState message="No active repair requests." />;
    }

    return (
      <div className="municipal-repair-list">
        {repairQueue.map((request) => (
          <article
            className="municipal-repair-card"
            key={request.request_id}
          >
            <div className="municipal-repair-heading">
              <small>Request #{request.request_id}</small>
              <StatusBadge value={request.status} />
            </div>

            <h3>{request.gym}</h3>
            <p>{request.equipment}</p>
            <StatusBadge value={request.condition} />
            <p>{request.description}</p>

            <div className="municipal-repair-meta">
              <span>{request.days_open} days open</span>
              <span>
                Scheduled: {formatDate(request.scheduled_for)}
              </span>
            </div>
          </article>
        ))}
      </div>
    );
  }

  return (
    <main className="municipal-page">
      <section className="municipal-hero">
        <div className="municipal-container">
          <span className="municipal-eyebrow">
            FITMAP / MUNICIPAL PORTAL
          </span>

          <h1>Municipal Dashboard</h1>

          <p>
            Monitor outdoor fitness facilities, equipment
            inventory, and maintenance requests.
          </p>
        </div>
      </section>

      <div className="municipal-container municipal-content">
        <div className="municipal-toolbar">
          <div className="municipal-selector">
            <label htmlFor="municipality">
              Select municipality
            </label>

            <select
              id="municipality"
              value={selectedId}
              disabled={loading || !municipalities.length}
              onChange={(event) =>
                setSelectedId(event.target.value)
              }
            >
              {!municipalities.length && (
                <option value="">No municipalities</option>
              )}

              {municipalities.map((item) => (
                <option
                  key={item.municipal_id}
                  value={item.municipal_id}
                >
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="municipal-refresh"
            disabled={loading}
            onClick={() => setRefreshKey((key) => key + 1)}
          >
            {loading ? 'Loading...' : 'Refresh Data'}
          </button>
        </div>

        <p className="municipal-notice">
          Read-only dashboard preview. Selecting a municipality
          does not authenticate an administrator.
        </p>

        {loading ? (
          <EmptyState message="Loading municipal dashboard..." />
        ) : error ? (
          <div className="municipal-error" role="alert">
            {error}
          </div>
        ) : !municipality ? (
          <EmptyState message="No municipal organization found." />
        ) : (
          <>
            <section className="municipal-organization">
              <div>
                <h2>{municipality.name}</h2>
                <p>{formatLabel(municipality.entity_type)}</p>
              </div>

              <span className="municipal-plan">
                {formatLabel(municipality.plan_tier)} Plan
              </span>
            </section>

            <section className="municipal-stats">
              <StatCard
                label="Registered Gyms"
                value={municipalGyms.length}
                description="Managed fitness facilities"
              />

              <StatCard
                label="Equipment Units"
                value={totalUnits}
                description="Total installed equipment"
              />

              <StatCard
                label="Active Repairs"
                value={activeRequests}
                description="Open and scheduled requests"
              />

              <StatCard
                label="Accessible Gyms"
                value={accessibleGyms}
                description="Wheelchair-accessible facilities"
              />
            </section>

            <nav
              className="municipal-tabs"
              aria-label="Dashboard sections"
            >
              {tabs.map((tab) => (
                <button
                  type="button"
                  key={tab}
                  className={activeTab === tab ? 'active' : ''}
                  aria-pressed={activeTab === tab}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab}
                </button>
              ))}
            </nav>

            {activeTab === 'Overview' && (
              <>
                <div className="municipal-overview-grid">
                  <section className="municipal-panel">
                    <h2>Maintenance Overview</h2>

                    {[
                      ['open', openRequests],
                      ['scheduled', scheduledRequests],
                      ['resolved', resolvedRequests],
                    ].map(([status, count]) => (
                      <div
                        className="municipal-metric"
                        key={status}
                      >
                        <div className="municipal-metric-label">
                          <span>{formatLabel(status)}</span>
                          <strong>{count}</strong>
                        </div>

                        <div className="municipal-progress">
                          <div
                            className={`municipal-progress-fill fill-${status}`}
                            style={{
                              width: `${
                                municipalMaintenance.length
                                  ? (count /
                                      municipalMaintenance.length) *
                                    100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </section>

                  <section className="municipal-panel">
                    <h2>Equipment Conditions</h2>

                    {conditions.map((item) => (
                      <div
                        className="municipal-metric"
                        key={item.condition}
                      >
                        <div className="municipal-metric-label">
                          <span>
                            {formatLabel(item.condition)}
                          </span>
                          <strong>{item.quantity}</strong>
                        </div>

                        <div className="municipal-progress">
                          <div
                            className={`municipal-progress-fill fill-${item.condition}`}
                            style={{
                              width: `${
                                totalUnits
                                  ? (item.quantity / totalUnits) *
                                    100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </section>
                </div>

                <section className="municipal-panel">
                  <h2>Active Repair Queue</h2>
                  {renderRepairQueue()}
                </section>
              </>
            )}

            {activeTab === 'Gyms' && (
              <section className="municipal-panel">
                <h2>Registered Gyms</h2>

                {!municipalGyms.length ? (
                  <EmptyState message="No registered gyms." />
                ) : (
                  <div className="municipal-table-wrapper">
                    <table className="municipal-table">
                      <thead>
                        <tr>
                          <th>Gym</th>
                          <th>Location</th>
                          <th>Accessibility</th>
                          <th>Featured</th>
                          <th>Details</th>
                        </tr>
                      </thead>

                      <tbody>
                        {municipalGyms.map((gym) => (
                          <tr key={gym.gym_id}>
                            <td>{gym.name}</td>
                            <td>
                              {gym.city}, {gym.state}{' '}
                              {gym.zip_code}
                            </td>
                            <td>
                              {gym.wheelchair_accessible
                                ? 'Accessible'
                                : 'Not accessible'}
                            </td>
                            <td>
                              {gym.is_featured ? 'Yes' : 'No'}
                            </td>
                            <td>
                              <Link to={`/gyms/${gym.gym_id}`}>
                                View Gym
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {activeTab === 'Inventory' && (
              <section className="municipal-panel">
                <h2>Equipment Inventory</h2>

                {!municipalInventory.length ? (
                  <EmptyState message="No equipment records." />
                ) : (
                  <div className="municipal-table-wrapper">
                    <table className="municipal-table">
                      <thead>
                        <tr>
                          <th>Gym</th>
                          <th>Equipment</th>
                          <th>Quantity</th>
                          <th>Condition</th>
                          <th>Last Updated</th>
                        </tr>
                      </thead>

                      <tbody>
                        {municipalInventory.map((item) => (
                          <tr
                            key={`${item.gym_id}-${item.equipment_type_id}`}
                          >
                            <td>
                              {gymNames.get(String(item.gym_id)) ||
                                'Unknown gym'}
                            </td>
                            <td>
                              {equipmentNames.get(
                                String(item.equipment_type_id)
                              ) || 'Unknown equipment'}
                            </td>
                            <td>{item.quantity}</td>
                            <td>
                              <StatusBadge value={item.condition} />
                            </td>
                            <td>
                              {formatDate(item.last_updated)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {activeTab === 'Maintenance' && (
              <>
                <section className="municipal-panel">
                  <h2>Active Repair Queue</h2>
                  {renderRepairQueue()}
                </section>

                <section className="municipal-panel">
                  <h2>Maintenance History</h2>

                  {!municipalMaintenance.length ? (
                    <EmptyState message="No maintenance requests." />
                  ) : (
                    <div className="municipal-table-wrapper">
                      <table className="municipal-table">
                        <thead>
                          <tr>
                            <th>ID</th>
                            <th>Gym</th>
                            <th>Equipment</th>
                            <th>Description</th>
                            <th>Status</th>
                            <th>Reported</th>
                            <th>Scheduled</th>
                            <th>Resolved</th>
                          </tr>
                        </thead>

                        <tbody>
                          {municipalMaintenance.map((item) => (
                            <tr key={item.request_id}>
                              <td>#{item.request_id}</td>
                              <td>
                                {gymNames.get(
                                  String(item.gym_id)
                                )}
                              </td>
                              <td>
                                {equipmentNames.get(
                                  String(item.equipment_type_id)
                                )}
                              </td>
                              <td>{item.description}</td>
                              <td>
                                <StatusBadge value={item.status} />
                              </td>
                              <td>{formatDate(item.created_at)}</td>
                              <td>
                                {formatDate(item.scheduled_for)}
                              </td>
                              <td>
                                {formatDate(item.resolved_at)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            )}

            {activeTab === 'Analytics' && (
              <>
                <section className="municipal-panel">
                  <h2>Equipment Availability by Location</h2>

                  <p className="municipal-muted">
                    Network-wide report covering all municipalities.
                    These figures represent installed equipment,
                    not measured visitor demand.
                  </p>

                  {!analytics.length ? (
                    <EmptyState message="No analytics records." />
                  ) : (
                    <div className="municipal-table-wrapper">
                      <table className="municipal-table">
                        <thead>
                          <tr>
                            <th>City</th>
                            <th>Equipment</th>
                            <th>Total Units</th>
                            <th>Broken Units</th>
                          </tr>
                        </thead>

                        <tbody>
                          {analytics.map((item) => (
                            <tr
                              key={`${item.city}-${item.equipment}`}
                            >
                              <td>{item.city}</td>
                              <td>{item.equipment}</td>
                              <td>{item.total_units}</td>
                              <td>{item.broken_units}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="municipal-panel">
                  <h2>Tableau Operations Dashboard</h2>

                  <p>
                    Explore gym popularity, maintenance trends,
                    and visitor ratings through the FitMap
                    Tableau operations dashboard.
                  </p>

                  <p className="municipal-muted">
                    Online dashboard link pending publication.
                  </p>
                </section>
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}

export default Municipal;
