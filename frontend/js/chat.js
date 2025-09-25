// Gestor del chat
class ChatManager {
  constructor() {
    this.messageContainer = null
    this.messageInput = null
    this.sendButton = null
    this.isTyping = false
    this.autoResizeTextarea = this.autoResizeTextarea.bind(this)
    this.handleKeyPress = this.handleKeyPress.bind(this)
  }

  // Inicializar el chat
  init() {
    this.messageContainer = document.getElementById("chatMessages")
    this.messageInput = document.getElementById("messageInput")
    this.sendButton = document.getElementById("sendBtn")

    if (!this.messageContainer || !this.messageInput || !this.sendButton) {
      console.error("[v0] Elementos del chat no encontrados")
      return
    }

    this.setupEventListeners()
    this.setupSuggestions()

    console.log("[v0] Chat inicializado")
  }

  // Configurar event listeners
  setupEventListeners() {
    // Input de mensaje
    this.messageInput.addEventListener("input", (e) => {
      this.autoResizeTextarea()
      this.updateSendButton()
    })

    this.messageInput.addEventListener("keypress", this.handleKeyPress)

    // Botón enviar
    this.sendButton.addEventListener("click", () => {
      this.sendMessage()
    })

    // Eventos del bus
    window.eventBus.on("sessionCreated", (sessionId) => {
      this.onSessionCreated(sessionId)
    })

    window.eventBus.on("historyLoaded", (history) => {
      this.loadMessages(history)
    })

    window.eventBus.on("documentUploaded", (document) => {
      this.addSystemMessage(
        `Documento "${document.filename}" procesado exitosamente. ${document.chunks} fragmentos y ${document.entities} entidades médicas extraídas.`,
      )
    })
  }

  // Configurar sugerencias
  setupSuggestions() {
    const suggestionsContainer = document.getElementById("inputSuggestions")
    if (!suggestionsContainer) return

    const suggestionButtons = suggestionsContainer.querySelectorAll(".suggestion-btn")
    suggestionButtons.forEach((button) => {
      button.addEventListener("click", () => {
        this.messageInput.value = button.textContent
        this.messageInput.focus()
        this.updateSendButton()
        this.autoResizeTextarea()
      })
    })
  }

  // Auto-resize del textarea
  autoResizeTextarea() {
    this.messageInput.style.height = "auto"
    this.messageInput.style.height = Math.min(this.messageInput.scrollHeight, 120) + "px"
  }

