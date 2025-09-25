# ROBOTECH Backend

Servidor backend con inteligencia artificial para procesamiento de documentos médicos y chat inteligente.

## 🚀 Instalación

1. **Instalar dependencias:**
\`\`\`bash
python requirements.py
\`\`\`

2. **Entrenar modelo (opcional):**
\`\`\`bash
python train_model.py
\`\`\`

3. **Ejecutar servidor:**
\`\`\`bash
python api_server.py
\`\`\`

## 🧠 Componentes

### neural_network.py
Red neuronal con arquitectura Transformer para análisis de texto médico.

### pdf_processor.py
Procesamiento avanzado de documentos PDF con extracción de entidades médicas.

### chat_engine.py
Motor de conversación con clasificación de intenciones y contexto médico.

### api_server.py
Servidor Flask con endpoints REST para integración frontend.

## 📊 Modelo de IA

- **Arquitectura**: Transformer con Multi-Head Attention
- **Especialización**: Neuroanatomía y anatomía humana
- **Capacidades**: Clasificación de intenciones, análisis de confianza
- **Procesamiento**: Documentos PDF, extracción de entidades médicas

## 🔧 Configuración

El servidor corre en `http://localhost:5000` por defecto.
Modifica `api_server.py` para cambiar puerto y configuraciones.

## 📚 Dependencias

- TensorFlow 2.13+
- Flask + Flask-CORS
- NLTK + spaCy
- scikit-learn
- PyPDF2 + PyMuPDF
