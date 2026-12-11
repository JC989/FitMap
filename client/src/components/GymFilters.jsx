function GymFilters({
  equipmentTypes,
  selectedEquipment,
  setSelectedEquipment,
  accessibleOnly,
  setAccessibleOnly,
  featuredOnly,
  setFeaturedOnly,
  onReset
}) {
  return (
    <div className="gym-filters">

      <div className="filter-group">
        <label htmlFor="equipment-filter">Equipment</label>

        <select
          id="equipment-filter"
          value={selectedEquipment}
          onChange={(e) => setSelectedEquipment(e.target.value)}
        >
          <option value="">All Equipment</option>

          {equipmentTypes.map((equipment) => (
            <option
              key={equipment.equipment_type_id}
              value={equipment.name}
            >
              {equipment.name}
            </option>
          ))}
        </select>
      </div>

      <label className="filter-checkbox">
        <input
          type="checkbox"
          checked={accessibleOnly}
          onChange={(e) => setAccessibleOnly(e.target.checked)}
        />
        Wheelchair Accessible
      </label>

      <label className="filter-checkbox">
        <input
          type="checkbox"
          checked={featuredOnly}
          onChange={(e) => setFeaturedOnly(e.target.checked)}
        />
        Featured Gyms
      </label>

      <button
        type="button"
        className="reset-button"
        onClick={onReset}
      >
        Clear Filters
      </button>

    </div>
  );
}

export default GymFilters;