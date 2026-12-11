import { useState } from "react";

import Navbar from "../components/Navbar";
import SearchBar from "../components/SearchBar";
import GymFilters from "../components/GymFilters";
import GymCard from "../components/GymCard";
import GymMap from "../components/GymMap";

import { sampleGyms } from "../data/sampleGyms";

import {
  sampleEquipmentTypes,
  sampleEquipmentInventory
} from "../data/sampleEquipment";

function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEquipment, setSelectedEquipment] = useState("");
  const [accessibleOnly, setAccessibleOnly] = useState(false);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [selectedGym, setSelectedGym] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [locationError, setLocationError] = useState("");

  // Filter gyms based on search and selected filters.
  const filteredGyms = sampleGyms.filter((gym) => {
    const query = searchQuery.trim().toLowerCase();

    const matchesSearch = [
      gym.name,
      gym.street_address,
      gym.city,
      gym.state,
      gym.zip_code
    ].some((value) =>
      String(value ?? "").toLowerCase().includes(query)
    );

    const matchesAccessibility =
      !accessibleOnly || gym.wheelchair_accessible;

    const matchesFeatured =
      !featuredOnly || gym.is_featured;

    let matchesEquipment = true;

    if (selectedEquipment) {
      const equipment = sampleEquipmentTypes.find(
        (item) => item.name === selectedEquipment
      );

      matchesEquipment = sampleEquipmentInventory.some(
        (item) =>
          item.gym_id === gym.gym_id &&
          item.equipment_type_id === equipment?.equipment_type_id &&
          item.quantity > 0 &&
          ["good", "fair"].includes(item.condition)
      );
    }

    return (
      matchesSearch &&
      matchesAccessibility &&
      matchesFeatured &&
      matchesEquipment
    );
  });

  // Only keep a gym selected if it matches the current filters.
  const activeGym =
    filteredGyms.find(
      (gym) => gym.gym_id === selectedGym?.gym_id
    ) ?? null;

  // Clear search and filters.
  function handleReset() {
    setSearchQuery("");
    setSelectedEquipment("");
    setAccessibleOnly(false);
    setFeaturedOnly(false);
    setSelectedGym(null);
  }

  // Select a gym on the map.
  function handleSelectGym(gym) {
    setSelectedGym(gym);
  }

  // Request the user's current location.
  function handleLocate() {
    setLocationError("");

    if (!navigator.geolocation) {
      setLocationError(
        "Geolocation is not supported by your browser."
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setSelectedGym(null);

        setUserLocation([
          position.coords.latitude,
          position.coords.longitude
        ]);

        document.getElementById("explore")?.scrollIntoView({
          behavior: "smooth"
        });
      },
      () => {
        setLocationError(
          "Unable to access your location. Please check your browser permissions."
        );
      }
    );
  }

  return (
    <>
      <Navbar />

      <main>
        <SearchBar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onLocate={handleLocate}
        />

        {locationError && (
          <p className="location-error" role="alert">
            {locationError}
          </p>
        )}

        <section className="explore-section" id="explore">

          <div className="section-heading">
            <h2>Explore Outdoor Gyms</h2>
            <p>
              Find free outdoor fitness areas and equipment.
            </p>
          </div>

          <GymFilters
            equipmentTypes={sampleEquipmentTypes}
            selectedEquipment={selectedEquipment}
            setSelectedEquipment={setSelectedEquipment}
            accessibleOnly={accessibleOnly}
            setAccessibleOnly={setAccessibleOnly}
            featuredOnly={featuredOnly}
            setFeaturedOnly={setFeaturedOnly}
            onReset={handleReset}
          />

          <p className="results-count">
            {filteredGyms.length}{" "}
            {filteredGyms.length === 1 ? "gym" : "gyms"} found
          </p>

          <div className="explore-layout">

            <div className="gym-list">

              {filteredGyms.length > 0 ? (
                filteredGyms.map((gym) => (
                  <GymCard
                    key={gym.gym_id}
                    gym={gym}
                    onSelect={handleSelectGym}
                    isSelected={
                      activeGym?.gym_id === gym.gym_id
                    }
                  />
                ))
              ) : (
                <div className="empty-state">
                  <h3>No gyms found</h3>
                  <p>Try changing your search or filters.</p>

                  <button
                    type="button"
                    className="reset-button"
                    onClick={handleReset}
                  >
                    Clear Filters
                  </button>
                </div>
              )}

            </div>

            <GymMap
              gyms={filteredGyms}
              selectedGym={activeGym}
              onSelect={handleSelectGym}
              userLocation={userLocation}
            />

          </div>
        </section>

        <section className="about-section" id="about">
          <h2>About FitMap</h2>

          <p>
            FitMap helps people discover free outdoor gyms,
            explore available fitness equipment, and find
            accessible workout spaces in their communities.
          </p>
        </section>
      </main>

      <footer className="footer">
        <p>© 2026 FitMap. Fitness without limits.</p>
      </footer>
    </>
  );
}

export default Home;