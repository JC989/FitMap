import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Configure the default Leaflet marker.
const gymIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Move the map when a gym or user location is selected.
function MapController({ selectedGym, userLocation }) {
  const map = useMap();

  useEffect(() => {
    if (selectedGym) {
      map.flyTo(
        [
          Number(selectedGym.latitude),
          Number(selectedGym.longitude)
        ],
        15
      );
    } else if (userLocation) {
      map.flyTo(userLocation, 14);
    }
  }, [selectedGym, userLocation, map]);

  return null;
}

function GymMap({
  gyms,
  selectedGym,
  onSelect,
  userLocation
}) {
  return (
    <div className="gym-map">

      <MapContainer
        center={[40.7700, -73.9700]}
        zoom={11}
        scrollWheelZoom={true}
        style={{ height: "500px", width: "100%" }}
      >

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapController
          selectedGym={selectedGym}
          userLocation={userLocation}
        />

        {gyms
          .filter(
            (gym) =>
              gym.latitude != null &&
              gym.longitude != null &&
              Number.isFinite(Number(gym.latitude)) &&
              Number.isFinite(Number(gym.longitude))
          )
          .map((gym) => (
            <Marker
              key={gym.gym_id}
              position={[
                Number(gym.latitude),
                Number(gym.longitude)
              ]}
              icon={gymIcon}
              eventHandlers={{
                click: () => onSelect(gym)
              }}
            >

              <Popup>
                <div className="map-popup">

                  <strong>{gym.name}</strong>

                  <p>{gym.street_address}</p>

                  <p>
                    {gym.city}, {gym.state}
                  </p>

                  {gym.avg_rating != null && (
                    <p>
                      ★ {Number(gym.avg_rating).toFixed(1)}
                    </p>
                  )}

                  <p>Free Access</p>

                  {gym.wheelchair_accessible && (
                    <p>Wheelchair Accessible</p>
                  )}

                </div>
              </Popup>

            </Marker>
          ))}

        {userLocation && (
          <Marker position={userLocation} icon={gymIcon}>
            <Popup>Your current location</Popup>
          </Marker>
        )}

      </MapContainer>

    </div>
  );
}

export default GymMap;