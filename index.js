"use strict";
/* GLOBAL STATE */

let weatherData = null;
let localStorageSupported = true;
let activeLocation = {
  city: "",
  state: "",
  country: "",
};

const saveBtn = document.getElementById("save-location-btn");
const savedLocationsEl = document.getElementById(
  "saved-locations-btns-container",
);

/* HELPER FUNCTIONS */

function clearInputs(...inputEls) {
  inputEls.forEach((inputEl) => {
    inputEl.value = "";
  });
}

function toggleClasses(el, addClass, removeClass) {
  el.classList.add(addClass);
  el.classList.remove(removeClass);
}

function returnLocation(location) {
  return `${location.city}, ${location.state}, ${location.country}`;
}

/* INITIALIZE LOCAL STORAGE */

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

const storedLocations = JSON.parse(localStorage["savedLocations"]) || []; // Array of locations that is saved to localStorage
function saveLocationToLocalStorage(location) {
  if (localStorageSupported) {
    try {
      storedLocations.push({ ...location });
      localStorage.setItem("savedLocations", JSON.stringify(storedLocations));
    } catch (e) {
      if (
        e.name === "QuotaExceededError" ||
        e.name === "NS_ERROR_DOM_QUOTA_REACHED"
      ) {
        console.error(
          "Local storage is full, couldn't save location to local storage, to save it please delete a few locations to clear space.",
        );
      } else {
        console.error(
          `There was an error saving location to localStorage: ${e.message}`,
        );
      }
    }
  } else
    console.warn(
      "Local storage unsupported, location couldn't be saved to local storage, the saved location will be cleared after you exit or reload the page.",
    );
}

function saveTemperatureUnitToLocalStorage(unit) {
  if (localStorageSupported) {
    try {
      localStorage.setItem("temperatureUnit", unit);
    } catch (e) {
      if (
        e.name === "QuotaExceededError" ||
        e.name === "NS_ERROR_DOM_QUOTA_REACHED"
      ) {
        console.error(
          `There was an error saving temperatureUnit to localStorage: ${e.message}`,
        );
      }
    }
  } else {
    console.warn(
      "Local storage unsupported, unit couldn't be saved to local storage, temperature unit will revert to °F after you exit or reload the page.",
    );
  }
}

/* WEATHER DATA FEATURE */

/* Weather Data Feature Helper Functions */

function toggleLocationControls() {
  // Makes toggle unit and save location buttons available after inital fetch
  const weatherContainerEl = document.getElementById("weather-container");
  if (weatherContainerEl.classList.contains("hidden")) {
    weatherContainerEl.classList.remove("hidden");
  }
}

function setWeatherElementAttributes(location, unit, formula) {
  const conditionsIconEl = document.getElementById("weather-conditions");
  conditionsIconEl.src = `https://openweathermap.org/payload/api/media/file/${weatherData.weather[0].icon}.png`;
  conditionsIconEl.alt = `${weatherData.weather[0].main}`;
  const temperatureEl = document.getElementById("temperature");
  temperatureEl.textContent = `It is currently ${Math.round(formula)} °${unit} in ${returnLocation(location)}`;
  const weatherDisplayEl = document.getElementById("weather-display");
  weatherDisplayEl.append(temperatureEl, conditionsIconEl);
}

function setFormula(unit) {
  if (unit === "C") {
    return weatherData.main.temp - 273.15;
  } else {
    return ((weatherData.main.temp - 273.15) * 9) / 5 + 32;
  }
}

function displayWeather(location, unit) {
  const kelvinToUnitFormula = setFormula(unit);
  setWeatherElementAttributes(location, unit, kelvinToUnitFormula);
  toggleLocationControls();
}

/* VALIDATE USER-INPUTTED LOCATION */

function setFetchLocationURL(location) {
  if (location.state) {
    return `http://api.openweathermap.org/geo/1.0/direct?q=${location.city},${location.state},${location.country}&appid=f604db20a39eb25fb77c35625cd7a41c`;
  }
  return `http://api.openweathermap.org/geo/1.0/direct?q=${location.city},${location.country}&appid=f604db20a39eb25fb77c35625cd7a41c`;
}

async function fetchLocation(location) {
  const url = setFetchLocationURL(location);
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Couldn't get location data (HTTP ${response.status})`);
    }
    const comparisonLocation = await response.json(); // Location data array to compare user-inputted location against to validate
    return comparisonLocation[0]; // The location data itself
  } catch (e) {
    console.error(e);
  }
}

