/* ==========================================================================
   Home Page Script (pages/home.js)
   Fetches restaurants and food items dynamically from MySQL via:
     - RestaurantAPI.list(...)
     - FoodAPI.list(...)
   Supports real-time search, category filtering & cart controls.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  UI.initShell("home");

  const searchForm = document.getElementById("hero-search-form");
  const searchInput = document.getElementById("hero-search-input");
  const clearSearchBtn = document.getElementById("hero-search-clear");
  const quickTagsEl = document.getElementById("hero-quick-tags");
  const cuisineGrid = document.getElementById("cuisine-grid");
  const restGrid = document.getElementById("featured-restaurants");
  const dishGrid = document.getElementById("popular-dishes");
  const filterBar = document.getElementById("active-filter-bar");
  const filterText = document.getElementById("active-filter-text");
  const testimonialsGrid = document.getElementById("testimonials-grid");

  let activeCategory = "All";
  let searchQuery = "";
  let cachedRestaurants = [];
  let cachedFoods = [];
  let searchTimer = null;

  const renderCategories = () => {
    if (!cuisineGrid) return;
    cuisineGrid.innerHTML = SEED_DATA.cuisines
      .map(
        (c) => `
        <button type="button" class="cuisine-card ${activeCategory === c.name ? "active" : ""}" data-category="${Utils.escapeHtml(c.name)}">
          <div class="cuisine-thumb">
            <img src="${Utils.assetUrl(c.image)}" alt="${Utils.escapeHtml(c.name)}" loading="lazy" onerror="Utils.fallbackImageHandler(this)">
          </div>
          <span>${Utils.escapeHtml(c.name)}</span>
        </button>`
      )
      .join("");

    quickTagsEl?.querySelectorAll("[data-quick-category]").forEach((btn) => {
      btn.classList.toggle("active", activeCategory === btn.dataset.quickCategory);
    });
  };

  const renderRestaurants = (list) => {
    if (!restGrid) return;
    const isFiltering = activeCategory !== "All" || searchQuery.length > 0;
    const toShow = isFiltering ? list : list.slice(0, 6);

    if (toShow.length === 0) {
      restGrid.innerHTML = `
        <div class="empty-state" style="grid-column:1 / -1;">
          <div class="empty-state-icon">${UI.icons.search}</div>
          <h3>No matching restaurants found</h3>
          <p>Try another cuisine or clear your filters to see all available kitchens.</p>
          <button type="button" class="btn btn-primary" data-action="reset-home-filters">Show All Restaurants</button>
        </div>`;
      return;
    }

    restGrid.innerHTML = toShow.map((r) => UI.restaurantCard(r)).join("");
  };

  const renderDishes = (list) => {
    if (!dishGrid) return;
    const isFiltering = activeCategory !== "All" || searchQuery.length > 0;
    const toShow = isFiltering ? list.slice(0, 8) : list.slice(0, 8);

    if (toShow.length === 0) {
      dishGrid.innerHTML = `
        <div class="empty-state" style="grid-column:1 / -1;">
          <div class="empty-state-icon">🍽</div>
          <h3>No matching food items found</h3>
          <p>Try searching for Pizza, Biryani, Burger, Chinese, or Desserts.</p>
          <button type="button" class="btn btn-primary" data-action="reset-home-filters">Reset Filters</button>
        </div>`;
      return;
    }

    dishGrid.innerHTML = toShow.map((d) => UI.quickDishCard(d)).join("");
  };

  const updateFilterBar = (restCount) => {
    const isFiltering = activeCategory !== "All" || searchQuery.length > 0;
    filterBar?.classList.toggle("hidden", !isFiltering);
    clearSearchBtn?.classList.toggle("hidden", searchQuery.length === 0);

    if (isFiltering && filterText) {
      const parts = [];
      if (activeCategory !== "All") parts.push(`category <strong>${Utils.escapeHtml(activeCategory)}</strong>`);
      if (searchQuery) parts.push(`search <strong>"${Utils.escapeHtml(searchQuery)}"</strong>`);
      filterText.innerHTML = `Showing <strong>${restCount}</strong> restaurant${restCount === 1 ? "" : "s"} & matching food items for ${parts.join(" and ")}`;
    }
  };

  const loadDataFromDb = async (scrollToResults = false) => {
    renderCategories();
    const isFiltering = activeCategory !== "All" || searchQuery.length > 0;

    try {
      const [restRes, foodRes] = await Promise.all([
        RestaurantAPI.list({
          q: searchQuery,
          cuisine: activeCategory === "All" ? "" : activeCategory
        }),
        FoodAPI.list({
          q: searchQuery,
          category: activeCategory === "All" ? "" : activeCategory,
          available: true,
          bestseller: !isFiltering
        })
      ]);

      cachedRestaurants = restRes.ok ? (restRes.restaurants || []) : [];
      cachedFoods = foodRes.ok ? (foodRes.foods || []) : [];

      updateFilterBar(cachedRestaurants.length);
      renderRestaurants(cachedRestaurants);
      renderDishes(cachedFoods);

      if (scrollToResults) {
        document.getElementById("featured-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } catch {
      const offlineMsg = `
        <div class="empty-state" style="grid-column:1 / -1;">
          <h3>Backend server not running</h3>
          <p>Start Apache Tomcat & MySQL and open http://localhost:8080/OnlineFoodOrderingSystem/ to load live database records.</p>
        </div>`;
      if (restGrid) restGrid.innerHTML = offlineMsg;
      if (dishGrid) dishGrid.innerHTML = "";
    }
  };

  const resetFilters = () => {
    activeCategory = "All";
    searchQuery = "";
    if (searchInput) searchInput.value = "";
    loadDataFromDb(false);
  };

  // Render Customer Testimonials
  if (testimonialsGrid) {
    testimonialsGrid.innerHTML = SEED_DATA.testimonials
      .map((t) => {
        const fullStars = Math.floor(t.rating);
        const stars = "★".repeat(fullStars) + (t.rating % 1 ? "½" : "") + "☆".repeat(Math.max(0, 5 - Math.ceil(t.rating)));
        return `
          <article class="testimonial-card">
            <div class="testimonial-stars">
              <span class="stars-row" aria-label="${t.rating} out of 5 stars">${stars}</span>
              <span class="badge badge-success">✓ Verified Order</span>
            </div>
            <p class="testimonial-quote">"${Utils.escapeHtml(t.quote)}"</p>
            <span class="testimonial-dish">Ordered: ${Utils.escapeHtml(t.dish)} · ${Utils.escapeHtml(t.restaurant)}</span>
            <div class="testimonial-author">
              <span class="user-avatar">${Utils.escapeHtml(Utils.initials(t.name))}</span>
              <div>
                <strong>${Utils.escapeHtml(t.name)}</strong>
                <small>${Utils.escapeHtml(t.location)} · ${Utils.escapeHtml(t.date)}</small>
              </div>
            </div>
          </article>`;
      })
      .join("");
  }

  searchForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    searchQuery = searchInput.value.trim();
    loadDataFromDb(true);
  });

  searchInput?.addEventListener("input", () => {
    searchQuery = searchInput.value.trim();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => loadDataFromDb(false), 240);
  });

  clearSearchBtn?.addEventListener("click", () => {
    searchQuery = "";
    searchInput.value = "";
    searchInput.focus();
    loadDataFromDb(false);
  });

  quickTagsEl?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-quick-category]");
    if (!btn) return;
    activeCategory = activeCategory === btn.dataset.quickCategory ? "All" : btn.dataset.quickCategory;
    loadDataFromDb(true);
  });

  cuisineGrid?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-category]");
    if (!btn) return;
    activeCategory = activeCategory === btn.dataset.category ? "All" : btn.dataset.category;
    loadDataFromDb(true);
  });

  document.getElementById("show-all-categories-btn")?.addEventListener("click", () => {
    activeCategory = "All";
    loadDataFromDb(true);
  });
  document.getElementById("clear-home-filters-btn")?.addEventListener("click", resetFilters);
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-action='reset-home-filters']")) resetFilters();
  });

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      Utils.copyText(btn.dataset.copy, `Coupon ${btn.dataset.copy} copied! Apply it in your cart.`);
    });
  });

  dishGrid?.addEventListener("click", async (e) => {
    const addBtn = e.target.closest("[data-action='add']");
    const incBtn = e.target.closest("[data-action='inc']");
    const decBtn = e.target.closest("[data-action='dec']");
    if (!addBtn && !incBtn && !decBtn) return;

    let res;
    if (addBtn) {
      res = await CartAPI.add(addBtn.dataset.id, 1);
    } else if (incBtn) {
      res = await CartAPI.deltaQty(incBtn.dataset.id, 1);
    } else {
      res = await CartAPI.deltaQty(decBtn.dataset.id, -1);
    }

    if (res.status === 401) {
      Utils.toast("Please log in to add items to your cart.", "info");
      setTimeout(() => {
        window.location.href = "login.html?auth=required&next=index.html";
      }, 650);
      return;
    }
    if (!res.ok) {
      Utils.toast(res.message || "Could not update cart.", "error");
      return;
    }
    Utils.toast(res.message || "Cart updated", "success");
  });

  loadDataFromDb(false);
});
