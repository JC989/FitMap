
import { Dumbbell } from 'lucide-react'
import './EquipmentList.css'

const conditionLabels = {
  good: 'Good',
  fair: 'Fair',
  needs_repair: 'Needs repair',
  out_of_service: 'Out of service',
}

function EquipmentList({ equipment = [] }) {
  if (equipment.length === 0) {
    return (
      <div className="equipment-empty">
        <Dumbbell size={30} />
        <p>No equipment information available yet.</p>
      </div>
    )
  }

  return (
    <div className="equipment-list">
      {equipment.map((item) => (
        <article
          className="equipment-item"
          key={item.equipment_type_id}
        >
          <div className="equipment-icon">
            <Dumbbell size={24} strokeWidth={1.7} />
          </div>

          <div className="equipment-info">
            <h3>{item.name}</h3>

            {item.category && (
              <p>{item.category}</p>
            )}

            <span className="equipment-quantity">
              Quantity: {item.quantity}
            </span>
          </div>

          <span
            className={`equipment-condition ${
              item.condition || 'unknown'
            }`}
          >
            {conditionLabels[item.condition] ||
              'Unknown'}
          </span>
        </article>
      ))}
    </div>
  )
}

export default EquipmentList
