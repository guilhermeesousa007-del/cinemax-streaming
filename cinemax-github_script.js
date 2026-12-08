/**
 * CINEMAX — Core Engine (Vanilla JavaScript ES6+)
 * Gerencia Catálogo (localStorage), Arquivos Locais (IndexedDB),
 * Player HTML5/HLS e Painel Administrativo.
 */

const STORAGE_KEYS = {
  CATALOG: "cinemax_catalog_v1",
  CATEGORIES: "cinemax_categories_v1",
  FAVORITES: "cinemax_favorites_v1",
  PROGRESS: "cinemax_progress_v1",
  ADMIN_AUTH: "cinemax_admin_session_v1"
};

// Senha inicial administrativa (em produção, substituir por validação via backend)
const ADMIN_INITIAL_PASS = "84507062";

/* ==========================================================================
   1. BANCO DE ARQUIVOS NATIVO (INDEXEDDB) PARA UPLOADS DE VÍDEO E IMAGENS
   ========================================================================== */
const MediaFileDB = {
  dbName: "CinemaxMediaFilesDB",
  storeName: "files",
  db: null,

  async init() {
    if (this.db) return this.db;
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, 1);
      request.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName);
        }
      };
      request.onsuccess = (e) => {
        this.db = e.target.result;
        resolve(this.db);
      };
      request.onerror = (e) => reject(e.target.error);
    });
  },

  async saveFile(file) {
    const db = await this.init();
    const id = "idb_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, "readwrite");
      tx.objectStore(this.storeName).put(file, id);
      tx.oncomplete = () => resolve(id);
      tx.onerror = (e) => reject(e.target.error);
    });
  },

  async getFileUrl(id) {
    if (!id || !id.startsWith("idb_")) return id;
    const db = await this.init();
    return new Promise((resolve) => {
      const tx = db.transaction(this.storeName, "readonly");
      const req = tx.objectStore(this.storeName).get(id);
      req.onsuccess = () => {
        if (req.result) {
          resolve(URL.createObjectURL(req.result));
        } else {
          resolve("");
        }
      };
      req.onerror = () => resolve("");
    });
  },

  async deleteFile(id) {
    if (!id || !id.startsWith("idb_")) return;
    const db = await this.init();
    const tx = db.transaction(this.storeName, "readwrite");
    tx.objectStore(this.storeName).delete(id);
  }
};

/* ==========================================================================
   2. DADOS INICIAIS LEGALIZADOS (CREATIVE COMMONS / DOMÍNIO PÚBLICO)
   ========================================================================== */
const DEFAULT_CATEGORIES = [
  "Destaques",
  "Ficção Científica",
  "Animação",
  "Ação e Aventura",
  "Séries Originais"
];

const DEFAULT_CATALOG = [
  {
    id: "cm_tears_of_steel",
    type: "movie",
    title: "Tears of Steel",
    year: 2012,
    genre: "Ficção Científica",
    description:
      "Em uma Amsterdã futurista dominada por robôs, um grupo de guerreiros e cientistas tenta reviver uma memória crucial do passado para salvar a humanidade da extinção.",
    poster: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/70/Tears_of_Steel_poster.jpg/640px-Tears_of_Steel_poster.jpg",
    banner: "https://mango.blender.org/wp-content/uploads/2012/09/01_thom_celia_bridge.jpg",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
    subtitleUrl: "",
    featured: true,
    episodes: []
  },
  {
    id: "cm_sintel",
    type: "movie",
    title: "Sintel",
    year: 2010,
    genre: "Ação e Aventura",
    description:
      "Uma jovem guerreira solitária embarca em uma jornada perigosa através de montanhas geladas e desertos em busca de Scales, o pequeno dragão com quem criou um forte laço.",
    poster: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Sintel_poster.jpg/640px-Sintel_poster.jpg",
    banner: "https://durian.blender.org/wp-content/uploads/2010/09/sintel_trailer_1080.jpg",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
    subtitleUrl: "",
    featured: false,
    episodes: []
  },
  {
    id: "cm_big_buck_bunny",
    type: "movie",
    title: "Big Buck Bunny",
    year: 2008,
    genre: "Animação",
    description:
      "Um coelho gigante e pacífico tem sua tranquilidade interrompida por três roedores travessos na floresta, decidindo preparar uma revanche criativa e inesquecível.",
    poster: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Big_buck_bunny_poster_big.jpg/640px-Big_buck_bunny_poster_big.jpg",
    banner: "https://peach.blender.org/wp-content/uploads/title_anouncement.jpg",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    subtitleUrl: "",
    featured: false,
    episodes: []
  },
  {
    id: "cm_blender_anthology",
    type: "series",
    title: "Crônicas Open Movie",
    year: 2024,
    genre: "Séries Originais",
    description:
      "Antologia cinematográfica reunindo curtas-metragens independentes de ficção científica, fantasia e tecnologia produzidos em código aberto.",
    poster: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/Elephants_Dream_s1_proog.jpg/640px-Elephants_Dream_s1_proog.jpg",
    banner: "https://orange.blender.org/wp-content/themes/orange/images/media/gallery/s1_proog.jpg",
    videoUrl: "",
    subtitleUrl: "",
    featured: false,
    episodes: [
      {
        id: "ep_101",
        season: 1,
        number: 1,
        title: "Elephants Dream",
        description: "Dois viajantes exploram uma máquina colossal e surreal onde a realidade se transforma a cada passo.",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
        subtitleUrl: ""
      },
      {
        id: "ep_102",
        season: 1,
        number: 2,
        title: "Horizonte de Aço",
        description: "A batalha pela ponte central de Amsterdã em alta definição.",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
        subtitleUrl: ""
      }
    ]
  }
];

