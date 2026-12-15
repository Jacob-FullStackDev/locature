// HTML element selectors
const countryInputEl = document.getElementById("country");
const cityInputEl = document.getElementById("city");
const stateInputEl = document.getElementById("state");
const weatherDisplayEl = document.getElementById("weather-display");
const locationInputForm = document.getElementById("location-input");
const toggleUnitBtn = document.getElementById("toggle-unit-btn");
const saveBtn = document.getElementById("save-location-btn");
const savedLocationsEl = document.getElementById(
  "saved-locations-btns-container",
); // Locations container
const dayNightContainer = document.getElementById("day-night-container"); // Changes color based on if it's day or night

/* INITIAL STATE */

let unitInF = true;
let weatherData = null;
let localStorageSupported = true;
let currentLocation = {
  city: "",
  state: "",
  country: "",
};

function returnLocation(location) {
  return `${location.city}, ${location.state}, ${location.country}`;
}

const activeLocations = localStorage["Active locations"]
  ? JSON.parse(localStorage["Active locations"])
  : [];

/* LOCAL STORAGE */

function storageAvailable() {
  try {
    let storage = window["localStorage"];
    const x = "__storage_test__";
    storage.setItem(x, x);
    storage.removeItem(x);
    return true;
  } catch (err) {
    return (
      err instanceof DOMException &&
      err.name === "QuotaExceededError" &&
      storage &&
      storage.length !== 0
    );
  }
}

if (!storageAvailable()) {
  localStorageSupported = false;
  console.warn(
    "Local storage is unsupported, saved locations will be cleared after you exit or reload the page",
  );
}

/* GET WEATHER DATA */

function toggleLocationControls() {
  // Makes toggle unit and save location buttons available after inital fetch
  if (
    toggleUnitBtn.classList.contains("hidden") ||
    saveBtn.classList.contains("hidden")
  ) {
    toggleUnitBtn.classList.remove("hidden");
    saveBtn.classList.remove("hidden");
  }
}

function displayWeather(data, isInF = true, locationObj) {
  // Displays weather and handles unit conversion
  const celsiusFormula = data.main.temp - 273.15;
  const fahrenheitFormula = ((data.main.temp - 273.15) * 9) / 5 + 32;
  const unit = isInF ? "°F" : "°C";
  toggleUnitBtn.textContent = `In ${unit}`;
  weatherDisplayEl.textContent = `It is currently ${isInF ? Math.round(fahrenheitFormula) : Math.round(celsiusFormula)} ${unit} in ${returnLocation(locationObj)}`;
  toggleLocationControls();
}

async function getLocation(city, state, country) {
  let success;
  return fetch(
    `http://api.openweathermap.org/geo/1.0/direct?q=${city},${state},${country}&appid=f604db20a39eb25fb77c35625cd7a41c`,
  )
    .then((res) => {
      if (!res.ok) {
        success = false;
        console.error(`Couldn't run valid state check: ${res.status}`);
      } else {
        success = true;
        return res.json();
      }
    })
    .then((location) => {
      if (success) {
        return location[0];
      }
    })
    .catch((err) => {
      console.error(err);
    });
}

async function isValidLocation(city, state, country) {
  const location = await getLocation(city, state, country);
  if (location.state.toLowerCase() === state.toLowerCase() || !state) {
    currentLocation = {
      city: location.name,
      state: location.state,
      country: location.country,
    };
    return true;
  } else {
    return false;
  }
}
async function getWeather(city, state, country, calledFromSavedLocation) {
  // Fetches weather from open weather map API
  const isValidLocationRes =
    calledFromSavedLocation || (await isValidLocation(city, state, country));
  if (isValidLocationRes) {
    await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${city},${state},${country}&appid=f604db20a39eb25fb77c35625cd7a41c`,
      { mode: `cors` },
    )
      .then((response) => {
        return response.json();
      })
      .then((data) => {
        weatherData = data;
      })
      .catch((err) => console.error(err));
    displayWeather(weatherData, unitInF);
    saveBtn.disabled = calledFromSavedLocation ? true : false;
  } else {
    console.error(
      `There is no ${city} within ${state}. Please either enter the correct state (not a state code, i.e. enter Colorado instead of CO) or don't enter a state.`,
    );
  }
}

/* CREATE SAVED LOCATION BUTTONS */

function utilizeLocationBtns(
  savedLocationBtn,
  removeSavedLocationBtn,
  locationContainerEl,
  city,
  state,
  country,
) {
  // Assigns event listeners to buttons
  savedLocationBtn.addEventListener("click", () => {
    getWeather(city, state, country, true);
  });
  removeSavedLocationBtn.addEventListener("click", (e) => {
    const removedLocationIdx = activeLocations.findIndex(
      ({ id }) => id === e.target.parentElement.id,
    );
    activeLocations.splice(removedLocationIdx, 1);
    localStorage.setItem("Active locations", JSON.stringify(activeLocations));
    locationContainerEl.remove();
  });
}

