// ==========================================================
// Кейс-задача №5. Дневник путешествий: регистрация, добавление
// собственных путешествий, просмотр записей других пользователей.
// Дополнительно реализованы: геолокация (страна/город), стоимость
// поездки и список мест для посещения, а также рейтинги безопасности
// и удобства. Данные хранятся в localStorage браузера.
// ==========================================================

const STORAGE_KEY = "travelDiaryData";

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) return JSON.parse(raw);
  return {
    currentUser: null,
    users: {},   // username -> { password }
    trips: []     // { id, author, title, description, country, city,
                   //   cost, currency, places:[], safety, comfort,
                   //   imageUrl, createdAt }
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

let state = loadState();

function uid() {
  return "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ---------- Авторизация ----------

function registerUser(username, password) {
  if (state.users[username]) return "Пользователь с таким именем уже существует";
  state.users[username] = { password };
  saveState();
  return null;
}

function loginUser(username, password) {
  const user = state.users[username];
  if (!user || user.password !== password) return "Неверное имя пользователя или пароль";
  state.currentUser = username;
  saveState();
  return null;
}

function logout() {
  state.currentUser = null;
  saveState();
  renderAll();
}

// ---------- Путешествия ----------

function tripFromForm() {
  return {
    title: document.getElementById("tripTitle").value.trim(),
    description: document.getElementById("tripDescription").value.trim(),
    country: document.getElementById("tripCountry").value.trim(),
    city: document.getElementById("tripCity").value.trim(),
    cost: Number(document.getElementById("tripCost").value),
    currency: document.getElementById("tripCurrency").value,
    places: document.getElementById("tripPlaces").value.split(",").map((p) => p.trim()).filter(Boolean),
    safety: Number(document.getElementById("tripSafety").value),
    comfort: Number(document.getElementById("tripComfort").value),
    imageUrl: document.getElementById("tripImage").value.trim()
  };
}

function createTrip() {
  const data = tripFromForm();
  state.trips.unshift({
    id: uid(),
    author: state.currentUser,
    createdAt: new Date().toISOString(),
    ...data
  });
  saveState();
}

function updateTrip(id) {
  const trip = state.trips.find((t) => t.id === id);
  if (!trip || trip.author !== state.currentUser) return;
  Object.assign(trip, tripFromForm());
  saveState();
}

function deleteTrip(id) {
  const trip = state.trips.find((t) => t.id === id);
  if (!trip || trip.author !== state.currentUser) return;
  if (!confirm("Удалить эту запись о путешествии?")) return;
  state.trips = state.trips.filter((t) => t.id !== id);
  saveState();
  renderAll();
}

// ---------- Рендер ----------

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str || "";
  return div.innerHTML;
}

function tripCardHTML(trip) {
  const isOwner = trip.author === state.currentUser;
  const placesHTML = trip.places.length
    ? `<p class="trip-places">📍 Места для посещения: ${trip.places.map(escapeHtml).join(", ")}</p>`
    : "";
  const img = trip.imageUrl
    ? `<img src="${escapeHtml(trip.imageUrl)}" alt="${escapeHtml(trip.title)}" onerror="this.style.display='none'">`
    : "";

  return `
    <div class="trip-card">
      ${img}
      <div class="trip-body">
        <span class="trip-author">${trip.author}</span>
        <h3>${escapeHtml(trip.title)}</h3>
        <p class="trip-location">📍 ${escapeHtml(trip.city)}, ${escapeHtml(trip.country)} · ${new Date(trip.createdAt).toLocaleDateString("ru-RU")}</p>
        <p class="trip-desc">${escapeHtml(trip.description)}</p>
        ${placesHTML}
        <div class="trip-tags">
          <span>💰 ${trip.cost} ${trip.currency}</span>
        </div>
        <div class="trip-ratings">
          <span>🛡 Безопасность: ${trip.safety}/5</span>
          <span>👍 Удобство: ${trip.comfort}/5</span>
        </div>
        ${isOwner ? `
          <div class="trip-actions">
            <button onclick="startEditTrip('${trip.id}')">Редактировать</button>
            <button class="danger" onclick="deleteTrip('${trip.id}')">Удалить</button>
          </div>` : ""}
      </div>
    </div>`;
}

function renderAllTrips() {
  document.getElementById("allTrips").innerHTML =
    state.trips.map(tripCardHTML).join("") || "<p>Пока никто не поделился путешествием.</p>";
}

function renderMyTrips() {
  const mine = state.trips.filter((t) => t.author === state.currentUser);
  document.getElementById("myTrips").innerHTML =
    mine.map(tripCardHTML).join("") || "<p>Вы ещё не добавили ни одного путешествия.</p>";
}

function renderUserBox() {
  document.getElementById("userBox").innerHTML = state.currentUser
    ? `<span>Вы вошли как <b>${state.currentUser}</b></span><button onclick="logout()">Выйти</button>`
    : "";
}

function renderAll() {
  renderUserBox();
  if (!state.currentUser) {
    document.getElementById("authScreen").classList.remove("hidden");
    document.getElementById("appScreen").classList.add("hidden");
    return;
  }
  document.getElementById("authScreen").classList.add("hidden");
  document.getElementById("appScreen").classList.remove("hidden");
  renderAllTrips();
  renderMyTrips();
}

// ---------- Редактирование ----------

function startEditTrip(id) {
  const trip = state.trips.find((t) => t.id === id);
  if (!trip) return;
  switchView("write");
  document.getElementById("writeHeading").textContent = "Редактирование путешествия";
  document.getElementById("editTripId").value = id;
  document.getElementById("tripTitle").value = trip.title;
  document.getElementById("tripDescription").value = trip.description;
  document.getElementById("tripCountry").value = trip.country;
  document.getElementById("tripCity").value = trip.city;
  document.getElementById("tripCost").value = trip.cost;
  document.getElementById("tripCurrency").value = trip.currency;
  document.getElementById("tripPlaces").value = trip.places.join(", ");
  document.getElementById("tripSafety").value = trip.safety;
  document.getElementById("tripComfort").value = trip.comfort;
  document.getElementById("tripImage").value = trip.imageUrl || "";
}

function resetTripForm() {
  document.getElementById("tripForm").reset();
  document.getElementById("editTripId").value = "";
  document.getElementById("writeHeading").textContent = "Новая запись о путешествии";
}

// ---------- Навигация ----------

function switchView(view) {
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
  document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
  document.getElementById(`view-${view}`).classList.remove("hidden");
}

// ---------- Обработчики ----------

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("loginForm").classList.toggle("hidden", btn.dataset.tab !== "login");
    document.getElementById("registerForm").classList.toggle("hidden", btn.dataset.tab !== "register");
  });
});

document.getElementById("loginForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const username = document.getElementById("loginUsername").value.trim();
  const password = document.getElementById("loginPassword").value;
  const err = loginUser(username, password);
  document.getElementById("loginError").textContent = err || "";
  if (!err) renderAll();
});

document.getElementById("registerForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const username = document.getElementById("registerUsername").value.trim();
  const password = document.getElementById("registerPassword").value;
  const err = registerUser(username, password);
  document.getElementById("registerError").textContent = err || "";
  if (!err) {
    loginUser(username, password);
    renderAll();
  }
});

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

document.getElementById("tripForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = document.getElementById("editTripId").value;
  if (id) {
    updateTrip(id);
  } else {
    createTrip();
  }
  resetTripForm();
  switchView("mine");
  renderAll();
});

// ---------- Старт ----------
renderAll();