/* ==========================================================================
   3. GERENCIAMENTO DE ESTADO (LOCALSTORAGE)
   ========================================================================== */
const Store = {
  getCatalog() {
    const raw = localStorage.getItem(STORAGE_KEYS.CATALOG);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.CATALOG, JSON.stringify(DEFAULT_CATALOG));
      return [...DEFAULT_CATALOG];
    }
    return JSON.parse(raw);
  },

  saveCatalog(catalog) {
    localStorage.setItem(STORAGE_KEYS.CATALOG, JSON.stringify(catalog));
  },

  getCategories() {
    const raw = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
      return [...DEFAULT_CATEGORIES];
    }
    return JSON.parse(raw);
  },

  saveCategories(categories) {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
  },

  getFavorites() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.FAVORITES) || "[]");
  },

  toggleFavorite(id) {
    const favs = this.getFavorites();
    const index = favs.indexOf(id);
    if (index >= 0) {
      favs.splice(index, 1);
    } else {
      favs.push(id);
    }
    localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(favs));
    return index === -1;
  },

  isFavorite(id) {
    return this.getFavorites().includes(id);
  },

  getProgressMap() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.PROGRESS) || "{}");
  },

  saveProgress(mediaId, episodeId, currentTime, duration) {
    if (!duration || isNaN(duration) || duration <= 0) return;
    const map = this.getProgressMap();
    const key = episodeId ? `${mediaId}__${episodeId}` : mediaId;
    const percent = Math.min(100, Math.round((currentTime / duration) * 100));

    if (percent >= 96) {
      delete map[key];
    } else if (currentTime > 3) {
      map[key] = {
        mediaId,
        episodeId: episodeId || null,
        currentTime,
        duration,
        percent,
        updatedAt: Date.now()
      };
    }
    localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(map));
  },

  getProgress(mediaId, episodeId) {
    const map = this.getProgressMap();
    const key = episodeId ? `${mediaId}__${episodeId}` : mediaId;
    return map[key] || null;
  }
};

/* ==========================================================================
   4. UTILITÁRIOS DE INTERFACE
   ========================================================================== */
function showToast(message) {
  const container = document.getElementById("toastContainer");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3400);
}

async function resolveAsset(source) {
  if (!source) return "https://via.placeholder.com/400x600/141414/e50914?text=CINEMAX";
  if (source.startsWith("idb_")) {
    return await MediaFileDB.getFileUrl(source);
  }
  return source;
}

function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return "00:00";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function openPlayer(mediaId, episodeId = null) {
  const url = new URL("player.html", window.location.href);
  url.searchParams.set("id", mediaId);
  if (episodeId) url.searchParams.set("ep", episodeId);
  window.location.href = url.toString();
}

/* ==========================================================================
   5. PÁGINA INICIAL (CATÁLOGO, BANNER, CARROSSÉIS, PESQUISA E MODAL)
   ========================================================================== */
async function initHomePage() {
  const catalog = Store.getCatalog();
  const categories = Store.getCategories();

  window.addEventListener("scroll", () => {
    const nav = document.getElementById("navbar");
    if (window.scrollY > 40) nav.classList.add("scrolled");
    else nav.classList.remove("scrolled");
  });

  const featuredItem = catalog.find((item) => item.featured) || catalog[0];
  if (featuredItem) {
    await renderHero(featuredItem);
  }

  await renderCatalogCarousels(catalog, categories);

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const filter = btn.dataset.filter;
      await applyCategoryFilter(filter);
    });
  });

  const searchBox = document.getElementById("searchBox");
  const searchToggle = document.getElementById("searchToggle");
  const searchInput = document.getElementById("searchInput");
  const clearSearch = document.getElementById("clearSearch");

  searchToggle.addEventListener("click", () => {
    searchBox.classList.toggle("open");
    if (searchBox.classList.contains("open")) searchInput.focus();
  });

  searchInput.addEventListener("input", async (e) => {
    const query = e.target.value.trim().toLowerCase();
    searchBox.classList.toggle("has-text", query.length > 0);
    await handleSearch(query);
  });

  clearSearch.addEventListener("click", async () => {
    searchInput.value = "";
    searchBox.classList.remove("has-text");
    await handleSearch("");
  });

  document.getElementById("closeDetailsModal").addEventListener("click", () => {
    document.getElementById("detailsModal").classList.add("hidden");
  });
  document.getElementById("detailsModal").addEventListener("click", (e) => {
    if (e.target.id === "detailsModal") {
      document.getElementById("detailsModal").classList.add("hidden");
    }
  });
}

