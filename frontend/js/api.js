// Event Bus para comunicación entre componentes
const eventBus = {
  listeners: {},
  
  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  },

  off(event, callback) {
    if (this.listeners[event]) {
      this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    }
  },

  emit(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => callback(data));
    }
    console.log(`Event: ${event}, Data:`, data);
  }
};

const Utils = {
  validatePDFFile: (file) => {
    const errors = [];
    if (file.type !== "application/pdf") {
      errors.push("El archivo no es un PDF");
    }
    if (file.size > CONFIG.MAX_FILE_SIZE) {
      errors.push("El archivo es demasiado grande");
    }
    return errors;
  }
};

// Cliente API para comunicación con el backend
class APIClient {
  constructor(baseURL = CONFIG.API_BASE_URL) {
    this.baseURL = baseURL
    this.timeout = 30000 // 30 segundos
    this.connectionStatus = 'offline'
  }

  // Método base para hacer peticiones
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), this.timeout)

    try {
      const config = {
        signal: controller.signal,
        ...options,
        headers: {
          ...options.headers,
        }
      }
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    }

    // Agregar timeout manual
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), this.timeout)
    config.signal = controller.signal

    try {
      console.log("[v0] API Request:", url, config)
      const response = await fetch(url, config)
      clearTimeout(timeoutId)

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()
      console.log("[v0] API Response:", data)
      return data
    } catch (error) {
      clearTimeout(timeoutId)
      console.error("[v0] API Error:", error)

      if (error.name === "AbortError") {
        throw new Error("La petición tardó demasiado tiempo")
      }

      throw error
    }
  }

  // Verificar estado del servidor
  async healthCheck() {
    try {
      const response = await this.request("/health")
      return response
    } catch (error) {
      throw new Error("No se pudo conectar con el servidor")
    }
  }

  // Crear nueva sesión
  async createSession(userId = null) {
    try {
      const response = await this.request("/session/create", {
        method: "POST",
        body: JSON.stringify({ user_id: userId }),
      })

      if (response.success) {
        return response.session_id
      } else {
        throw new Error(response.error || "Error al crear sesión")
      }
    } catch (error) {
      throw new Error(`Error al crear sesión: ${error.message}`)
    }
  }

  // Enviar mensaje al chat
  async sendMessage(message, sessionId) {
    try {
      const response = await this.request("/chat/message", {
        method: "POST",
        body: JSON.stringify({
          message: message,
          session_id: sessionId,
        }),
      })

      if (response.success) {
        return {
          response: response.response,
          intent: response.intent,
          context: response.context,
          sessionId: response.session_id,
        }
      } else {
        throw new Error(response.error || "Error al enviar mensaje")
      }
    } catch (error) {
      throw new Error(`Error al enviar mensaje: ${error.message}`)
    }
  }

  // Subir documento PDF
  async uploadDocument(file, sessionId, onProgress = null) {
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("session_id", sessionId);

      const xhr = new XMLHttpRequest();

      return new Promise((resolve, reject) => {
        xhr.upload.addEventListener("progress", (e) => {
          if (e.lengthComputable && onProgress) {
            const percentComplete = (e.loaded / e.total) * 100
            onProgress(percentComplete)
          }
        })

        xhr.addEventListener("load", () => {
          try {
            const response = JSON.parse(xhr.responseText)
            if (xhr.status === 200 && response.success) {
              resolve({
                documentId: response.document_id,
                chunks: response.chunks,
                entities: response.entities,
                filename: response.filename,
              })
            } else {
              reject(new Error(response.error || "Error al subir documento"))
            }
          } catch (error) {
            reject(new Error("Error al procesar respuesta del servidor"))
          }
        })

        xhr.addEventListener("error", () => {
          reject(new Error("Error de red al subir documento"))
        })

        xhr.addEventListener("timeout", () => {
          reject(new Error("Tiempo de espera agotado al subir documento"))
        })

        xhr.open("POST", `${this.baseURL}/document/upload`)
        xhr.timeout = this.timeout
        xhr.send(formData)
      })
    } catch (error) {
      throw new Error(`Error al subir documento: ${error.message}`)
    }
  }

  // Obtener historial de conversación
  async getConversationHistory(sessionId) {
    try {
      const response = await this.request(`/session/history/${sessionId}`)

      if (response.success) {
        return response.history
      } else {
        throw new Error(response.error || "Error al obtener historial")
      }
    } catch (error) {
      throw new Error(`Error al obtener historial: ${error.message}`)
    }
  }

  // Obtener estadísticas de sesión
  async getSessionStats(sessionId) {
    try {
      const response = await this.request(`/session/stats/${sessionId}`)

      if (response.success) {
        return response.stats
      } else {
        throw new Error(response.error || "Error al obtener estadísticas")
      }
    } catch (error) {
      throw new Error(`Error al obtener estadísticas: ${error.message}`)
    }
  }

  // Listar documentos de una sesión
  async listDocuments(sessionId) {
    try {
      const response = await this.request(`/documents/list/${sessionId}`)

      if (response.success) {
        return response.documents
      } else {
        throw new Error(response.error || "Error al listar documentos")
      }
    } catch (error) {
      throw new Error(`Error al listar documentos: ${error.message}`)
    }
  }
}

