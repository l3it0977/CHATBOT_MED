import PyPDF2
import fitz  # PyMuPDF
import nltk
from nltk.tokenize import sent_tokenize, word_tokenize
from nltk.corpus import stopwords
import re
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import spacy

class PDFProcessor:
    def __init__(self):
        # Descargar recursos de NLTK si no están disponibles
        try:
            nltk.data.find('tokenizers/punkt')
        except LookupError:
            nltk.download('punkt')
        
        try:
            nltk.data.find('corpora/stopwords')
        except LookupError:
            nltk.download('stopwords')
        
        self.stop_words = set(stopwords.words('spanish'))
        self.vectorizer = TfidfVectorizer(max_features=1000, stop_words='spanish')
        
        # Intentar cargar spaCy para español
        try:
            self.nlp = spacy.load("es_core_news_sm")
        except OSError:
            print("Modelo de spaCy no encontrado. Instalando...")
            self.nlp = None
    
    def extract_text_from_pdf(self, pdf_path):
        """Extrae texto de un archivo PDF usando PyPDF2 como método principal"""
        try:
            with open(pdf_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                text = []
                
                for page in pdf_reader.pages:
                    text.append(page.extract_text())
                
                return "\n".join(text)
        except Exception as e:
            print(f"Error extrayendo texto del PDF: {e}")
            return ""
    
    def _extract_with_pypdf2(self, pdf_path):
        """Método alternativo usando PyPDF2"""
        try:
            with open(pdf_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                text = ""
                
                for page in pdf_reader.pages:
                    text += page.extract_text()
                
                return text
        except Exception as e:
            print(f"Error extrayendo texto con PyPDF2: {e}")
            return ""
    
    def clean_text(self, text):
        """Limpia y preprocesa el texto extraído"""
        # Remover caracteres especiales y normalizar espacios
        text = re.sub(r'\s+', ' ', text)
        text = re.sub(r'[^\w\s\.\,\;\:\!\?\-]', '', text)
        
        # Remover líneas muy cortas (probablemente headers/footers)
        lines = text.split('\n')
        cleaned_lines = [line.strip() for line in lines if len(line.strip()) > 10]
        
        return ' '.join(cleaned_lines)
    
    def extract_medical_entities(self, text):
        """Extrae entidades médicas del texto"""
        if self.nlp is None:
            return self._extract_entities_regex(text)
        
        doc = self.nlp(text)
        entities = []
        
        for ent in doc.ents:
            if ent.label_ in ['PERSON', 'ORG', 'MISC']:  # Adaptar según necesidades
                entities.append({
                    'text': ent.text,
                    'label': ent.label_,
                    'start': ent.start_char,
                    'end': ent.end_char
                })
        
        return entities
    
    def _extract_entities_regex(self, text):
        """Extrae entidades usando expresiones regulares"""
        medical_patterns = {
            'anatomical_terms': r'\b(cerebro|corazón|pulmón|hígado|riñón|músculo|hueso|nervio|arteria|vena)\b',
            'medical_conditions': r'\b(diabetes|hipertensión|cáncer|infección|inflamación|lesión)\b',
            'body_systems': r'\b(sistema nervioso|sistema cardiovascular|sistema respiratorio|sistema digestivo)\b'
        }
        
        entities = []
        for category, pattern in medical_patterns.items():
            matches = re.finditer(pattern, text, re.IGNORECASE)
            for match in matches:
                entities.append({
                    'text': match.group(),
                    'category': category,
                    'start': match.start(),
                    'end': match.end()
                })
        
        return entities
    
    def chunk_text(self, text, chunk_size=500, overlap=50):
        """Divide el texto en chunks para procesamiento"""
        sentences = sent_tokenize(text, language='spanish')
        chunks = []
        current_chunk = ""
        
        for sentence in sentences:
            if len(current_chunk) + len(sentence) < chunk_size:
                current_chunk += " " + sentence
            else:
                if current_chunk:
                    chunks.append(current_chunk.strip())
                current_chunk = sentence
        
        if current_chunk:
            chunks.append(current_chunk.strip())
        
        return chunks
    
    def create_embeddings(self, chunks):
        """Crea embeddings TF-IDF para los chunks"""
        try:
            tfidf_matrix = self.vectorizer.fit_transform(chunks)
            return tfidf_matrix
        except Exception as e:
            print(f"Error creando embeddings: {e}")
            return None
    
    def find_relevant_chunks(self, query, chunks, embeddings, top_k=3):
        """Encuentra los chunks más relevantes para una consulta"""
        try:
            query_vector = self.vectorizer.transform([query])
            similarities = cosine_similarity(query_vector, embeddings).flatten()
            
            # Obtener índices de los top_k chunks más similares
            top_indices = np.argsort(similarities)[-top_k:][::-1]
            
            relevant_chunks = []
            for idx in top_indices:
                relevant_chunks.append({
                    'text': chunks[idx],
                    'similarity': similarities[idx],
                    'index': idx
                })
            
            return relevant_chunks
        except Exception as e:
            print(f"Error encontrando chunks relevantes: {e}")
            return []
    
    def process_pdf_for_qa(self, pdf_path):
        """Procesa un PDF completo para Q&A"""
        print(f"Procesando PDF: {pdf_path}")
        
        # Extraer texto
        raw_text = self.extract_text_from_pdf(pdf_path)
        if not raw_text:
            return None
        
        # Limpiar texto
        cleaned_text = self.clean_text(raw_text)
        
        # Extraer entidades médicas
        entities = self.extract_medical_entities(cleaned_text)
        
        # Crear chunks
        chunks = self.chunk_text(cleaned_text)
        
        # Crear embeddings
        embeddings = self.create_embeddings(chunks)
        
        return {
            'raw_text': raw_text,
            'cleaned_text': cleaned_text,
            'entities': entities,
            'chunks': chunks,
            'embeddings': embeddings,
            'chunk_count': len(chunks),
            'entity_count': len(entities)
        }

# Ejemplo de uso
if __name__ == "__main__":
    processor = PDFProcessor()
    
    # Simular procesamiento de PDF
    sample_text = """
    El sistema nervioso central está compuesto por el cerebro y la médula espinal.
    Las neuronas son las células fundamentales del sistema nervioso.
    El hipocampo juega un papel crucial en la formación de la memoria.
    La corteza cerebral se divide en diferentes áreas funcionales.
    """
    
    # Procesar texto de ejemplo
    cleaned = processor.clean_text(sample_text)
    entities = processor.extract_medical_entities(cleaned)
    chunks = processor.chunk_text(cleaned)
    
    print("Procesador de PDF ROBOTECH inicializado")
    print(f"Texto limpio: {cleaned[:100]}...")
    print(f"Entidades encontradas: {len(entities)}")
    print(f"Chunks creados: {len(chunks)}")
