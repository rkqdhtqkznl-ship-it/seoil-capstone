import { useEffect, useState } from 'react'
import { watchCurrentLocation } from '../lib/geolocation'

export default function useGeolocation() {
  const [userLocation, setUserLocation] = useState(null)
  const [gpsError, setGpsError] = useState('')
  useEffect(() => watchCurrentLocation(navigator.geolocation, setUserLocation, setGpsError), [])
  return { userLocation, gpsError }
}
