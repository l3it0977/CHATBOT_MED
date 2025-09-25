import json
import numpy as np
from datetime import datetime
import uuid
from neural_network import RobotechNeuralNetwork
from pdf_processor import PDFProcessor

class ChatEngine:
    def __init__(self):
        self.neural_network = RobotechNeuralNetwork()
        self.pdf_processor = PDFProcessor()
        self.conversation_history = []
        self.document_database = {}
        self.user_sessions = {}
        
        # Cargar modelo pre-entrenado si existe
        self.neural_network.load_model("models/robotech")
        
        # Respuestas predefinidas para casos comunes
        self.predefined_responses = {
            'greeting': [
                "¡Hola! Soy ROBOTECH, tu asistente para neuroanatomía y anatomía humana. ¿En qué puedo ayudarte?",
                "¡Bienvenido! Estoy aquí para ayudarte con consultas sobre anatomía y neuroanatomía. ¿Qué te gustaría saber?",
                "¡Hola! Sube un PDF o hazme una pregunta sobre anatomía humana."
            ],
            'pdf_upload': [
                "Perfecto, he procesado tu documento. Ahora puedes hacerme preguntas específicas sobre su contenido.",
                "Documento cargado exitosamente. ¿Qué te gustaría saber sobre este material?",
                "¡Excelente! Tu PDF ha sido analizado. Estoy listo para responder preguntas sobre él."
            ],
            'unknown': [
                "No estoy seguro de cómo responder a eso. ¿Podrías reformular tu pregunta sobre anatomía o neuroanatomía?",
                "Esa pregunta está fuera de mi área de especialización. Pregúntame sobre anatomía humana o neuroanatomía.",
                "Lo siento, no puedo ayudarte con eso. Mi especialidad es anatomía y neuroanatomía."
            ]
        }
    
    def create_session(self, user_id=None):
        """Crea una nueva sesión de chat"""
        session_id = str(uuid.uuid4())
        self.user_sessions[session_id] = {
            'user_id': user_id,
            'created_at': datetime.now(),
            'messages': [],
            'uploaded_documents': [],
            'context': {}
        }
        return session_id
    
    def classify_intent(self, message):
        """Clasifica la intención del mensaje del usuario"""
        message_lower = message.lower()
        
        # Saludos
        if any(word in message_lower for word in ['hola', 'buenos', 'buenas', 'saludos', 'hey']):
            return 'greeting'
        
        # Preguntas sobre anatomía
        if any(word in message_lower for word in ['qué es', 'cómo funciona', 'explica', 'describe']):
            return 'question'
        
        # Solicitud de información específica
        if any(word in message_lower for word in ['neurona', 'cerebro', 'músculo', 'hueso', 'sistema']):
            return 'medical_query'
        
        # Carga de documentos
        if any(word in message_lower for word in ['subir', 'cargar', 'documento', 'pdf']):
            return 'document_upload'
        
        return 'unknown'
    
    def extract_medical_context(self, message):
        """Extrae contexto médico del mensaje"""
        medical_keywords = {
            'neuroanatomy': ['neurona', 'sinapsis', 'axón', 'dendrita', 'cerebro', 'corteza', 'hipocampo'],
            'anatomy': ['músculo', 'hueso', 'articulación', 'órgano', 'sistema', 'tejido'],
            'physiology': ['función', 'funcionamiento', 'proceso', 'mecanismo']
        }
        
        context = {'categories': [], 'keywords': []}
        message_lower = message.lower()
        
        for category, keywords in medical_keywords.items():
            found_keywords = [kw for kw in keywords if kw in message_lower]
            if found_keywords:
                context['categories'].append(category)
                context['keywords'].extend(found_keywords)
        
        return context
    
    def generate_response(self, message, session_id, document_context=None):
        """Genera una respuesta basada en el mensaje y contexto"""
        session = self.user_sessions.get(session_id, {})
        intent = self.classify_intent(message)
        medical_context = self.extract_medical_context(message)
        
        # Registrar mensaje en la sesión
        session.setdefault('messages', []).append({
            'type': 'user',
            'content': message,
            'timestamp': datetime.now(),
            'intent': intent,
            'context': medical_context
        })
        
        # Generar respuesta según la intención
        if intent == 'greeting':
            response = np.random.choice(self.predefined_responses['greeting'])
        
        elif intent == 'medical_query' or intent == 'question':
            response = self._generate_medical_response(message, medical_context, document_context)
        
        elif intent == 'document_upload':
            response = np.random.choice(self.predefined_responses['pdf_upload'])
        
        else:
            response = np.random.choice(self.predefined_responses['unknown'])
        
        # Registrar respuesta
        session['messages'].append({
            'type': 'assistant',
            'content': response,
            'timestamp': datetime.now(),
            'confidence': 0.85  # Placeholder para confianza del modelo
        })
        
        return {
            'response': response,
            'intent': intent,
            'context': medical_context,
            'session_id': session_id
        }
    
    def _generate_medical_response(self, message, context, document_context=None):
        """Genera respuesta específica para consultas médicas"""
        # Si hay contexto de documento, buscar información relevante
        if document_context and 'chunks' in document_context:
            relevant_chunks = self.pdf_processor.find_relevant_chunks(
                message, 
                document_context['chunks'], 
                document_context['embeddings']
            )
            
            if relevant_chunks:
                # Construir respuesta basada en el documento
                response = "Basándome en el documento que subiste:\n\n"
                for chunk in relevant_chunks[:2]:  # Top 2 chunks más relevantes
                    response += f"• {chunk['text'][:200]}...\n\n"
                response += "¿Te gustaría que profundice en algún aspecto específico?"
                return response
        
        # Respuestas basadas en conocimiento general
        knowledge_base = {
            'neurona': "Las neuronas son las células fundamentales del sistema nervioso. Están compuestas por el cuerpo celular (soma), dendritas que reciben señales, y un axón que transmite impulsos eléctricos.",
            'cerebro': "El cerebro humano es el órgano más complejo del cuerpo, dividido en cerebro, cerebelo y tronco encefálico. Controla todas las funciones corporales y procesos cognitivos.",
            'sinapsis': "La sinapsis es la conexión entre neuronas donde se transmiten señales químicas o eléctricas. Los neurotransmisores cruzan el espacio sináptico para comunicar información.",
            'sistema nervioso': "El sistema nervioso se divide en central (cerebro y médula espinal) y periférico (nervios que conectan con el resto del cuerpo)."
        }
        
        # Buscar respuesta en la base de conocimiento
        for keyword in context.get('keywords', []):
            if keyword in knowledge_base:
                return knowledge_base[keyword]
        
        # Respuesta genérica si no se encuentra información específica
        return "Esa es una excelente pregunta sobre anatomía. Para darte una respuesta más precisa, ¿podrías ser más específico o subir un documento relacionado?"
    
    def process_document(self, pdf_path, session_id):
        """Procesa un documento PDF y lo asocia a la sesión"""
        try:
            processed_doc = self.pdf_processor.process_pdf_for_qa(pdf_path)
            
            if processed_doc:
                doc_id = str(uuid.uuid4())
                self.document_database[doc_id] = processed_doc
                
                # Asociar documento a la sesión
                session = self.user_sessions.get(session_id, {})
                session.setdefault('uploaded_documents', []).append(doc_id)
                
                return {
                    'success': True,
                    'document_id': doc_id,
                    'chunks': len(processed_doc['chunks']),
                    'entities': len(processed_doc['entities'])
                }
            else:
                return {'success': False, 'error': 'No se pudo procesar el documento'}
        
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def get_conversation_history(self, session_id):
        """Obtiene el historial de conversación de una sesión"""
        session = self.user_sessions.get(session_id, {})
        return session.get('messages', [])
    
    def get_session_stats(self, session_id):
        """Obtiene estadísticas de la sesión"""
        session = self.user_sessions.get(session_id, {})
        messages = session.get('messages', [])
        
        return {
            'total_messages': len(messages),
            'user_messages': len([m for m in messages if m['type'] == 'user']),
            'assistant_messages': len([m for m in messages if m['type'] == 'assistant']),
            'uploaded_documents': len(session.get('uploaded_documents', [])),
            'session_duration': (datetime.now() - session.get('created_at', datetime.now())).seconds
        }

# Ejemplo de uso
if __name__ == "__main__":
    chat_engine = ChatEngine()
    
    # Crear sesión de prueba
    session_id = chat_engine.create_session()
    
    # Simular conversación
    test_messages = [
        "Hola, ¿cómo estás?",
        "¿Qué es una neurona?",
        "Explícame cómo funciona el cerebro",
        "¿Cuáles son las partes del sistema nervioso?"
    ]
    
    print("=== ROBOTECH Chat Engine Test ===")
    for message in test_messages:
        print(f"\nUsuario: {message}")
        response = chat_engine.generate_response(message, session_id)
        print(f"ROBOTECH: {response['response']}")
    
    # Mostrar estadísticas
    stats = chat_engine.get_session_stats(session_id)
    print(f"\n=== Estadísticas de la sesión ===")
    print(f"Mensajes totales: {stats['total_messages']}")
    print(f"Mensajes del usuario: {stats['user_messages']}")
    print(f"Respuestas del asistente: {stats['assistant_messages']}")
