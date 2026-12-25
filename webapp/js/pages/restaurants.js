/* ==========================================================================
   Restaurants Listing Page Script (pages/restaurants.js)
   Loads restaurants strictly from MySQL via RestaurantServlet (/api/restaurants)
   when running on Apache Tomcat.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  UI.initShell("restaurants");

  const searchInput = document.getElementById("rest-search");
  const sortSelect = document.getElementById("rest-sort");
  const chipsContainer = document.getElementById("cuisine-filter-chips");
  const grid = document.getElementById("restaurants-grid");
  const countEl = document.getElementById("results-count");
  const locEl = document.getElementById("rest-banner-location");

  if (locEl) {
    locEl.textContent = `Fresh meals curated from top-rated kitchens near ${Store.getLocation()}.`;
  }

  let activeCuisine = Utils.getParam("cuisine") || "All";
  let vegOnly = Utils.getParam("filter") === "veg";
  let openOnly = false;
  let offersOnly = Utils.getParam("filter") === "offers";
  let searchTimer = null;

  const initialQuery = Utils.getParam("q");
  if (initialQuery) searchInput.value = initialQuery;

  const cuisineOptions = ["All", "Pizza", "Burgers", "Biryani", "Chinese", "Desserts", "North Indian", "South Indian", "Sushi", "Mexican", "Cafe"];

  const renderChips = () => {
    chipsContainer.innerHTML = `
      <button type="button" class="filter-chip ${vegOnly ? "active" : ""}" data-toggle="veg">
        <span class="diet-mark" style="width:13px;height:13px;"></span> Pure Veg
      </button>
      <button type="button" class="filter-chip ${openOnly ? "active" : ""}" data-toggle="open">
        Open Now
      </button>
      <button type="button" class="filter-chip ${offersOnly ? "active" : ""}" data-toggle="offers">
        Offers Available
      </button>
      ${cuisineOptions
        .map(
          (c) => `<button type="button" class="filter-chip ${activeCuisine === c ? "active" : ""}" data-cuisine="${Utils.escapeHtml(c)}">${Utils.escapeHtml(c)}</button>`
        )
        .join("")}
    `;
  };

  const renderList = (list) => {
    countEl.textContent = list.length;
    if (list.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1 / -1;">
          <div class="empty-state-icon">🍽</div>
          <h3>No matching restaurants found</h3>
          <p>Try clearing a filter or searching for another dish or cuisine.</p>
          <button type="button" class="btn btn-primary" id="empty-reset-btn">Show All Restaurants</button>
        </div>
      `;
      document.getElementById("empty-reset-btn")?.addEventListener("click", resetFilters);
      return;
    }
    grid.innerHTML = list.map((r) => UI.restaurantCard(r)).join("");
  };

  const loadRestaurants = async () => {
    grid.innerHTML = `<p class="text-sm text-muted" style="grid-column:1 / -1;padding:32px 0;text-align:center;">Loading restaurants...</p>`;

    try {
      const res = await RestaurantAPI.list({
        q: searchInput.value.trim(),
        cuisine: activeCuisine === "All" ? "" : activeCuisine,
        veg: vegOnly,
        open: openOnly,
        offers: offersOnly,
        sort: sortSelect.value
      });

      if (!res.ok) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column:1 / -1;">
            <h3>Unable to load restaurants</h3>
            <p>${Utils.escapeHtml(res.message || "Please verify Apache Tomcat and MySQL are running.")}</p>
          </div>`;
        countEl.textContent = "0";
        return;
      }

      renderList(res.restaurants || []);
    } catch {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1 / -1;">
          <h3>Server connection unavailable</h3>
          <p>Start Apache Tomcat and MySQL, then open this page at http://localhost:8080/OnlineFoodOrderingSystem/restaurants.html</p>
        </div>`;
      countEl.textContent = "0";
    }
  };

  const resetFilters = () => {
    activeCuisine = "All";
    vegOnly = false;
    openOnly = false;
    offersOnly = false;
    searchInput.value = "";
    sortSelect.value = "rating";
    renderChips();
    loadRestaurants();
  };

  chipsContainer.addEventListener("click", (e) => {
    const toggle = e.target.closest("[data-toggle]");
    const cuisine = e.target.closest("[data-cuisine]");
    if (toggle) {
      if (toggle.dataset.toggle === "veg") vegOnly = !vegOnly;
      if (toggle.dataset.toggle === "open") openOnly = !openOnly;
      if (toggle.dataset.toggle === "offers") offersOnly = !offersOnly;
      renderChips();
      loadRestaurants();
    } else if (cuisine) {
      activeCuisine = cuisine.dataset.cuisine;
      renderChips();
      loadRestaurants();
    }
  });

  searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadRestaurants, 220);
  });
  sortSelect.addEventListener("change", loadRestaurants);
  document.getElementById("reset-filters-btn")?.addEventListener("click", resetFilters);

  renderChips();
  loadRestaurants();
});