async function renderHero(item) {
  const backdrop = document.getElementById("heroBackdrop");
  const title = document.getElementById("heroTitle");
  const meta = document.getElementById("heroMeta");
  const desc = document.getElementById("heroDescription");
  const playBtn = document.getElementById("heroPlayBtn");
  const detailsBtn = document.getElementById("heroDetailsBtn");
  const favBtn = document.getElementById("heroFavBtn");

  const bannerSrc = await resolveAsset(item.banner || item.poster);
  backdrop.style.backgroundImage = `url('${bannerSrc}')`;
  title.textContent = item.title;
  desc.textContent = item.description;

  const typeLabel = item.type === "series" ? "SÉRIE" : "FILME";
  meta.innerHTML = `
    <span class="meta-tag">${typeLabel}</span>
    <span>${item.year}</span>
    <span>•</span>
    <span>${item.genre}</span>
  `;

  const updateFavButton = () => {
    const isFav = Store.isFavorite(item.id);
    favBtn.textContent = isFav ? "✓" : "+";
    favBtn.classList.toggle("active", isFav);
  };
  updateFavButton();

  playBtn.onclick = () => {
    if (item.type === "series") {
      const firstEp = item.episodes && item.episodes[0];
      if (!firstEp) {
        showToast("Esta série ainda não possui episódios cadastrados.");
        return;
      }
      openPlayer(item.id, firstEp.id);
    } else {
      openPlayer(item.id);
    }
  };

  detailsBtn.onclick = () => openDetailsModal(item);
  favBtn.onclick = () => {
    const added = Store.toggleFavorite(item.id);
    updateFavButton();
    showToast(added ? "Adicionado à Minha Lista" : "Removido da Minha Lista");
  };
}

async function createMediaCard(item, progressPercent = null) {
  const card = document.createElement("div");
  card.className = "media-card";

  const posterSrc = await resolveAsset(item.poster);
  const isFav = Store.isFavorite(item.id);

  card.innerHTML = `
    <span class="card-type-badge">${item.type === "series" ? "Série" : "Filme"}</span>
    <img src="${posterSrc}" alt="${item.title}" loading="lazy" />
    <div class="card-overlay">
      <div class="card-title">${item.title}</div>
      <div class="card-sub">${item.year} • ${item.genre}</div>
      <div class="card-actions">
        <button class="card-btn-play" title="Assistir">&#9654;</button>
        <button class="card-btn-circle ${isFav ? "active" : ""}" title="Minha Lista">${isFav ? "✓" : "+"}</button>
        <button class="card-btn-circle" title="Detalhes">i</button>
      </div>
    </div>
    ${
      progressPercent
        ? `<div class="card-progress-bar"><div class="card-progress-fill" style="width:${progressPercent}%"></div></div>`
        : ""
    }
  `;

  const [playBtn, favBtn, infoBtn] = card.querySelectorAll("button");

  playBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (item.type === "series") {
      const ep = item.episodes && item.episodes[0];
      if (!ep) return showToast("Nenhum episódio disponível nesta série.");
      openPlayer(item.id, ep.id);
    } else {
      openPlayer(item.id);
    }
  });

  favBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const added = Store.toggleFavorite(item.id);
    favBtn.classList.toggle("active", added);
    favBtn.textContent = added ? "✓" : "+";
    showToast(added ? "Salvo na Minha Lista" : "Removido da Minha Lista");
  });

  infoBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    openDetailsModal(item);
  });

  card.addEventListener("click", () => openDetailsModal(item));
  return card;
}

function buildCarouselSection(titleText, cards) {
  const section = document.createElement("section");
  section.className = "carousel-section";

  section.innerHTML = `
    <div class="section-header">
      <h2>${titleText}</h2>
    </div>
    <div class="carousel-wrapper">
      <button class="carousel-arrow prev" aria-label="Anterior">&#10094;</button>
      <div class="carousel-track"></div>
      <button class="carousel-arrow next" aria-label="Próximo">&#10095;</button>
    </div>
  `;

  const track = section.querySelector(".carousel-track");
  cards.forEach((c) => track.appendChild(c));

  section.querySelector(".prev").addEventListener("click", () => {
    track.scrollBy({ left: -650, behavior: "smooth" });
  });
  section.querySelector(".next").addEventListener("click", () => {
    track.scrollBy({ left: 650, behavior: "smooth" });
  });

  return section;
}

async function renderCatalogCarousels(catalog, categories) {
  const wrapper = document.getElementById("carouselsWrapper");
  wrapper.innerHTML = "";

  const progressMap = Store.getProgressMap();
  const continueItems = Object.values(progressMap).sort((a, b) => b.updatedAt - a.updatedAt);

  if (continueItems.length > 0) {
    const cards = [];
    for (const entry of continueItems) {
      const media = catalog.find((m) => m.id === entry.mediaId);
      if (media) {
        const card = await createMediaCard(media, entry.percent);
        cards.push(card);
      }
    }
    if (cards.length > 0) {
      wrapper.appendChild(buildCarouselSection("Continuar Assistindo", cards));
    }
  }

  if (catalog.length > 0) {
    const recentCards = [];
    for (const item of [...catalog].reverse()) {
      recentCards.push(await createMediaCard(item));
    }
    wrapper.appendChild(buildCarouselSection("Adicionados Recentemente", recentCards));
  }

  for (const category of categories) {
    const itemsInCat = catalog.filter(
      (item) => item.genre.toLowerCase() === category.toLowerCase()
    );
    if (itemsInCat.length > 0) {
      const catCards = [];
      for (const item of itemsInCat) {
        catCards.push(await createMediaCard(item));
      }
      wrapper.appendChild(buildCarouselSection(category, catCards));
    }
  }
}

