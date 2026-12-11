// Temporary equipment data based on fitmap_seed.sql.
// This will be replaced with backend API data during integration.

export const sampleEquipmentTypes = [
  { equipment_type_id: 1, name: "Pull-up Bar", category: "strength" },
  { equipment_type_id: 2, name: "Parallel Dip Bars", category: "strength" },
  { equipment_type_id: 3, name: "Sit-up Bench", category: "core" },
  { equipment_type_id: 4, name: "Monkey Bars", category: "strength" },
  { equipment_type_id: 5, name: "Elliptical", category: "cardio" },
  { equipment_type_id: 6, name: "Leg Press", category: "strength" },
  { equipment_type_id: 7, name: "Chest Press", category: "strength" },
  { equipment_type_id: 8, name: "Stationary Bike", category: "cardio" },
  { equipment_type_id: 9, name: "Balance Beam", category: "balance" },
  { equipment_type_id: 10, name: "Plyo Box", category: "plyometrics" },
  { equipment_type_id: 11, name: "Stretching Station", category: "flexibility" }
];

export const sampleEquipmentInventory = [
  // Gym 1
  { gym_id: 1, equipment_type_id: 1, quantity: 3, condition: "good" },
  { gym_id: 1, equipment_type_id: 2, quantity: 2, condition: "good" },
  { gym_id: 1, equipment_type_id: 3, quantity: 2, condition: "fair" },
  { gym_id: 1, equipment_type_id: 5, quantity: 2, condition: "needs_repair" },
  { gym_id: 1, equipment_type_id: 10, quantity: 1, condition: "good" },

  // Gym 2
  { gym_id: 2, equipment_type_id: 1, quantity: 3, condition: "good" },
  { gym_id: 2, equipment_type_id: 2, quantity: 2, condition: "good" },
  { gym_id: 2, equipment_type_id: 4, quantity: 1, condition: "good" },
  { gym_id: 2, equipment_type_id: 11, quantity: 2, condition: "good" },

  // Gym 3
  { gym_id: 3, equipment_type_id: 1, quantity: 2, condition: "fair" },
  { gym_id: 3, equipment_type_id: 3, quantity: 1, condition: "good" },
  { gym_id: 3, equipment_type_id: 6, quantity: 1, condition: "out_of_service" },
  { gym_id: 3, equipment_type_id: 7, quantity: 1, condition: "good" },

  // Gym 4
  { gym_id: 4, equipment_type_id: 1, quantity: 2, condition: "good" },
  { gym_id: 4, equipment_type_id: 5, quantity: 1, condition: "good" },
  { gym_id: 4, equipment_type_id: 8, quantity: 2, condition: "fair" },
  { gym_id: 4, equipment_type_id: 9, quantity: 1, condition: "good" },

  // Gym 5
  { gym_id: 5, equipment_type_id: 1, quantity: 4, condition: "good" },
  { gym_id: 5, equipment_type_id: 2, quantity: 3, condition: "good" },
  { gym_id: 5, equipment_type_id: 3, quantity: 2, condition: "good" },
  { gym_id: 5, equipment_type_id: 4, quantity: 2, condition: "good" },
  { gym_id: 5, equipment_type_id: 10, quantity: 4, condition: "good" },

  // Gym 6
  { gym_id: 6, equipment_type_id: 1, quantity: 3, condition: "good" },
  { gym_id: 6, equipment_type_id: 2, quantity: 2, condition: "fair" },
  { gym_id: 6, equipment_type_id: 5, quantity: 2, condition: "good" },
  { gym_id: 6, equipment_type_id: 6, quantity: 1, condition: "needs_repair" },

  // Gym 7
  { gym_id: 7, equipment_type_id: 1, quantity: 2, condition: "good" },
  { gym_id: 7, equipment_type_id: 6, quantity: 2, condition: "good" },
  { gym_id: 7, equipment_type_id: 7, quantity: 2, condition: "good" },
  { gym_id: 7, equipment_type_id: 8, quantity: 2, condition: "good" },

  // Gym 8
  { gym_id: 8, equipment_type_id: 1, quantity: 2, condition: "good" },
  { gym_id: 8, equipment_type_id: 3, quantity: 1, condition: "fair" },
  { gym_id: 8, equipment_type_id: 9, quantity: 1, condition: "good" },

  // Gym 9
  { gym_id: 9, equipment_type_id: 1, quantity: 2, condition: "good" },
  { gym_id: 9, equipment_type_id: 5, quantity: 1, condition: "good" },
  { gym_id: 9, equipment_type_id: 11, quantity: 3, condition: "good" }
];