async function validateLocation(comparisonLocation, location) {
  if (
    location.state.toLowerCase() === comparisonLocation.state.toLowerCase() ||
    !location.state
  ) {
    return true;
  } else {
    return false;
  }
}

/* FETCH WEATHER DATA */

async function fetchWeather() {
  try {
    const response = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${activeLocation.city},${activeLocation.state},${activeLocation.country}&appid=f604db20a39eb25fb77c35625cd7a41c`,
    );
    if (!response.ok) {
      throw new Error(`Couldn't get weather data (HTTP ${response.status})`);
    }
    weatherData = await response.json();
  } catch (e) {
    console.error(e);
  }
}

async function handleDisplayWeather(location, calledFromSavedLocation) {
  try {
    await fetchWeather();
    if (!localStorage.getItem("temperatureUnit")) {
      localStorage.setItem("temperatureUnit", "F");
    }
    const temperatureUnit = localStorage.getItem("temperatureUnit") || "F";
    displayWeather(location, temperatureUnit);
    saveBtn.disabled = calledFromSavedLocation ? true : false;
  } catch (e) {
    console.error(e);
  }
}

async function handleWeatherResponse(location, calledFromSavedLocation) {
  if (calledFromSavedLocation) {
    activeLocation = {
      city: location.city,
      state: location.state,
      country: location.country,
    };
    handleDisplayWeather(location, calledFromSavedLocation);
  } else if (!calledFromSavedLocation) {
    let comparisonLocation;
    try {
      comparisonLocation = await fetchLocation(location);
    } catch (e) {
      console.error(e);
    }
    const isValidLocation = await validateLocation(
      comparisonLocation,
      location,
    );
    if (isValidLocation) {
      activeLocation = {
        city: comparisonLocation.name,
        state: comparisonLocation.state,
        country: comparisonLocation.country,
      };
      handleDisplayWeather(activeLocation, calledFromSavedLocation);
    } else {
      console.error(
        `There is no ${location.city} within ${location.state}. Please either enter the correct state (not a state code, i.e. enter Colorado instead of CO) or don't enter a state.`,
      );
    }
  }
}

/* Weather Data Event Listeners */

function initializeLocationInputFormEventListener() {
  const locationInputForm = document.getElementById("location-input");
  locationInputForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const cityInputEl = document.getElementById("city");
    const stateInputEl = document.getElementById("state");
    const countryInputEl = document.getElementById("country");
    activeLocation = {
      city: cityInputEl.value.trim(),
      state: stateInputEl.value.trim(),
      country: countryInputEl.value.trim(),
    };
    clearInputs(cityInputEl, stateInputEl, countryInputEl);
    handleWeatherResponse(activeLocation, false);
  });
}
initializeLocationInputFormEventListener();

function handleToggleUnit(btn, unit) {
  if (btn.classList.contains(`toggle-unit-${unit}`)) {
    return console.error(
      "No weather data fetched yet, please enter a location to get it's weather data",
    );
  }
  displayWeather(activeLocation, unit);
  saveTemperatureUnitToLocalStorage(unit);
}

function initializeToggleUnitEventListeners() {
  const toggleFahrenheitBtn = document.getElementById("toggle-unit-f");
  toggleFahrenheitBtn.addEventListener("click", () => {
    handleToggleUnit(toggleFahrenheitBtn, "F");
  });

  const toggleCelciusBtn = document.getElementById("toggle-unit-c");
  toggleCelciusBtn.addEventListener("click", () => {
    handleToggleUnit(toggleCelciusBtn, "C");
  });
}
initializeToggleUnitEventListeners();

/* SAVED LOCATION FEATURE */

function utilizeLocationBtns(
  savedLocationBtn,
  removeSavedLocationBtn,
  locationContainerEl,
  location,
) {
  // Assigns event listeners to buttons
  // savedLocationBtn.addEventListener("click", () => {
  //   handleWeatherResponse(location, true);
  // });
  // removeSavedLocationBtn.addEventListener("click", (e) => {
  //   const removedLocationIdx = storedLocations.findIndex(
  //     ({ id }) => id === e.target.parentElement.id,
  //   );
  //   console.log(removedLocationIdx);
  //   storedLocations.splice(removedLocationIdx, 1);
  //   localStorage.setItem("savedLocations", JSON.stringify(storedLocations));
  //   locationContainerEl.remove();
  // });
}