async function applyCategoryFilter(filter) {
  const hero = document.getElementById("heroSection");
  const carousels = document.getElementById("carouselsWrapper");
  const resultsSec = document.getElementById("searchResultsSection");
  const resultsTitle = document.getElementById("searchResultsTitle");
  const resultsGrid = document.getElementById("searchResultsGrid");

  const catalog = Store.getCatalog();

  if (filter === "all") {
    hero.classList.remove("hidden");
    carousels.classList.remove("hidden");
    resultsSec.classList.add("hidden");
    return;
  }

  hero.classList.add("hidden");
  carousels.classList.add("hidden");
  resultsSec.classList.remove("hidden");
  resultsGrid.innerHTML = "";

  let filtered = [];
  if (filter === "movie") {
    resultsTitle.textContent = "Filmes";
    filtered = catalog.filter((i) => i.type === "movie");
  } else if (filter === "series") {
    resultsTitle.textContent = "Séries";
    filtered = catalog.filter((i) => i.type === "series");
  } else if (filter === "favorites") {
    resultsTitle.textContent = "Minha Lista";
    const favs = Store.getFavorites();
    filtered = catalog.filter((i) => favs.includes(i.id));
  }

  if (filtered.length === 0) {
    resultsGrid.innerHTML = `<p style="color:var(--text-secondary);">Nenhum título encontrado nesta seção.</p>`;
    return;
  }

  for (const item of filtered) {
    resultsGrid.appendChild(await createMediaCard(item));
  }
}

async function handleSearch(query) {
  const hero = document.getElementById("heroSection");
  const carousels = document.getElementById("carouselsWrapper");
  const resultsSec = document.getElementById("searchResultsSection");
  const resultsTitle = document.getElementById("searchResultsTitle");
  const resultsGrid = document.getElementById("searchResultsGrid");

  if (!query) {
    hero.classList.remove("hidden");
    carousels.classList.remove("hidden");
    resultsSec.classList.add("hidden");
    return;
  }

  hero.classList.add("hidden");
  carousels.classList.add("hidden");
  resultsSec.classList.remove("hidden");
  resultsTitle.textContent = `Resultados para "${query}"`;
  resultsGrid.innerHTML = "";

  const catalog = Store.getCatalog();
  const matches = catalog.filter(
    (item) =>
      item.title.toLowerCase().includes(query) ||
      item.genre.toLowerCase().includes(query) ||
      String(item.year).includes(query) ||
      item.description.toLowerCase().includes(query)
  );

  if (matches.length === 0) {
    resultsGrid.innerHTML = `<p style="color:var(--text-secondary);">Nenhum título corresponde à sua busca.</p>`;
    return;
  }

  for (const item of matches) {
    resultsGrid.appendChild(await createMediaCard(item));
  }
}

async function openDetailsModal(item) {
  const modal = document.getElementById("detailsModal");
  const banner = document.getElementById("modalBanner");
  const title = document.getElementById("modalTitle");
  const meta = document.getElementById("modalMeta");
  const desc = document.getElementById("modalDesc");
  const playBtn = document.getElementById("modalPlayBtn");
  const favBtn = document.getElementById("modalFavBtn");
  const epSection = document.getElementById("modalEpisodesSection");
  const seasonSelect = document.getElementById("modalSeasonSelect");
  const epList = document.getElementById("modalEpisodesList");

  const bannerSrc = await resolveAsset(item.banner || item.poster);
  banner.style.backgroundImage = `url('${bannerSrc}')`;
  title.textContent = item.title;
  desc.textContent = item.description;
  meta.innerHTML = `
    <span class="meta-tag">${item.type === "series" ? "SÉRIE" : "FILME"}</span>
    <span>${item.year}</span>
    <span>•</span>
    <span>${item.genre}</span>
  `;

  const syncFav = () => {
    const isFav = Store.isFavorite(item.id);
    favBtn.textContent = isFav ? "✓ Na Minha Lista" : "+ Minha Lista";
  };
  syncFav();

  favBtn.onclick = () => {
    Store.toggleFavorite(item.id);
    syncFav();
  };

  if (item.type === "series") {
    epSection.classList.remove("hidden");
    const episodes = item.episodes || [];
    const seasons = [...new Set(episodes.map((e) => e.season))].sort((a, b) => a - b);

    seasonSelect.innerHTML = "";
    seasons.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s;
      opt.textContent = `Temporada ${s}`;
      seasonSelect.appendChild(opt);
    });

    const renderSeasonEpisodes = (seasonNum) => {
      epList.innerHTML = "";
      const filteredEps = episodes
        .filter((e) => Number(e.season) === Number(seasonNum))
        .sort((a, b) => a.number - b.number);

      if (filteredEps.length === 0) {
        epList.innerHTML = `<p style="color:var(--text-secondary);">Nenhum episódio cadastrado nesta série.</p>`;
        return;
      }

      filteredEps.forEach((ep) => {
        const div = document.createElement("div");
        div.className = "episode-item";
        div.innerHTML = `
          <div class="episode-num">${ep.number}</div>
          <div class="episode-info">
            <h4>${ep.title}</h4>
            <p>${ep.description || "Clique para reproduzir este episódio."}</p>
          </div>
          <button class="card-btn-play">&#9654;</button>
        `;
        div.addEventListener("click", () => openPlayer(item.id, ep.id));
        epList.appendChild(div);
      });
    };

    if (seasons.length > 0) {
      renderSeasonEpisodes(seasons[0]);
      seasonSelect.onchange = (e) => renderSeasonEpisodes(e.target.value);
    } else {
      epList.innerHTML = `<p style="color:var(--text-secondary);">Nenhum episódio cadastrado ainda.</p>`;
    }

    playBtn.onclick = () => {
      if (episodes.length === 0) return showToast("Série sem episódios cadastrados.");
      openPlayer(item.id, episodes[0].id);
    };
  } else {
    epSection.classList.add("hidden");
    playBtn.onclick = () => openPlayer(item.id);
  }

  modal.classList.remove("hidden");
}

