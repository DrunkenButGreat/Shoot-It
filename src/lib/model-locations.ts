// Local GeoNames extract (CC BY 4.0). See model-locations.LICENSE.txt.
function locationKey(input: string) {
  const value = input.trim().normalize('NFC').toLowerCase()
  const postcode = /^(?:(?:de|d)[ -])?(\d{5})(?:$|[\s,])/.exec(value)
  if (postcode) return postcode[1]
  if (/\d/.test(value)) return ''
  return value.replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue')
    .replaceAll('ß', 'ss').replace(/[^a-z]/g, '')
}

const rad = Math.PI / 180

function distanceKm([lat, lon]: number[], [otherLat, otherLon]: number[]) {
  const h = Math.sin((otherLat - lat) * rad / 2) ** 2
    + Math.cos(lat * rad) * Math.cos(otherLat * rad) * Math.sin((otherLon - lon) * rad / 2) ** 2
  return 2 * 6371.0088 * Math.asin(Math.sqrt(h))
}

/** An unknown center returns null. Unknown destinations retain their position as null. */
export async function modelDistances(center: string, places: readonly string[]): Promise<(number | null)[] | null> {
  const key = locationKey(center)
  if (!key) return null
  const { default: data } = await import('./model-locations.de.json')
  const locations: Record<string, number[]> = data.locations
  const lookup = (name: string) => Object.hasOwn(locations, name) ? locations[name] : null
  const origin = lookup(key)
  if (!origin) return null
  return places.map(place => {
    const target = lookup(locationKey(place))
    return target ? distanceKm(origin, target) : null
  })
}
