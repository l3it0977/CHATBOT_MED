from flask import Flask, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        "status": "ok",
        "message": "El servidor está funcionando correctamente"
    })

@app.route('/api/chat', methods=['POST'])
def chat():
    return jsonify({
        "response": "¡Hola! Soy ROBOTECH. El sistema está en mantenimiento temporal mientras actualizamos TensorFlow."
    })

if __name__ == '__main__':
    app.run(debug=True)