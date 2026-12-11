import { GoogleGenAI, createPartFromFunctionResponse } from '@google/genai'
import { findGymById, findGymsForMap, findGymsNearby, findGymsByEquipment, searchGyms } from './gyms.js'
import { findInventoryByGym } from './equipmentInventory.js'
import { findReviewsByGym } from './reviews.js'
import { findEquipmentTypes } from './equipmentTypes.js'

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })

const MODEL = 'gemini-3.8-flash'
const MAX_TOOL_ROUNDS = 5

const systemInstruction = `You are the FitMap assistant. FitMap is a platform where cities list free outdoor gyms
on an interactive map, with equipment inventory, condition, photos and accessibility info.
Help users find outdoor gyms. Only mention gyms, equipment and ratings that come back from your tools.
If a search finds nothing, say so. Never make up a gym.
Before filtering by equipment, call list_equipment_types to get the exact equipment name.
Keep answers short and friendly.`

const functionDeclarations = [
  {
    name: 'search_gyms',
    description: 'Search gyms by city and/or gym name. Both are partial, case-insensitive matches.',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        city: { type: 'string' },
        name: { type: 'string' }
      }
    }
  },
  {
    name: 'find_gyms_nearby',
    description: "Find gyms near the user's current location, closest first.",
    parametersJsonSchema: {
      type: 'object',
      properties: {
        radius_km: { type: 'number', description: 'Search radius in km. Defaults to 5.' }
      }
    }
  },
  {
    name: 'filter_by_equipment',
    description: 'Find gyms that have a piece of equipment in good or fair condition.',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        equipment: { type: 'string', description: 'Exact name from list_equipment_types.' },
        accessible_only: { type: 'boolean', description: 'Only wheelchair accessible gyms.' }
      },
      required: ['equipment']
    }
  },
  {
    name: 'get_gym_details',
    description: "One gym's full info: address, accessibility, equipment with condition, and reviews.",
    parametersJsonSchema: {
      type: 'object',
      properties: {
        gym_id: { type: 'integer' }
      },
      required: ['gym_id']
    }
  },
  {
    name: 'list_top_gyms',
    description: 'The top 5 gyms: featured first, then highest rated.',
    parametersJsonSchema: { type: 'object', properties: {} }
  },
  {
    name: 'list_equipment_types',
    description: 'Every equipment type name FitMap tracks.',
    parametersJsonSchema: { type: 'object', properties: {} }
  }
]

const hasLocation = (location) =>
  Number.isFinite(location?.lat) && Number.isFinite(location?.lng)

const tools = {
  search_gyms: ({ city, name }) => searchGyms(city, name),

  find_gyms_nearby: ({ radius_km = 5 }, location) => {
    if (!hasLocation(location)) {
      return { error: "The user's location is unknown. Ask them for a city instead." }
    }
    return findGymsNearby(location.lat, location.lng, radius_km)
  },

  filter_by_equipment: ({ equipment, accessible_only = false }) =>
    findGymsByEquipment(equipment, accessible_only),

  get_gym_details: async ({ gym_id }) => ({
    gym: await findGymById(gym_id),
    equipment: await findInventoryByGym(gym_id),
    reviews: await findReviewsByGym(gym_id)
  }),

  list_top_gyms: async () => (await findGymsForMap()).slice(0, 5),

  list_equipment_types: () => findEquipmentTypes()
}

const runTool = async (call, location) => {
  const tool = tools[call.name]
  if (!tool) return { error: `Unknown tool: ${call.name}` }
  return tool(call.args ?? {}, location)
}

const gymsIn = (result) => {
  if (Array.isArray(result)) return result.filter(row => row.gym_id)
  if (result?.gym) return [result.gym]
  return []
}

export const generateChatReply = async (message, history = [], location) => {
  const chat = ai.chats.create({
    model: MODEL,
    history,
    config: {
      systemInstruction,
      tools: [{ functionDeclarations }]
    }
  })

  const foundGyms = new Map()
  let response = await chat.sendMessage({ message })

  for (let round = 0; round < MAX_TOOL_ROUNDS && response.functionCalls?.length; round++) {
    const toolResults = []

    for (const call of response.functionCalls) {
      const result = await runTool(call, location)

      for (const gym of gymsIn(result)) {
        foundGyms.set(gym.gym_id, { gym_id: gym.gym_id, name: gym.name })
      }

      toolResults.push(createPartFromFunctionResponse(call.id, call.name, { result }))
    }

    response = await chat.sendMessage({ message: toolResults })
  }

  return {
    reply: response.text,
    gyms: [...foundGyms.values()],
    history: chat.getHistory()
  }
}
