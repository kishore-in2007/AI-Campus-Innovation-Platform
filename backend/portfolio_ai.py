from flask import Blueprint, request, jsonify, current_app
import requests
import logging
import base64
import os

portfolio_bp = Blueprint("portfolio", __name__)

def _get_gemini_client():
    if not current_app.config.get("USE_GEMINI", True):
        return None
    api_key = current_app.config.get("GEMINI_API_KEY") or os.getenv("GEMINI_API_KEY")
    if not api_key:
        return None
    try:
        from google import genai
        return genai.Client(api_key=api_key)
    except Exception as e:
        logging.error(f"Failed to initialize Gemini client: {e}")
        return None

def _gemini_model():
    return current_app.config.get("GEMINI_MODEL", "gemini-2.5-flash")

def _gemini_fallback_models():
    return [
        "gemini-1.5-flash-latest",
        "gemini-1.5-flash-002",
        "gemini-1.5-pro-latest",
        "gemini-2.0-flash",
    ]

def _decode_base64_image(image_base64):
    if not image_base64:
        return None, None
    if image_base64.startswith("data:"):
        header, b64 = image_base64.split(",", 1)
        mime = header.split(";")[0].replace("data:", "")
        return base64.b64decode(b64), mime
    return base64.b64decode(image_base64), None


def _ollama_generate_text(prompt):
    ollama_url = current_app.config.get("OLLAMA_URL", "http://localhost:11434/api/generate")
    ollama_model = current_app.config.get("OLLAMA_MODEL", "llama3.2:3b")

    response = requests.post(
        ollama_url,
        json={
            "model": ollama_model,
            "prompt": prompt,
            "stream": False,
        },
        timeout=600,
    )
    text = response.text
    try:
        data = response.json()
    except ValueError:
        data = {"raw": text}
    if not response.ok:
        raise RuntimeError(f"Ollama HTTP {response.status_code}: {data}")
    result = data.get("response") if isinstance(data, dict) else None
    if not result:
        raise RuntimeError("Ollama returned empty response.")
    return result


def _ollama_generate_vision(prompt, image_bytes):
    ollama_url = current_app.config.get("OLLAMA_URL", "http://localhost:11434/api/generate")
    vision_model = current_app.config.get("OLLAMA_VISION_MODEL") or current_app.config.get("OLLAMA_MODEL")
    if not vision_model:
        raise RuntimeError("No vision model configured for image analysis.")

    img_b64 = base64.b64encode(image_bytes).decode("utf-8")
    response = requests.post(
        ollama_url,
        json={
            "model": vision_model,
            "prompt": prompt,
            "images": [img_b64],
            "stream": False,
        },
        timeout=600,
    )
    text = response.text
    try:
        data = response.json()
    except ValueError:
        data = {"raw": text}
    if not response.ok:
        raise RuntimeError(f"Ollama HTTP {response.status_code}: {data}")
    result = data.get("response") if isinstance(data, dict) else None
    if not result:
        raise RuntimeError("Ollama returned empty response.")
    return result


@portfolio_bp.route("/generate-portfolio", methods=["POST"])
def generate_portfolio():

    data = request.json
    idea = data.get("idea")
    profile = data.get("profile") or {}
    achievements = data.get("achievements") or []
    projects = data.get("projects") or []
    linkedin_text = data.get("linkedin_text")
    provider = (data.get("provider") or "").lower().strip()

    prompt = f"""
Create a modern developer portfolio website in HTML.

Idea: {idea}
Profile: {profile}
Achievements: {achievements}
Projects: {projects}
LinkedIn Text: {linkedin_text}

Include:
- About Me
- Skills
- Projects
- Achievements
- Contact

Return complete HTML with applied styling.
"""

    gemini_client = _get_gemini_client() if provider != "ollama" else None
    if provider == "gemini" and not gemini_client:
        return jsonify({"error": "Gemini is not configured"}), 400

    if gemini_client:
        tried_models = []
        try_models = [_gemini_model()] + _gemini_fallback_models()
        for model_name in try_models:
            if model_name in tried_models:
                continue
            tried_models.append(model_name)
            try:
                response = gemini_client.models.generate_content(
                    model=model_name,
                    contents=[prompt],
                )
                result = response.text if hasattr(response, "text") else None
                if result:
                    return jsonify({"portfolio": result})
            except Exception as e:
                logging.error(f"Gemini portfolio error ({model_name}): {e}")
                continue
        # fall back to Ollama if Gemini fails all models

    # Read Ollama configuration from Flask config with safe defaults
    ollama_url = current_app.config.get("OLLAMA_URL", "http://localhost:11434/api/generate")
    ollama_model = current_app.config.get("OLLAMA_MODEL", "llama3")

    try:
        response = requests.post(
            ollama_url,
            json={
                "model": ollama_model,
                "prompt": prompt,
                "stream": False,
            },
            # Give Ollama plenty of time (especially first run while it downloads the model)
            timeout=600,
        )

        # Try to read JSON even on non-2xx responses so we can surface
        # detailed Ollama error messages.
        text = response.text
        try:
            data = response.json()
        except ValueError:
            data = {"raw": text}

        if not response.ok:
            logging.error(f"Ollama HTTP {response.status_code}: {data}")
            return jsonify(
                {
                    "error": f"Ollama returned HTTP {response.status_code}",
                    "details": data,
                }
            ), 502

        # If Ollama returns an explicit error field
        if isinstance(data, dict) and "error" in data:
            logging.error(f"Ollama error: {data['error']}")
            return jsonify(
                {
                    "error": "Ollama returned an error",
                    "details": data.get("error"),
                }
            ), 500

        # Try common keys for the generated text
        result = None
        if isinstance(data, dict):
            result = (
                data.get("response")
                or data.get("message")
                or data.get("output")
            )

        if not result:
            logging.error(f"Unexpected Ollama response shape: {data}")
            return jsonify(
                {
                    "error": "Unexpected response from Ollama",
                    "details": data,
                }
            ), 500

        return jsonify({"portfolio": result})

    except requests.Timeout as e:
        logging.error(f"Ollama timed out: {e}")
        return jsonify(
            {
                "error": "Ollama timed out while generating the portfolio",
                "details": "Generation took too long. If this is the first run, let Ollama finish downloading the model, then try again.",
            }
        ), 504
    except requests.RequestException as e:
        logging.error(f"Error calling Ollama: {e}")
        return jsonify(
            {
                "error": "Failed to contact Ollama service",
                "details": str(e),
            }
        ), 502