/* ==========================================================================
   6. PLAYER INTERNO HTML5 + HLS + LEGENDAS + CONTINUAR ASSISTINDO
   ========================================================================== */
async function initPlayerPage() {
  const params = new URLSearchParams(window.location.search);
  const mediaId = params.get("id");
  const episodeId = params.get("ep");

  const catalog = Store.getCatalog();
  const media = catalog.find((m) => m.id === mediaId);

  if (!media) {
    showToast("Título não encontrado.");
    setTimeout(() => (window.location.href = "index.html"), 1500);
    return;
  }

  const video = document.getElementById("cinemaxVideo");
  const wrapper = document.getElementById("playerWrapper");
  const loader = document.getElementById("playerLoader");
  const titleEl = document.getElementById("playerMediaTitle");
  const subtitleEl = document.getElementById("playerMediaSubtitle");

  let targetVideoSrc = media.videoUrl;
  let targetSubSrc = media.subtitleUrl;
  let currentEpisode = null;

  if (media.type === "series") {
    const episodes = media.episodes || [];
    currentEpisode = episodes.find((e) => e.id === episodeId) || episodes[0];
    if (!currentEpisode) {
      showToast("Nenhum episódio encontrado.");
      return;
    }
    targetVideoSrc = currentEpisode.videoUrl;
    targetSubSrc = currentEpisode.subtitleUrl;
    titleEl.textContent = media.title;
    subtitleEl.textContent = `T${currentEpisode.season}:E${currentEpisode.number} — ${currentEpisode.title}`;

    const currentIndex = episodes.findIndex((e) => e.id === currentEpisode.id);
    if (currentIndex >= 0 && currentIndex < episodes.length - 1) {
      const nextEp = episodes[currentIndex + 1];
      const nextBtn = document.getElementById("nextEpisodeBtn");
      nextBtn.classList.remove("hidden");
      nextBtn.onclick = () => openPlayer(media.id, nextEp.id);
    }
  } else {
    titleEl.textContent = media.title;
    subtitleEl.textContent = `${media.year} • ${media.genre}`;
  }

  const resolvedVideoUrl = await resolveAsset(targetVideoSrc);
  const resolvedSubUrl = targetSubSrc ? await resolveAsset(targetSubSrc) : "";

  if (resolvedSubUrl) {
    const track = document.createElement("track");
    track.kind = "subtitles";
    track.label = "Português";
    track.srclang = "pt";
    track.src = resolvedSubUrl;
    track.default = true;
    video.appendChild(track);
  }

  if (resolvedVideoUrl.includes(".m3u8") && window.Hls && Hls.isSupported()) {
    const hls = new Hls();
    hls.loadSource(resolvedVideoUrl);
    hls.attachMedia(video);
  } else {
    video.src = resolvedVideoUrl;
  }

  const savedProgress = Store.getProgress(media.id, currentEpisode ? currentEpisode.id : null);
  video.addEventListener("loadedmetadata", () => {
    loader.classList.add("hidden");
    if (savedProgress && savedProgress.currentTime > 5) {
      video.currentTime = savedProgress.currentTime;
      showToast(`Retomando de ${formatTime(savedProgress.currentTime)}`);
    }
    video.play().catch(() => {});
  });

  video.addEventListener("waiting", () => loader.classList.remove("hidden"));
  video.addEventListener("playing", () => loader.classList.add("hidden"));

  const playPauseBtn = document.getElementById("playPauseBtn");
  const playIcon = document.getElementById("playIcon");
  const pauseIcon = document.getElementById("pauseIcon");
  const rewindBtn = document.getElementById("rewindBtn");
  const forwardBtn = document.getElementById("forwardBtn");
  const muteBtn = document.getElementById("muteBtn");
  const volumeSlider = document.getElementById("volumeSlider");
  const progressContainer = document.getElementById("progressContainer");
  const progressBarFill = document.getElementById("progressBarFill");
  const timeDisplay = document.getElementById("timeDisplay");
  const subtitleToggleBtn = document.getElementById("subtitleToggleBtn");
  const fullscreenBtn = document.getElementById("fullscreenBtn");

  const togglePlay = () => {
    if (video.paused) video.play();
    else video.pause();
  };

  video.addEventListener("play", () => {
    playIcon.classList.add("hidden");
    pauseIcon.classList.remove("hidden");
  });

  video.addEventListener("pause", () => {
    pauseIcon.classList.add("hidden");
    playIcon.classList.remove("hidden");
  });

  playPauseBtn.addEventListener("click", togglePlay);
  video.addEventListener("click", togglePlay);

  rewindBtn.addEventListener("click", () => {
    video.currentTime = Math.max(0, video.currentTime - 10);
  });

  forwardBtn.addEventListener("click", () => {
    video.currentTime = Math.min(video.duration || 0, video.currentTime + 10);
  });

  volumeSlider.addEventListener("input", (e) => {
    video.volume = e.target.value;
    video.muted = video.volume === 0;
  });

  muteBtn.addEventListener("click", () => {
    video.muted = !video.muted;
    volumeSlider.value = video.muted ? 0 : video.volume || 1;
  });

  let lastSavedSecond = 0;
  video.addEventListener("timeupdate", () => {
    const percent = video.duration ? (video.currentTime / video.duration) * 100 : 0;
    progressBarFill.style.width = `${percent}%`;
    timeDisplay.textContent = `${formatTime(video.currentTime)} / ${formatTime(video.duration)}`;

    const currentSec = Math.floor(video.currentTime);
    if (Math.abs(currentSec - lastSavedSecond) >= 4) {
      lastSavedSecond = currentSec;
      Store.saveProgress(
        media.id,
        currentEpisode ? currentEpisode.id : null,
        video.currentTime,
        video.duration
      );
    }
  });

  progressContainer.addEventListener("click", (e) => {
    const rect = progressContainer.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    if (video.duration) {
      video.currentTime = ratio * video.duration;
    }
  });

  subtitleToggleBtn.addEventListener("click", () => {
    if (!video.textTracks || video.textTracks.length === 0) {
      showToast("Nenhuma faixa de legenda cadastrada para este vídeo.");
      return;
    }
    const track = video.textTracks[0];
    const isShowing = track.mode === "showing";
    track.mode = isShowing ? "hidden" : "showing";
    subtitleToggleBtn.classList.toggle("active", !isShowing);
    showToast(!isShowing ? "Legendas ativadas" : "Legendas desativadas");
  });

  fullscreenBtn.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      wrapper.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      togglePlay();
    } else if (e.code === "ArrowLeft") {
      video.currentTime = Math.max(0, video.currentTime - 10);
    } else if (e.code === "ArrowRight") {
      video.currentTime = Math.min(video.duration || 0, video.currentTime + 10);
    } else if (e.key.toLowerCase() === "f") {
      fullscreenBtn.click();
    }
  });

  let uiTimeout;
  wrapper.addEventListener("mousemove", () => {
    wrapper.classList.remove("hide-ui");
    clearTimeout(uiTimeout);
    uiTimeout = setTimeout(() => {
      if (!video.paused) wrapper.classList.add("hide-ui");
    }, 3000);
  });
}