function createLocationBtns(city, state, country, obj) {
  const savedLocationContainerEl = document.createElement("div");
  const savedLocationBtn = document.createElement("button");
  savedLocationContainerEl.id = returnLocation(obj);
  savedLocationBtn.textContent = `Fetch ${returnLocation(obj)}`;
  currentLocation.id = savedLocationContainerEl.id;
  const removeSavedLocationBtn = document.createElement("button");
  removeSavedLocationBtn.textContent = "Remove location";
  savedLocationContainerEl.append(savedLocationBtn, removeSavedLocationBtn);
  savedLocationsEl.append(savedLocationContainerEl);
  utilizeLocationBtns(
    savedLocationBtn,
    removeSavedLocationBtn,
    savedLocationContainerEl,
    city,
    state,
    country,
  );
}

/* CREATE SAVED LOCATION BUTTONS FROM LOCALSTORAGE */

if (localStorage["Active locations"]) {
  for (
    let i = 0;
    i < JSON.parse(localStorage["Active locations"]).length;
    i++
  ) {
    const savedLocation = JSON.parse(localStorage["Active locations"])[i];
    const savedLocationCity = savedLocation.city;
    const savedLocationCountry = savedLocation.country;
    const savedLocationState = savedLocation.state;
    createLocationBtns(
      savedLocationCity,
      savedLocationState,
      savedLocationCountry,
      savedLocation,
    );
  }
}

/* DAY/NIGHT CYCLE CONTAINER */

const time = {
  currentHours: Number(new Date().getHours()),
  currentMinutes: Number(new Date().getMinutes()),
  currentSeconds: Number(new Date().getSeconds()),
};

const dayNightState = {
  isDayTime: time.currentHours <= 18 && time.currentHours >= 6 ? true : false,
  hoursUntilSetInterval:
    time.currentHours <= 18 && time.currentHours >= 6
      ? 18 - time.currentHours
      : 30 - time.currentHours,
  minutesUntilSetInterval: 60 - time.currentMinutes,
  secondsUntilSetInterval: 60 - time.currentSeconds,
  calculateFinalMSDuration: function () {
    return (
      this.hoursUntilSetInterval * 3_600_000 +
      this.minutesUntilSetInterval * 60_000 +
      this.secondsUntilSetInterval * 1_000
    );
  },
};

function toggleClasses(el, addClass, removeClass) {
  el.classList.add(addClass);
  el.classList.remove(removeClass);
}

function toggleDayOrNight() {
  if (dayNightState.isDayTime) {
    toggleClasses(dayNightContainer, "day", "night");
  } else {
    toggleClasses(dayNightContainer, "night", "day");
  }
}

const interval = setInterval(() => {
  toggleDayOrNight();
}, dayNightState.calculateFinalMSDuration());

/* EVENT LISTENERS */

locationInputForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const tempCity = cityInputEl.value.trim();
  const tempCountry = countryInputEl.value.trim();
  const tempState = stateInputEl.value.trim();
  cityInputEl.value = "";
  countryInputEl.value = "";
  stateInputEl.value = "";
  getWeather(tempCity, tempState, tempCountry, false);
});

toggleUnitBtn.addEventListener("click", () => {
  if (toggleUnitBtn.classList.contains("hidden"))
    return console.error(
      "No weather data fetched yet, please enter a location to get it's weather data",
    );
  unitInF = !unitInF;
  displayWeather(weatherData, unitInF);
});

function saveLocationToLocalStorage(locationObj) {
  if (localStorageSupported) {
    try {
      activeLocations.push({ ...locationObj });
      localStorage.setItem("Active locations", JSON.stringify(activeLocations));
    } catch (err) {
      if (
        err.name === "QuotaExceededError" ||
        err.name === "NS_ERROR_DOM_QUOTA_REACHED"
      ) {
        console.error(
          "Local storage is full, couldn't save location to local storage, to save it please delete a few locations to clear space.",
        );
      } else {
        console.error(
          `There was an error saving location to localStorage: ${err.message}`,
        );
      }
    }
  } else
    console.warn(
      "Location couldn't be saved to local storage, the saved location will be cleared after you exit or reload the page",
    );
}

saveBtn.addEventListener("click", () => {
  saveBtn.disabled = true;
  // Checks if location has been added
  if (!document.getElementById(`${returnLocation(currentLocation)}`)) {
    createLocationBtns(
      currentLocation.city,
      currentLocation.state,
      currentLocation.country,
      currentLocation,
    );
    saveLocationToLocalStorage(currentLocation);
  } else {
    console.warn("Location already added");
  }
});
