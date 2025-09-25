// Archivo principal de la aplicación
class RobotechApp {
  constructor() {
    this.initialized = false;
    this.apiClient = null;
    this.ui = null;
  }

  // Inicializar aplicación
  async init() {
    if (this.initialized) return;

    console.log("[v0] Iniciando ROBOTECH App...");

    try {
      // Inicializar componentes
      this.apiClient = new APIClient();
      this.ui = new UIManager();
      
      // Inicializar UI
      this.ui.init();
      
      // Verificar conexión con el backend
      await this.checkBackendConnection();
      
      // Configurar verificación periódica de conexión
      this.setupConnectionCheck();

      this.initialized = true;
      console.log("[v0] ROBOTECH App inicializada exitosamente");
    } catch (error) {
      console.error("[v0] Error al inicializar la aplicación:", error)
      window.UI.showToast("Error al inicializar la aplicación: " + error.message, "error")
    }
  }

  // Verificar conexión con el backend
  async checkBackendConnection() {
    console.log("[v0] Verificando conexión con el backend...")

    try {
      const isConnected = await window.API.checkConnection()

      if (isConnected) {
        console.log("[v0] Conexión con el backend establecida")
        window.UI.showToast("Conectado al servidor ROBOTECH", "success")
      } else {
        console.warn("[v0] No se pudo conectar con el backend")
        window.UI.showToast(
          "No se pudo conectar con el servidor. Algunas funciones pueden no estar disponibles.",
          "warning",
        )
      }
    } catch (error) {
      console.error("[v0] Error al verificar conexión:", error)
      window.UI.showToast("Error de conexión: " + error.message, "error")
    }
  }

  // Cargar sesión guardada
  async loadSavedSession() {
    const savedSessionId = localStorage.getItem(window.CONFIG.STORAGE_KEYS.SESSION_ID)

    if (savedSessionId && window.AppState.connectionStatus === window.CONFIG.CONNECTION_STATUS.ONLINE) {
      console.log("[v0] Cargando sesión guardada:", savedSessionId)

      try {
        window.AppState.currentSession = savedSessionId

        // Cargar historial y documentos
        await Promise.all([window.API.loadHistory(), window.API.loadDocuments()])

        console.log("[v0] Sesión restaurada exitosamente")
        window.UI.showToast("Sesión anterior restaurada", "success")
      } catch (error) {
        console.warn("[v0] Error al cargar sesión guardada:", error)
        // Limpiar sesión inválida
        localStorage.removeItem(window.CONFIG.STORAGE_KEYS.SESSION_ID)
        window.AppState.currentSession = null
      }
    }
  }

  // Configurar verificación periódica de conexión
  setupConnectionCheck() {
    // Verificar conexión cada 30 segundos
    setInterval(async () => {
      if (window.AppState.connectionStatus !== window.CONFIG.CONNECTION_STATUS.CONNECTING) {
        await window.API.checkConnection()
      }
    }, 30000)

    // Verificar conexión cuando la ventana recupera el foco
    window.addEventListener("focus", async () => {
      await window.API.checkConnection()
    })

    // Verificar conexión cuando la ventana recupera el foco
    window.addEventListener("online", async () => {
      console.log("[v0] Conexión de red restaurada")
      await window.API.checkConnection()
    })

    window.addEventListener("offline", () => {
      console.log("[v0] Conexión de red perdida")
      window.AppState.connectionStatus = window.CONFIG.CONNECTION_STATUS.OFFLINE
      window.eventBus.emit("connectionStatusChanged", window.CONFIG.CONNECTION_STATUS.OFFLINE)
    })
  }

  // Manejar errores globales
  setupErrorHandling() {
    window.addEventListener("error", (event) => {
      console.error("[v0] Error global:", event.error)
      window.UI.showToast("Ocurrió un error inesperado", "error")
    })

    window.addEventListener("unhandledrejection", (event) => {
      console.error("[v0] Promise rechazada:", event.reason)
      window.UI.showToast("Error en operación asíncrona", "error")
    })
  }

  // Guardar estado antes de cerrar
  setupBeforeUnload() {
    window.addEventListener("beforeunload", () => {
      // Guardar estado actual
      if (window.AppState.currentSession) {
        localStorage.setItem(window.CONFIG.STORAGE_KEYS.SESSION_ID, window.AppState.currentSession)
      }

      // Guardar preferencias
      const preferences = {
        theme: window.AppState.theme,
        lastSection: window.UI.currentSection,
      }
      localStorage.setItem(window.CONFIG.STORAGE_KEYS.USER_PREFERENCES, JSON.stringify(preferences))
    })
  }
}

// Instancia global de la aplicación
const app = new RobotechApp()

// Inicializar cuando el DOM esté listo
document.addEventListener("DOMContentLoaded", async () => {
  console.log("[v0] DOM cargado, inicializando aplicación...")

  // Configurar manejo de errores
  app.setupErrorHandling()
  app.setupBeforeUnload()

  // Inicializar aplicación
  await app.init()
})

// Exportar para uso global si es necesario
window.RobotechApp = app
window.API = window.API
window.UI = window.UI
window.chatManager = window.chatManager
window.documentManager = window.documentManager
window.AppState = window.AppState
window.eventBus = window.eventBus

console.log("[v0] ROBOTECH Frontend cargado")