/* ==========================================================================
   7. PAINEL ADMINISTRATIVO (SENHA, CRUD, UPLOADS, SÉRIES E CATEGORIAS)
   ========================================================================== */
function initAdminPage() {
  const authScreen = document.getElementById("adminAuthScreen");
  const dashboard = document.getElementById("adminDashboard");
  const loginForm = document.getElementById("adminLoginForm");
  const logoutBtn = document.getElementById("adminLogoutBtn");

  const checkSession = () => {
    if (sessionStorage.getItem(STORAGE_KEYS.ADMIN_AUTH) === "authenticated") {
      authScreen.classList.add("hidden");
      dashboard.classList.remove("hidden");
      setupAdminWorkspace();
    }
  };

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const pass = document.getElementById("adminPasswordInput").value;
    if (pass === ADMIN_INITIAL_PASS) {
      sessionStorage.setItem(STORAGE_KEYS.ADMIN_AUTH, "authenticated");
      checkSession();
      showToast("Acesso administrativo liberado!");
    } else {
      showToast("Senha incorreta!");
    }
  });

  logoutBtn.addEventListener("click", () => {
    sessionStorage.removeItem(STORAGE_KEYS.ADMIN_AUTH);
    window.location.reload();
  });

  checkSession();
}

function setupAdminWorkspace() {
  document.querySelectorAll(".admin-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".admin-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const target = tab.dataset.tab;
      ["tabMediaForm", "tabSeriesEpisodes", "tabCategories", "tabCatalogList"].forEach((sec) => {
        document.getElementById(sec).classList.toggle("hidden", sec !== target);
      });
    });
  });

  const mediaTypeSelect = document.getElementById("mediaType");
  const movieVideoFields = document.getElementById("movieVideoFields");
  mediaTypeSelect.addEventListener("change", () => {
    movieVideoFields.classList.toggle("hidden", mediaTypeSelect.value === "series");
  });

  refreshAdminSelectors();
  renderAdminCatalogTable();
  renderAdminCategories();

  const mediaForm = document.getElementById("mediaForm");
  mediaForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const saveBtn = document.getElementById("saveMediaBtn");
    saveBtn.disabled = true;
    saveBtn.textContent = "Salvando arquivos...";

    try {
      const catalog = Store.getCatalog();
      const editId = document.getElementById("mediaId").value;
      const existing = editId ? catalog.find((i) => i.id === editId) : null;

      const posterFile = document.getElementById("posterFile").files[0];
      const bannerFile = document.getElementById("bannerFile").files[0];
      const videoFile = document.getElementById("videoFile").files[0];
      const subFile = document.getElementById("subtitleFile").files[0];

      const poster = posterFile
        ? await MediaFileDB.saveFile(posterFile)
        : document.getElementById("posterUrl").value.trim() || (existing ? existing.poster : "");

      const banner = bannerFile
        ? await MediaFileDB.saveFile(bannerFile)
        : document.getElementById("bannerUrl").value.trim() || (existing ? existing.banner : "");

      const videoUrl = videoFile
        ? await MediaFileDB.saveFile(videoFile)
        : document.getElementById("videoUrl").value.trim() || (existing ? existing.videoUrl : "");

      const subtitleUrl = subFile
        ? await MediaFileDB.saveFile(subFile)
        : document.getElementById("subtitleUrl").value.trim() || (existing ? existing.subtitleUrl : "");

      const isFeatured = document.getElementById("mediaFeatured").checked;
      if (isFeatured) {
        catalog.forEach((item) => (item.featured = false));
      }

      const payload = {
        id: existing ? existing.id : "cm_" + Date.now(),
        type: document.getElementById("mediaType").value,
        title: document.getElementById("mediaTitle").value.trim(),
        year: Number(document.getElementById("mediaYear").value),
        genre: document.getElementById("mediaGenre").value,
        description: document.getElementById("mediaDescription").value.trim(),
        poster,
        banner,
        videoUrl,
        subtitleUrl,
        featured: isFeatured,
        episodes: existing ? existing.episodes || [] : []
      };

      if (existing) {
        const idx = catalog.findIndex((i) => i.id === editId);
        catalog[idx] = payload;
        showToast("Título atualizado com sucesso!");
      } else {
        catalog.push(payload);
        showToast("Título cadastrado com sucesso!");
      }

      Store.saveCatalog(catalog);
      resetMediaForm();
      refreshAdminSelectors();
      renderAdminCatalogTable();
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "Salvar no Catálogo";
    }
  });

  document.getElementById("cancelEditBtn").addEventListener("click", resetMediaForm);

  const episodeForm = document.getElementById("episodeForm");
  episodeForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const seriesId = document.getElementById("episodeSeriesSelect").value;
    if (!seriesId) return showToast("Cadastre uma série primeiro.");

    const catalog = Store.getCatalog();
    const series = catalog.find((s) => s.id === seriesId);
    if (!series) return;

    const epVideoFile = document.getElementById("episodeVideoFile").files[0];
    const epSubFile = document.getElementById("episodeSubFile").files[0];

    const videoUrl = epVideoFile
      ? await MediaFileDB.saveFile(epVideoFile)
      : document.getElementById("episodeVideoUrl").value.trim();

    if (!videoUrl) return showToast("Informe o link ou faça upload do vídeo do episódio.");

    const subtitleUrl = epSubFile
      ? await MediaFileDB.saveFile(epSubFile)
      : document.getElementById("episodeSubUrl").value.trim();

    series.episodes = series.episodes || [];
    series.episodes.push({
      id: "ep_" + Date.now(),
      season: Number(document.getElementById("episodeSeason").value),
      number: Number(document.getElementById("episodeNumber").value),
      title: document.getElementById("episodeTitle").value.trim(),
      description: document.getElementById("episodeDesc").value.trim(),
      videoUrl,
      subtitleUrl
    });

    Store.saveCatalog(catalog);
    episodeForm.reset();
    document.getElementById("episodeSeriesSelect").value = seriesId;
    renderSeriesEpisodesAdminList(seriesId);
    showToast("Episódio adicionado à série!");
  });

  document.getElementById("episodeSeriesSelect").addEventListener("change", (e) => {
    renderSeriesEpisodesAdminList(e.target.value);
  });

  document.getElementById("categoryForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("newCategoryInput");
    const name = input.value.trim();
    if (!name) return;

    const categories = Store.getCategories();
    if (!categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
      categories.push(name);
      Store.saveCategories(categories);
      refreshAdminSelectors();
      renderAdminCategories();
      showToast(`Categoria "${name}" criada!`);
    } else {
      showToast("Esta categoria já existe.");
    }
    input.value = "";
  });

  document.getElementById("resetDemoCatalogBtn").addEventListener("click", () => {
    if (confirm("Deseja restaurar os filmes e séries demonstrativos originais?")) {
      Store.saveCatalog([...DEFAULT_CATALOG]);
      Store.saveCategories([...DEFAULT_CATEGORIES]);
      refreshAdminSelectors();
      renderAdminCatalogTable();
      renderAdminCategories();
      showToast("Catálogo restaurado!");
    }
  });
}

