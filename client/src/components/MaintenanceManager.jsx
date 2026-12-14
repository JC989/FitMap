import { useState } from 'react'

import {
  Search,
  Eye,
  CalendarDays,
  CheckCircle,
  ClipboardList,
  Clock,
  AlertCircle,
} from 'lucide-react'

import MaintenanceActionModal from './MaintenanceActionModal'
import './MaintenanceManager.css'

function MaintenanceManager({
  requests = [],
  gymNames,
  equipmentNames,
  canManage = false,
  onRefresh,
}) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [activeModal, setActiveModal] = useState(null)

  function getGymName(request) {
    return (
      gymNames.get(String(request.gym_id)) ||
      'Unknown gym'
    )
  }

  function getEquipmentName(request) {
    return (
      equipmentNames.get(
        String(request.equipment_type_id)
      ) || 'Unknown equipment'
    )
  }

  function formatDate(value) {
    if (!value) return '—'

    const date = new Date(value)

    return Number.isNaN(date.getTime())
      ? '—'
      : date.toLocaleDateString()
  }

  const stats = [
    {
      label: 'Open requests',
      count: requests.filter(
        (item) => item.status === 'open'
      ).length,
      icon: AlertCircle,
      status: 'open',
    },
    {
      label: 'Scheduled',
      count: requests.filter(
        (item) => item.status === 'scheduled'
      ).length,
      icon: Clock,
      status: 'scheduled',
    },
    {
      label: 'Resolved',
      count: requests.filter(
        (item) => item.status === 'resolved'
      ).length,
      icon: CheckCircle,
      status: 'resolved',
    },
  ]

  const query = search.trim().toLowerCase()

  const filteredRequests = requests.filter((request) => {
    const matchesStatus =
      statusFilter === 'all' ||
      request.status === statusFilter

    const searchableText = [
      request.request_id,
      getGymName(request),
      getEquipmentName(request),
      request.description,
      request.status,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    const matchesSearch = searchableText.includes(query)

    return matchesStatus && matchesSearch
  })

  function openModal(request, action) {
    setActiveModal({ request, action })
  }

  return (
    <section className="municipal-panel maintenance-manager">

      <div className="maintenance-manager-header">
        <div>
          <h2>Maintenance Management</h2>

          <p>
            Review, schedule and manage equipment
            maintenance requests.
          </p>
        </div>

        <ClipboardList size={28} />
      </div>

      <div className="maintenance-manager-notice">
        {canManage
          ? 'Schedule repairs and resolve completed maintenance requests.'
          : 'Read-only access. Municipal administrators manage repairs.'}
      </div>

      <div className="maintenance-manager-stats">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <button
              type="button"
              key={stat.status}
              aria-pressed={statusFilter === stat.status}
              className={`maintenance-stat ${
                statusFilter === stat.status
                  ? 'maintenance-stat-active'
                  : ''
              }`}
              onClick={() =>
                setStatusFilter(
                  statusFilter === stat.status
                    ? 'all'
                    : stat.status
                )
              }
            >
              <div className="maintenance-stat-heading">
                <span>{stat.label}</span>
                <Icon size={20} />
              </div>

              <strong>{stat.count}</strong>
            </button>
          )
        })}
      </div>

      <div className="maintenance-manager-toolbar">

        <div className="maintenance-search">
          <Search size={19} />

          <input
            type="search"
            aria-label="Search maintenance requests"
            placeholder="Search gyms, equipment or issues..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <select
          aria-label="Filter maintenance status"
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value)
          }
        >
          <option value="all">All statuses</option>
          <option value="open">Open</option>
          <option value="scheduled">Scheduled</option>
          <option value="resolved">Resolved</option>
        </select>

        <button
          type="button"
          className="maintenance-clear-button"
          onClick={() => {
            setSearch('')
            setStatusFilter('all')
          }}
        >
          Clear filters
        </button>
      </div>

      <p className="maintenance-results-count">
        Showing {filteredRequests.length} of{' '}
        {requests.length} requests
      </p>

      {filteredRequests.length === 0 ? (
        <div className="municipal-empty">
          {requests.length === 0
            ? 'No maintenance requests available.'
            : 'No requests match your current filters.'}
        </div>
      ) : (
        <div className="municipal-table-wrapper">
          <table className="municipal-table maintenance-table">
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
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredRequests.map((request) => (
                <tr key={request.request_id}>
                  <td>#{request.request_id}</td>

                  <td>{getGymName(request)}</td>

                  <td>{getEquipmentName(request)}</td>

                  <td className="maintenance-description-cell">
                    {request.description}
                  </td>

                  <td>
                    <span
                      className={`municipal-status status-${request.status}`}
                    >
                      {request.status?.replaceAll('_', ' ')}
                    </span>
                  </td>

                  <td>{formatDate(request.created_at)}</td>

                  <td>{formatDate(request.scheduled_for)}</td>

                  <td>{formatDate(request.resolved_at)}</td>

                  <td>
                    <div className="maintenance-row-actions">

                      <button
                        type="button"
                        className="maintenance-action-button"
                        onClick={() =>
                          openModal(request, 'details')
                        }
                      >
                        <Eye size={15} />
                        Details
                      </button>

                      {canManage && request.status === 'open' && (
                        <button
                          type="button"
                          className="maintenance-action-button"
                          onClick={() =>
                            openModal(request, 'schedule')
                          }
                        >
                          <CalendarDays size={15} />
                          Schedule
                        </button>
                      )}

                      {canManage && ['open', 'scheduled'].includes(
                        request.status
                      ) && (
                        <button
                          type="button"
                          className="maintenance-action-button resolve-button"
                          onClick={() =>
                            openModal(request, 'resolve')
                          }
                        >
                          <CheckCircle size={15} />
                          Resolve
                        </button>
                      )}

                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeModal && (
        <MaintenanceActionModal
          request={activeModal.request}
          gymName={getGymName(activeModal.request)}
          equipmentName={getEquipmentName(activeModal.request)}
          action={activeModal.action}
          onClose={() => setActiveModal(null)}
          onSuccess={() => {
            setActiveModal(null)
            onRefresh()
          }}
        />
      )}

    </section>
  )
}

export default MaintenanceManager
