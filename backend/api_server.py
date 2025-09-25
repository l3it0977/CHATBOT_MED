from flask import Flask, request, jsonify, session
from flask_cors import CORS
import os
import tempfile
from werkzeug.utils import secure_filename
from chat_engine import ChatEngine
import json
from datetime import datetime

app = Flask(__name__)
app.secret_key = 'robotech_secret_key_2024'  # Cambiar en producción
CORS(app)

# Configuración
UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'pdf'}
MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16MB max file size

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = MAX_CONTENT_LENGTH

# Crear directorio de uploads si no existe
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Inicializar motor de chat
chat_engine = ChatEngine()

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/api/health', methods=['GET'])
def health_check():
    """Endpoint de salud del API"""
    return jsonify({
        'status': 'healthy',
        'service': 'ROBOTECH Backend',
        'version': '1.0.0',
        'timestamp': datetime.now().isoformat()
    })

@app.route('/api/session/create', methods=['POST'])
def create_session():
    """Crea una nueva sesión de chat"""
    try:
        data = request.get_json() or {}
        user_id = data.get('user_id')
        
        session_id = chat_engine.create_session(user_id)
        
        return jsonify({
            'success': True,
            'session_id': session_id,
            'message': 'Sesión creada exitosamente'
        })
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/chat/message', methods=['POST'])
def send_message():
    """Envía un mensaje al chatbot"""
    try:
        data = request.get_json()
        
        if not data or 'message' not in data:
            return jsonify({
                'success': False,
                'error': 'Mensaje requerido'
            }), 400
        
        message = data['message']
        session_id = data.get('session_id')
        
        if not session_id:
            return jsonify({
                'success': False,
                'error': 'session_id requerido'
            }), 400
        
        # Obtener contexto de documentos si existe
        document_context = None
        if session_id in chat_engine.user_sessions:
            uploaded_docs = chat_engine.user_sessions[session_id].get('uploaded_documents', [])
            if uploaded_docs:
                # Usar el último documento subido
                doc_id = uploaded_docs[-1]
                document_context = chat_engine.document_database.get(doc_id)
        
        # Generar respuesta
        response = chat_engine.generate_response(message, session_id, document_context)
        
        return jsonify({
            'success': True,
            'response': response['response'],
            'intent': response['intent'],
            'context': response['context'],
            'session_id': response['session_id']
        })
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/document/upload', methods=['POST'])
def upload_document():
    """Sube y procesa un documento PDF"""
    try:
        if 'file' not in request.files:
            return jsonify({
                'success': False,
                'error': 'No se encontró archivo'
            }), 400
        
        file = request.files['file']
        session_id = request.form.get('session_id')
        
        if not session_id:
            return jsonify({
                'success': False,
                'error': 'session_id requerido'
            }), 400
        
        if file.filename == '':
            return jsonify({
                'success': False,
                'error': 'No se seleccionó archivo'
            }), 400
        
        if file and allowed_file(file.filename):
            if file.filename:
                filename = secure_filename(file.filename)
                timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                filename = f"{timestamp}_{filename}"
            else:
                return jsonify({
                    'success': False,
                    'error': 'Nombre de archivo no válido'
                }), 400
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            
            file.save(filepath)
            
            # Procesar documento
            result = chat_engine.process_document(filepath, session_id)
            
            if result['success']:
                return jsonify({
                    'success': True,
                    'message': 'Documento procesado exitosamente',
                    'document_id': result['document_id'],
                    'chunks': result['chunks'],
                    'entities': result['entities'],
                    'filename': filename
                })
            else:
                return jsonify({
                    'success': False,
                    'error': result['error']
                }), 500
        
        else:
            return jsonify({
                'success': False,
                'error': 'Tipo de archivo no permitido. Solo PDF.'
            }), 400
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/session/history/<session_id>', methods=['GET'])
def get_conversation_history(session_id):
    """Obtiene el historial de conversación"""
    try:
        history = chat_engine.get_conversation_history(session_id)
        
        # Convertir datetime a string para JSON
        for message in history:
            if 'timestamp' in message:
                message['timestamp'] = message['timestamp'].isoformat()
        
        return jsonify({
            'success': True,
            'history': history,
            'count': len(history)
        })
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/session/stats/<session_id>', methods=['GET'])
def get_session_stats(session_id):
    """Obtiene estadísticas de la sesión"""
    try:
        stats = chat_engine.get_session_stats(session_id)
        
        return jsonify({
            'success': True,
            'stats': stats
        })
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/documents/list/<session_id>', methods=['GET'])
def list_documents(session_id):
    """Lista documentos subidos en una sesión"""
    try:
        session = chat_engine.user_sessions.get(session_id, {})
        uploaded_docs = session.get('uploaded_documents', [])
        
        documents = []
        for doc_id in uploaded_docs:
            if doc_id in chat_engine.document_database:
                doc_data = chat_engine.document_database[doc_id]
                documents.append({
                    'document_id': doc_id,
                    'chunks': doc_data['chunk_count'],
                    'entities': doc_data['entity_count']
                })
        
        return jsonify({
            'success': True,
            'documents': documents,
            'count': len(documents)
        })
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.errorhandler(413)
def too_large(e):
    return jsonify({
        'success': False,
        'error': 'Archivo demasiado grande. Máximo 16MB.'
    }), 413

@app.errorhandler(404)
def not_found(e):
    return jsonify({
        'success': False,
        'error': 'Endpoint no encontrado'
    }), 404

@app.errorhandler(500)
def internal_error(e):
    return jsonify({
        'success': False,
        'error': 'Error interno del servidor'
    }), 500

if __name__ == '__main__':
    print("🤖 Iniciando ROBOTECH Backend Server...")
    print("📚 Especializado en neuroanatomía y anatomía humana")
    print("🔗 API disponible en: http://localhost:5000")
    print("\n📋 Endpoints disponibles:")
    print("  GET  /api/health - Estado del servidor")
    print("  POST /api/session/create - Crear sesión")
    print("  POST /api/chat/message - Enviar mensaje")
    print("  POST /api/document/upload - Subir PDF")
    print("  GET  /api/session/history/<id> - Historial")
    print("  GET  /api/session/stats/<id> - Estadísticas")
    print("  GET  /api/documents/list/<id> - Documentos")
    
    app.run(debug=True, host='0.0.0.0', port=5000)