function resetMediaForm() {
  document.getElementById("mediaForm").reset();
  document.getElementById("mediaId").value = "";
  document.getElementById("formTitleHeading").textContent = "Adicionar Novo Filme ou Série";
  document.getElementById("cancelEditBtn").classList.add("hidden");
  document.getElementById("movieVideoFields").classList.remove("hidden");
}

function refreshAdminSelectors() {
  const categories = Store.getCategories();
  const genreSelect = document.getElementById("mediaGenre");
  genreSelect.innerHTML = categories
    .map((c) => `<option value="${c}">${c}</option>`)
    .join("");

  const catalog = Store.getCatalog();
  const seriesList = catalog.filter((i) => i.type === "series");
  const seriesSelect = document.getElementById("episodeSeriesSelect");
  seriesSelect.innerHTML =
    seriesList.length > 0
      ? seriesList.map((s) => `<option value="${s.id}">${s.title}</option>`).join("")
      : `<option value="">Nenhuma série cadastrada</option>`;

  if (seriesList.length > 0) {
    renderSeriesEpisodesAdminList(seriesList[0].id);
  } else {
    document.getElementById("seriesEpisodesAdminList").innerHTML =
      `<p style="color:var(--text-secondary);">Cadastre uma série na primeira aba para adicionar episódios.</p>`;
  }
}