// Exponer eventBus globalmente
window.eventBus = eventBus;

// Instancia global del cliente API
window.apiClient = new APIClient();

// Funciones de utilidad para la API globalmente expuestas
window.API = {
  // Verificar conexión con el servidor
  async checkConnection() {
    try {
      await apiClient.healthCheck()
      AppState.connectionStatus = CONFIG.CONNECTION_STATUS.ONLINE;
      eventBus.emit("connectionStatusChanged", CONFIG.CONNECTION_STATUS.ONLINE);
      return true;
    } catch (error) {
      AppState.connectionStatus = CONFIG.CONNECTION_STATUS.OFFLINE;
      eventBus.emit("connectionStatusChanged", CONFIG.CONNECTION_STATUS.OFFLINE);
      return false;
    }
  },

  // Inicializar sesión
  async initializeSession() {
    try {
      AppState.connectionStatus = CONFIG.CONNECTION_STATUS.CONNECTING;
      eventBus.emit("connectionStatusChanged", CONFIG.CONNECTION_STATUS.CONNECTING);

      // Verificar conexión primero
      const isConnected = await API.checkConnection();
      if (!isConnected) {
        throw new Error("No se pudo conectar con el servidor");
      }

      // Crear nueva sesión
      const sessionId = await apiClient.createSession();
      AppState.currentSession = sessionId;

      // Guardar en localStorage
      localStorage.setItem(CONFIG.STORAGE_KEYS.SESSION_ID, sessionId);

      eventBus.emit("sessionCreated", sessionId);
      return sessionId;
    } catch (error) {
      console.error("[v0] Error al inicializar sesión:", error)
      throw error
    }
  },

  // Enviar mensaje
  async sendMessage(message) {
    if (!AppState.currentSession) {
      throw new Error("No hay sesión activa")
    }

    try {
      const response = await apiClient.sendMessage(message, AppState.currentSession);

      // Actualizar estadísticas
      AppState.stats.totalMessages++;

      return response;
    } catch (error) {
      console.error("[v0] Error al enviar mensaje:", error)
      throw error
    }
  },

  // Subir documento
  async uploadDocument(file, onProgress = null) {
    if (!AppState.currentSession) {
      throw new Error("No hay sesión activa")
    }

    // Validar archivo
    const validationErrors = Utils.validatePDFFile(file)
    if (validationErrors.length > 0) {
      throw new Error(validationErrors.join(", "))
    }

    try {
      const result = await apiClient.uploadDocument(file, AppState.currentSession, onProgress)

      // Actualizar estadísticas
      AppState.stats.totalDocuments++
      AppState.stats.totalChunks += result.chunks
      AppState.stats.totalEntities += result.entities

      eventBus.emit("documentUploaded", result)
      return result
    } catch (error) {
      console.error("[v0] Error al subir documento:", error)
      throw error
    }
  },

  // Cargar historial
  async loadHistory() {
    if (!AppState.currentSession) {
      return []
    }

    try {
      const history = await apiClient.getConversationHistory(AppState.currentSession)
      AppState.messages = history
      eventBus.emit("historyLoaded", history)
      return history
    } catch (error) {
      console.error("[v0] Error al cargar historial:", error)
      return []
    }
  },

  // Cargar documentos
  async loadDocuments() {
    if (!AppState.currentSession) {
      return []
    }

    try {
      const documents = await apiClient.listDocuments(AppState.currentSession)
      AppState.documents = documents
      eventBus.emit("documentsLoaded", documents)
      return documents
    } catch (error) {
      console.error("[v0] Error al cargar documentos:", error)
      return []
    }
  },
}

console.log("[v0] Cliente API inicializado")
