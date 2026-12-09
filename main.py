from flask import Flask, request, jsonify
import openai
import os

app = Flask(__name__)

# 从环境变量读取密钥（Render里设置）
openai.api_key = os.getenv("OPENAI_API_KEY")
# 中转地址如果需要就解开注释
# openai.api_base = "https://xxx/v1"

@app.route("/api/chat", methods=["POST"])
def chat():
    data = request.json
    messages = data.get("messages", [])
    try:
        resp = openai.ChatCompletion.create(
            model="gpt-3.5-turbo",
            messages=messages
        )
        return jsonify({"reply": resp.choices[0].message.content})
    except Exception as e:
        return jsonify({"reply": f"魔法出错了：{str(e)}"})

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
