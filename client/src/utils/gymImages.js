
const gymImages = {
  1: 'st-nicholas-park.webp',
  2: 'riverside-park.webp',
  3: 'thomas-jefferson-park.webp',
  4: 'marcus-garvey-park.webp',
  5: 'astoria-park.webp',
  6: 'mccarren-park.webp',
  7: 'lincoln-park.webp',
  8: 'pershing-field.webp',
  9: 'pier-a-park.webp',
}

export function getGymImage(gymId) {
  const filename = gymImages[gymId]

  return filename
    ? `${import.meta.env.BASE_URL}gym-images/${filename}`
    : null
}