@portfolio_bp.route("/analyze-image", methods=["POST"])
def analyze_image():
    data = request.json or {}
    image_base64 = data.get("image_base64")
    prompt = data.get("prompt") or "Analyze this image and provide a concise description and insights."
    provider = (data.get("provider") or "gemini").lower().strip()

    image_bytes, mime_type = _decode_base64_image(image_base64)
    if not image_bytes:
        return jsonify({"error": "image_base64 is required"}), 400

    if provider == "ollama":
        try:
            result = _ollama_generate_vision(prompt, image_bytes)
            return jsonify({"analysis": result})
        except Exception as e:
            logging.error(f"Ollama image analysis error: {e}")
            return jsonify({"error": "Ollama image analysis failed", "details": str(e)}), 500

    if provider != "gemini":
        return jsonify({"error": "Image analysis is supported only with Gemini or Ollama"}), 400

    gemini_client = _get_gemini_client()
    if not gemini_client:
        return jsonify({"error": "Gemini API key not configured"}), 400

    try:
        from google.genai import types
        response = gemini_client.models.generate_content(
            model=_gemini_model(),
            contents=[
                types.Part.from_bytes(data=image_bytes, mime_type=mime_type or "image/jpeg"),
                prompt,
            ],
        )
        result = response.text if hasattr(response, "text") else None
        if not result:
            return jsonify({"error": "Gemini returned empty response"}), 502
        return jsonify({"analysis": result})
    except Exception as e:
        logging.error(f"Gemini image analysis error: {e}")
        return jsonify({"error": "Gemini image analysis failed", "details": str(e)}), 500


@portfolio_bp.route("/analyze-linkedin", methods=["POST"])
def analyze_linkedin():
    data = request.json or {}
    text = data.get("text")
    provider = (data.get("provider") or "gemini").lower().strip()
    if not text:
        return jsonify({"error": "text is required"}), 400

    prompt = f"""
Analyze the following LinkedIn text and return:
1) A 3-4 line summary
2) Key strengths (3 bullets)
3) Gaps/weaknesses (3 bullets)
4) Suggested headline (1 line)
5) Suggested improvements (3 bullets)

LinkedIn Text:
{text}
"""

    if provider == "ollama":
        try:
            result = _ollama_generate_text(prompt)
            return jsonify({"analysis": result})
        except Exception as e:
            logging.error(f"Ollama LinkedIn analysis error: {e}")
            return jsonify({"error": "Ollama LinkedIn analysis failed", "details": str(e)}), 500

    if provider != "gemini":
        return jsonify({"error": "LinkedIn analysis is supported only with Gemini or Ollama"}), 400

    gemini_client = _get_gemini_client()
    if not gemini_client:
        return jsonify({"error": "Gemini API key not configured"}), 400

    try:
        response = gemini_client.models.generate_content(
            model=_gemini_model(),
            contents=[prompt],
        )
        result = response.text if hasattr(response, "text") else None
        if not result:
            return jsonify({"error": "Gemini returned empty response"}), 502
        return jsonify({"analysis": result})
    except Exception as e:
        logging.error(f"Gemini LinkedIn analysis error: {e}")
        return jsonify({"error": "Gemini LinkedIn analysis failed", "details": str(e)}), 500
