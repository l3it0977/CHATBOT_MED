import { themeManager } from './theme.js';

// Gestor de interfaz de usuario
class UIManager {
  constructor() {
    this.currentSection = "home";
    this.toastContainer = null;
    this.loadingOverlay = null;
    this.themeButton = null;
    this.themeIcon = null;
  }

  // Inicializar UI
  init() {
    this.toastContainer = document.getElementById("toastContainer");
    this.loadingOverlay = document.getElementById("loadingOverlay");
    this.themeButton = document.getElementById("themeToggle");
    this.themeIcon = this.themeButton?.querySelector("i");

    this.setupNavigation();
    this.setupTheme();
    this.setupConnectionStatus();
    this.setupButtons();

    console.log("[v0] UI Manager inicializado");
  }

  // Configurar navegación
  setupNavigation() {
    const navLinks = document.querySelectorAll(".nav-link");
    const contentDiv = document.getElementById("content");

    // Cargar la página inicial (home)
    this.loadPage("pages/home.html");

    navLinks.forEach((link) => {
      link.addEventListener("click", async (e) => {
        e.preventDefault();
        const pageUrl = link.getAttribute("href");
        const pageName = link.getAttribute("data-page");
        
        // Actualizar navegación activa
        navLinks.forEach(l => l.classList.remove("active"));
        link.classList.add("active");

        // Cargar contenido de la página
        await this.loadPage(pageUrl);

        // Actualizar URL sin recargar
        history.pushState({}, "", pageUrl);
      });
    });
  }

  // Cargar página
  async loadPage(url) {
    try {
      const contentDiv = document.getElementById("content");
      
      this.showLoading();

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const html = await response.text();

      // Extraer el contenido del body
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const bodyContent = doc.querySelector('.container').innerHTML;

      // Insertar el contenido y ocultar loading
      contentDiv.innerHTML = `<div class="container">${bodyContent}</div>`;
      this.hideLoading();

      // Reinicializar componentes específicos según la página
      const pageName = url.split('/').pop().replace('.html', '');
      this.initializePageComponents(pageName);
    } catch (error) {
      console.error("Error loading page:", error);
      this.showToast("Error al cargar la página", "error");
      this.hideLoading();
    }
  }

  // Inicializar componentes específicos de cada página
  initializePageComponents(pageName) {
    switch(pageName) {
      case 'chat':
        if (window.chatManager) {
          window.chatManager.init();
        }
        break;
      case 'documents':
        if (window.documentManager) {
          window.documentManager.init();
        }
        break;
      case 'home':
        const startChatBtn = document.getElementById('startChatBtn');
        const uploadDocBtn = document.getElementById('uploadDocBtn');
        
        if (startChatBtn) {
          startChatBtn.addEventListener('click', () => {
            document.querySelector('[data-page="chat"]').click();
          });
        }
        if (uploadDocBtn) {
          uploadDocBtn.addEventListener('click', () => {
            document.querySelector('[data-page="documents"]').click();
          });
        }
        break;
    }
  }

  // El tema ahora se maneja a través de next-themes
  setupTheme() {
    if (!this.themeButton || !this.themeIcon) return;

    // Actualizar el icono basado en el tema actual
    const updateThemeIcon = (state) => {
      this.themeIcon.className = state.isDark ? "fas fa-sun" : "fas fa-moon";
    };

    // Suscribirse a cambios de tema
    themeManager.subscribe(updateThemeIcon);

    // Toggle de tema al hacer clic
    this.themeButton.addEventListener("click", () => {
      themeManager.toggleTheme();
    });
  }

  // Configurar estado de conexión
  setupConnectionStatus() {
    window.eventBus.on("connectionStatusChanged", (status) => {
      this.updateConnectionStatus(status);
    });
  }

  // Actualizar estado de conexión
  updateConnectionStatus(status) {
    const connectionStatus = document.getElementById("connectionStatus");
    if (!connectionStatus) return;

    const indicator = connectionStatus.querySelector(".status-indicator");
    const text = connectionStatus.querySelector("span");

    if (indicator) {
      indicator.className = `status-indicator ${status}`;
    }

    if (text) {
      switch (status) {
        case window.CONFIG.CONNECTION_STATUS.ONLINE:
          text.textContent = "Conectado";
          break;
        case window.CONFIG.CONNECTION_STATUS.OFFLINE:
          text.textContent = "Desconectado";
          break;
        case window.CONFIG.CONNECTION_STATUS.CONNECTING:
          text.textContent = "Conectando...";
          break;
      }
    }
  }