function removeSavedLocation(locationIdx, event) {
  const parentEl = event.target.parentElement;
  storedLocations.splice(locationIdx, 1);
  parentEl.remove();
  localStorage.setItem("savedLocations", JSON.stringify(storedLocations));
}

function initializeSavedLocationEventListeners() {
  const savedLocations = document.getElementsByClassName("saved-location");
  savedLocationsEl.addEventListener("click", (e) => {
    if (e.target.tagName !== "BUTTON") return;
    if (e.target.classList.contains("remove-location-btn")) {
      let removedLocationIdx;
      for (const [idx, location] of Object.entries(savedLocations)) {
        if (location.id === e.target.parentElement.id) {
          removedLocationIdx = Number(idx);
          break;
        }
      }
      removeSavedLocation(removedLocationIdx, e);
    }
  });
}

initializeSavedLocationEventListeners();

function setLocationDataAttributes(el, location) {
  el.dataset.city = location.city;
  el.dataset.state = location.state;
  el.dataset.country = location.country;
}

function createLocationBtns(location) {
  const savedLocationContainerEl = document.createElement("div");
  savedLocationContainerEl.id = returnLocation(location);
  savedLocationContainerEl.className = "saved-location";
  const savedLocationBtn = document.createElement("button");
  savedLocationBtn.textContent = `Fetch ${returnLocation(location)}`;
  const removeSavedLocationBtn = document.createElement("button");
  removeSavedLocationBtn.textContent = "Remove location";
  removeSavedLocationBtn.classList.add("remove-location-btn");
  setLocationDataAttributes(savedLocationContainerEl, location);
  savedLocationContainerEl.append(savedLocationBtn, removeSavedLocationBtn);
  savedLocationsEl.append(savedLocationContainerEl);
  utilizeLocationBtns(
    savedLocationBtn,
    removeSavedLocationBtn,
    savedLocationContainerEl,
    location,
  );
}

saveBtn.addEventListener("click", () => {
  saveBtn.disabled = true;
  // Checks if location has been added
  if (!document.getElementById(`${returnLocation(activeLocation)}`)) {
    createLocationBtns(activeLocation);
    saveLocationToLocalStorage(activeLocation);
  } else {
    console.warn("Location already added");
  }
});

/* Create Saved Location Buttons from localStorage */

if (localStorage["savedLocations"]) {
  for (let i = 0; i < JSON.parse(localStorage["savedLocations"]).length; i++) {
    const savedLocation = JSON.parse(localStorage["savedLocations"])[i];
    createLocationBtns(savedLocation);
  }
}

/* TIME OF DAY FEATURE */

function time() {
  return {
    hour: Number(new Date().getHours()),
    minutes: Number(new Date().getMinutes()),
    seconds: Number(new Date().getSeconds()),
  };
}

function setTimeOfDay() {
  const currHour = time().hour;
  if (currHour > 5 && currHour < 18) return "day";
  else return "night";
}

function setHoursUntilDayOrNight() {
  const currHour = time().hour;
  const timeOfDay = setTimeOfDay();
  if (timeOfDay === "day" && currHour < 18) return 17 - currHour;
  if (timeOfDay === "night" && currHour > 17) return 29 - currHour;
  if (timeOfDay === "night" && currHour < 6) return 5 - currHour;
}

function calculateDurationToDayOrNight() {
  const currTime = time();
  const hoursUntilDayOrNight = setHoursUntilDayOrNight();
  const minutesUntilDayOrNight = 59 - currTime.minutes;
  const secondsUntilDayOrNight = 60 - currTime.seconds;
  const finalDuration =
    hoursUntilDayOrNight * 3_600_000 +
    minutesUntilDayOrNight * 60_000 +
    secondsUntilDayOrNight * 1_000;
  return finalDuration;
}

function updateElementsBasedOnTimeOfDay() {
  const timeOfDay = setTimeOfDay();
  if (timeOfDay === "night") toggleClasses(document.body, "night", "day");
  else toggleClasses(document.body, "day", "night");
}

function setTimerUntilDayOrNight() {
  updateElementsBasedOnTimeOfDay();
  const duration = calculateDurationToDayOrNight();
  setTimeout(setTimerUntilDayOrNight, duration);
}
setTimerUntilDayOrNight();
