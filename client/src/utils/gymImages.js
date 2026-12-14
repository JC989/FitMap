const gymImages = {
  'st. nicholas park fitness area': 'st-nicholas-park.jpg',
  'riverside park fitness area': 'riverside-park.jpg',
  'thomas jefferson park fitness zone': 'thomas-jefferson-park.jpg',
  'marcus garvey park fitness area': 'marcus-garvey-park.jpg',
  'astoria park fitness area': 'astoria-park.jpg',
  'mccarren park fitness area': 'mccarren-park.jpg',
  'lincoln park fitness area': 'lincoln-park.jpg',
  'pershing field fitness zone': 'pershing-field.jpg',
  'pier a park fitness stations': 'pier-a-park.jpg',
}

export function getGymImage(gym) {
  const name = gym?.name?.trim().toLowerCase()
  const localImage = gymImages[name]

  if (localImage) {
    return `${import.meta.env.BASE_URL}images/gyms/${localImage}`
  }

  return gym?.photo_url || null
}