  // Manejar teclas presionadas
  handleKeyPress(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      this.sendMessage()
    }
  }

  // Actualizar estado del botón enviar
  updateSendButton() {
    const hasText = this.messageInput.value.trim().length > 0
    const hasSession = window.AppState.currentSession !== null
    this.sendButton.disabled = !hasText || !hasSession || this.isTyping
  }

  // Enviar mensaje
  async sendMessage() {
    const message = this.messageInput.value.trim()

    if (!message || this.isTyping) return

    if (!window.AppState.currentSession) {
      window.UI.showToast("No hay sesión activa. Creando nueva sesión...", "warning")
      try {
        await window.API.initializeSession()
      } catch (error) {
        window.UI.showToast("Error al crear sesión: " + error.message, "error")
        return
      }
    }

    // Limpiar input
    this.messageInput.value = ""
    this.autoResizeTextarea()
    this.updateSendButton()

    // Agregar mensaje del usuario
    this.addMessage(message, window.CONFIG.MESSAGE_TYPES.USER)

    // Mostrar indicador de escritura
    this.showTypingIndicator()

    try {
      // Enviar mensaje a la API
      const response = await window.API.sendMessage(message)

      // Ocultar indicador de escritura
      this.hideTypingIndicator()

      // Agregar respuesta del asistente
      this.addMessage(response.response, window.CONFIG.MESSAGE_TYPES.ASSISTANT, {
        intent: response.intent,
        context: response.context,
      })

      // Actualizar estadísticas
      this.updateStats()
    } catch (error) {
      this.hideTypingIndicator()
      this.addMessage(
        "Lo siento, ocurrió un error al procesar tu mensaje. Por favor, inténtalo de nuevo.",
        window.CONFIG.MESSAGE_TYPES.ASSISTANT,
        {
          error: true,
        },
      )
      window.UI.showToast("Error: " + error.message, "error")
    }
  }

  // Agregar mensaje al chat
  addMessage(content, type, metadata = {}) {
    const messageElement = this.createMessageElement(content, type, metadata)

    // Remover mensaje de bienvenida si existe
    const welcomeMessage = this.messageContainer.querySelector(".welcome-message")
    if (welcomeMessage && type !== window.CONFIG.MESSAGE_TYPES.SYSTEM) {
      welcomeMessage.remove()
    }

    this.messageContainer.appendChild(messageElement)
    this.scrollToBottom()

    // Guardar en el estado
    window.AppState.messages.push({
      content,
      type,
      metadata,
      timestamp: new Date().toISOString(),
    })
  }

  // Agregar mensaje del sistema
  addSystemMessage(content) {
    this.addMessage(content, window.CONFIG.MESSAGE_TYPES.SYSTEM)
  }

  // Crear elemento de mensaje
  createMessageElement(content, type, metadata = {}) {
    const messageDiv = document.createElement("div")
    messageDiv.className = `message ${type}`

    // Avatar
    const avatar = document.createElement("div")
    avatar.className = "message-avatar"

    if (type === window.CONFIG.MESSAGE_TYPES.USER) {
      avatar.innerHTML = '<i class="fas fa-user"></i>'
    } else if (type === window.CONFIG.MESSAGE_TYPES.ASSISTANT) {
      avatar.innerHTML = '<i class="fas fa-robot"></i>'
    } else {
      avatar.innerHTML = '<i class="fas fa-info-circle"></i>'
    }

    // Contenido
    const contentDiv = document.createElement("div")
    contentDiv.className = "message-content"

    // Procesar contenido (convertir saltos de línea, etc.)
    const processedContent = this.processMessageContent(content)
    contentDiv.innerHTML = processedContent

    // Metadata
    if (metadata.intent || metadata.context || metadata.error) {
      const metaDiv = document.createElement("div")
      metaDiv.className = "message-meta"

      if (metadata.intent) {
        const intentBadge = document.createElement("span")
        intentBadge.className = "intent-badge"
        intentBadge.textContent = metadata.intent
        metaDiv.appendChild(intentBadge)
      }

      const timestamp = document.createElement("span")
      timestamp.textContent = window.Utils.formatDate(new Date())
      metaDiv.appendChild(timestamp)

      contentDiv.appendChild(metaDiv)
    }

    messageDiv.appendChild(avatar)
    messageDiv.appendChild(contentDiv)

    return messageDiv
  }

  // Procesar contenido del mensaje
  processMessageContent(content) {
    // Escapar HTML
    let processed = window.Utils.sanitizeHTML(content)

    // Convertir saltos de línea a <br>
    processed = processed.replace(/\n/g, "<br>")

    // Convertir listas simples
    processed = processed.replace(/^- (.+)$/gm, "<li>$1</li>")
    if (processed.includes("<li>")) {
      processed = processed.replace(/(<li>.*<\/li>)/s, "<ul>$1</ul>")
    }

    return processed
  }

  // Mostrar indicador de escritura
  showTypingIndicator() {
    this.isTyping = true
    this.updateSendButton()

    const typingDiv = document.createElement("div")
    typingDiv.className = "message assistant typing-indicator"
    typingDiv.id = "typingIndicator"

    typingDiv.innerHTML = `
            <div class="message-avatar">
                <i class="fas fa-robot"></i>
            </div>
            <div class="message-content">
                <div class="typing-dots">
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                </div>
                <span>ROBOTECH está escribiendo...</span>
            </div>
        `

    this.messageContainer.appendChild(typingDiv)
    this.scrollToBottom()
  }

  // Ocultar indicador de escritura
  hideTypingIndicator() {
    this.isTyping = false
    this.updateSendButton()

    const typingIndicator = document.getElementById("typingIndicator")
    if (typingIndicator) {
      typingIndicator.remove()
    }
  }

  // Cargar mensajes del historial
  loadMessages(history) {
    // Limpiar mensajes actuales (excepto bienvenida)
    const messages = this.messageContainer.querySelectorAll(".message:not(.welcome-message)")
    messages.forEach((msg) => msg.remove())

    // Cargar mensajes del historial
    history.forEach((msg) => {
      this.addMessage(msg.content, msg.type, msg.metadata || {})
    })
  }

  // Scroll al final
  scrollToBottom() {
    setTimeout(() => {
      this.messageContainer.scrollTop = this.messageContainer.scrollHeight
    }, window.CONFIG.AUTO_SCROLL_DELAY)
  }

  // Limpiar chat
  clearChat() {
    const messages = this.messageContainer.querySelectorAll(".message:not(.welcome-message)")
    messages.forEach((msg) => msg.remove())
    window.AppState.messages = []
    window.UI.showToast("Chat limpiado", "success")
  }

  // Exportar chat
  exportChat() {
    if (window.AppState.messages.length === 0) {
      window.UI.showToast("No hay mensajes para exportar", "warning")
      return
    }

    const chatData = {
      session_id: window.AppState.currentSession,
      exported_at: new Date().toISOString(),
      messages: window.AppState.messages,
    }

    const blob = new Blob([JSON.stringify(chatData, null, 2)], {
      type: "application/json",
    })

    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `robotech_chat_${window.AppState.currentSession}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    window.UI.showToast("Chat exportado exitosamente", "success")
  }

  // Actualizar estadísticas
  updateStats() {
    const messageCount = document.getElementById("messageCount")
    const documentCount = document.getElementById("documentCount")

    if (messageCount) {
      messageCount.textContent = window.AppState.stats.totalMessages
    }

    if (documentCount) {
      documentCount.textContent = window.AppState.stats.totalDocuments
    }
  }

  // Manejar creación de sesión
  onSessionCreated(sessionId) {
    const sessionIdElement = document.getElementById("currentSessionId")
    if (sessionIdElement) {
      sessionIdElement.textContent = sessionId.substring(0, 8) + "..."
    }

    this.updateSendButton()
    window.UI.showToast("Nueva sesión creada", "success")
  }
}

// Instancia global del chat manager
const chatManager = new ChatManager()

console.log("[v0] Chat manager inicializado")