function renderSeriesEpisodesAdminList(seriesId) {
  const container = document.getElementById("seriesEpisodesAdminList");
  const catalog = Store.getCatalog();
  const series = catalog.find((s) => s.id === seriesId);
  if (!series || !series.episodes || series.episodes.length === 0) {
    container.innerHTML = `<p style="color:var(--text-secondary);">Nenhum episódio cadastrado nesta série.</p>`;
    return;
  }

  container.innerHTML = series.episodes
    .map(
      (ep) => `
      <div class="episode-item" style="justify-content:space-between; margin-bottom:8px;">
        <div>
          <strong>T${ep.season}:E${ep.number} — ${ep.title}</strong>
          <p style="font-size:0.8rem; color:var(--text-secondary);">${ep.description || ""}</p>
        </div>
        <button class="btn btn-danger btn-sm" onclick="deleteSeriesEpisode('${series.id}', '${ep.id}')">Excluir</button>
      </div>
    `
    )
    .join("");
}

window.deleteSeriesEpisode = async function (seriesId, episodeId) {
  const catalog = Store.getCatalog();
  const series = catalog.find((s) => s.id === seriesId);
  if (!series) return;
  const ep = series.episodes.find((e) => e.id === episodeId);
  if (ep && ep.videoUrl) await MediaFileDB.deleteFile(ep.videoUrl);
  series.episodes = series.episodes.filter((e) => e.id !== episodeId);
  Store.saveCatalog(catalog);
  renderSeriesEpisodesAdminList(seriesId);
  showToast("Episódio excluído.");
};

function renderAdminCategories() {
  const list = document.getElementById("categoriesChipList");
  const categories = Store.getCategories();
  list.innerHTML = categories
    .map(
      (cat) => `
      <div class="cat-chip">
        <span>${cat}</span>
        <button type="button" onclick="deleteCategory('${cat}')" title="Remover">&times;</button>
      </div>
    `
    )
    .join("");
}

window.deleteCategory = function (name) {
  const categories = Store.getCategories().filter((c) => c !== name);
  Store.saveCategories(categories);
  refreshAdminSelectors();
  renderAdminCategories();
  showToast("Categoria removida.");
};

async function renderAdminCatalogTable() {
  const tbody = document.getElementById("adminCatalogTableBody");
  const catalog = Store.getCatalog();
  tbody.innerHTML = "";

  for (const item of catalog) {
    const posterSrc = await resolveAsset(item.poster);
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><img src="${posterSrc}" class="admin-thumb" alt="" /></td>
      <td><strong>${item.title}</strong></td>
      <td>${item.type === "series" ? `Série (${(item.episodes || []).length} eps)` : "Filme"}</td>
      <td>${item.year}</td>
      <td>${item.genre}</td>
      <td>${item.featured ? `<span class="badge-pill featured">Destaque</span>` : `<span class="badge-pill">Ativo</span>`}</td>
      <td>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button class="btn btn-outline btn-sm" onclick="editMediaItem('${item.id}')">Editar</button>
          <button class="btn btn-secondary btn-sm" onclick="setFeaturedItem('${item.id}')">Destacar</button>
          <button class="btn btn-danger btn-sm" onclick="deleteMediaItem('${item.id}')">Excluir</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  }
}

window.editMediaItem = function (id) {
  const item = Store.getCatalog().find((i) => i.id === id);
  if (!item) return;

  document.querySelector('[data-tab="tabMediaForm"]').click();
  document.getElementById("formTitleHeading").textContent = `Editando: ${item.title}`;
  document.getElementById("mediaId").value = item.id;
  document.getElementById("mediaType").value = item.type;
  document.getElementById("mediaTitle").value = item.title;
  document.getElementById("mediaYear").value = item.year;
  document.getElementById("mediaGenre").value = item.genre;
  document.getElementById("mediaDescription").value = item.description;
  document.getElementById("posterUrl").value = item.poster.startsWith("idb_") ? "" : item.poster;
  document.getElementById("bannerUrl").value = item.banner.startsWith("idb_") ? "" : item.banner;
  document.getElementById("videoUrl").value = item.videoUrl && !item.videoUrl.startsWith("idb_") ? item.videoUrl : "";
  document.getElementById("subtitleUrl").value = item.subtitleUrl && !item.subtitleUrl.startsWith("idb_") ? item.subtitleUrl : "";
  document.getElementById("mediaFeatured").checked = Boolean(item.featured);

  document.getElementById("movieVideoFields").classList.toggle("hidden", item.type === "series");
  document.getElementById("cancelEditBtn").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
};

window.setFeaturedItem = function (id) {
  const catalog = Store.getCatalog();
  catalog.forEach((item) => (item.featured = item.id === id));
  Store.saveCatalog(catalog);
  renderAdminCatalogTable();
  showToast("Banner principal atualizado!");
};

window.deleteMediaItem = async function (id) {
  if (!confirm("Tem certeza que deseja excluir este título do catálogo?")) return;
  const catalog = Store.getCatalog();
  const target = catalog.find((i) => i.id === id);
  if (target) {
    await MediaFileDB.deleteFile(target.poster);
    await MediaFileDB.deleteFile(target.banner);
    await MediaFileDB.deleteFile(target.videoUrl);
  }
  Store.saveCatalog(catalog.filter((i) => i.id !== id));
  refreshAdminSelectors();
  renderAdminCatalogTable();
  showToast("Título excluído com sucesso!");
};

/* ==========================================================================
   8. INICIALIZAÇÃO AUTOMÁTICA POR PÁGINA
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;
  if (page === "home") initHomePage();
  else if (page === "player") initPlayerPage();
  else if (page === "admin") initAdminPage();
});