  // Configurar botones principales
  setupButtons() {
    const startChatBtn = document.getElementById("startChatBtn");
    const newSessionBtn = document.getElementById("newSessionBtn");
    const clearChatBtn = document.getElementById("clearChatBtn");
    const exportChatBtn = document.getElementById("exportChatBtn");

    if (startChatBtn) {
      startChatBtn.addEventListener("click", () => {
        this.showSection("chat");
        this.initializeSessionIfNeeded();
      });
    }

    if (newSessionBtn) {
      newSessionBtn.addEventListener("click", () => {
        this.createNewSession();
      });
    }

    if (clearChatBtn) {
      clearChatBtn.addEventListener("click", () => {
        if (confirm("¿Estás seguro de que quieres limpiar el chat?")) {
          window.chatManager?.clearChat();
        }
      });
    }

    if (exportChatBtn) {
      exportChatBtn.addEventListener("click", () => {
        window.chatManager?.exportChat();
      });
    }
  }

  // Mostrar sección
  showSection(sectionId) {
    // Ocultar todas las secciones
    const sections = document.querySelectorAll(".section");
    sections.forEach((section) => {
      section.classList.remove("active");
    });

    // Mostrar sección seleccionada
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
      targetSection.classList.add("active");
      this.currentSection = sectionId;
    }

    // Actualizar navegación
    const navLinks = document.querySelectorAll(".nav-link");
    navLinks.forEach((link) => {
      link.classList.remove("active");
      if (link.getAttribute("href") === `#${sectionId}`) {
        link.classList.add("active");
      }
    });

    // Acciones específicas por sección
    if (sectionId === "documents" && window.documentManager) {
      window.documentManager.loadDocuments();
    }
  }

  // Mostrar toast
  showToast(message, type = "info", duration = window.CONFIG.TOAST_DURATION) {
    if (!this.toastContainer) return;

    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <i class="${this.getToastIcon(type)}"></i>
      <span>${message}</span>
    `;

    this.toastContainer.appendChild(toast);

    // Auto-remove después de duration ms
    setTimeout(() => {
      toast.classList.add("fade-out");
      setTimeout(() => toast.remove(), 300);
    }, duration);

    // Click to remove
    toast.addEventListener("click", () => {
      toast.remove();
    });
  }

  // Obtener icono para toast
  getToastIcon(type) {
    switch (type) {
      case "success":
        return "fas fa-check-circle";
      case "error":
        return "fas fa-exclamation-circle";
      case "warning":
        return "fas fa-exclamation-triangle";
      default:
        return "fas fa-info-circle";
    }
  }

  // Mostrar loading
  showLoading(message = "Procesando con IA...") {
    if (this.loadingOverlay) {
      const loadingText = this.loadingOverlay.querySelector("p");
      if (loadingText) {
        loadingText.textContent = message;
      }
      this.loadingOverlay.classList.add("active");
      window.AppState.isLoading = true;
    }
  }

  // Ocultar loading
  hideLoading() {
    if (this.loadingOverlay) {
      this.loadingOverlay.classList.remove("active");
      window.AppState.isLoading = false;
    }
  }

  // Inicializar sesión si es necesario
  async initializeSessionIfNeeded() {
    if (!window.AppState.currentSession) {
      try {
        this.showLoading("Iniciando sesión...");
        await window.API.initializeSession();
        this.hideLoading();
      } catch (error) {
        this.hideLoading();
        this.showToast("Error al inicializar sesión: " + error.message, "error");
      }
    }
  }

  // Crear nueva sesión
  async createNewSession() {
    if (confirm("¿Estás seguro de que quieres crear una nueva sesión? Se perderá el historial actual.")) {
      try {
        this.showLoading("Creando nueva sesión...");

        // Limpiar estado actual
        window.AppState.currentSession = null;
        window.AppState.messages = [];
        window.AppState.documents = [];
        window.AppState.stats = {
          totalMessages: 0,
          totalDocuments: 0,
          totalChunks: 0,
          totalEntities: 0
        };

        // Crear nueva sesión
        await window.API.initializeSession();

        // Limpiar UI
        if (window.chatManager) {
          window.chatManager.clearChat();
        }

        this.hideLoading();
        this.showToast("Nueva sesión creada exitosamente", "success");
      } catch (error) {
        this.hideLoading();
        this.showToast("Error al crear nueva sesión: " + error.message, "error");
      }
    }
  }
}

// Instancia global del UI manager
window.UI = new UIManager();

console.log("[v0] UI Manager inicializado");