from flask import Blueprint, jsonify, request, current_app
import requests
import json
import base64
from auth import token_required
from models import LinkedInData, User

linkedin_bp = Blueprint("linkedin", __name__)


def _extract_text_from_api(response_json):
    # Try common keys from third-party LinkedIn proxy APIs
    for key in ("text", "profile_text", "raw_text", "content"):
        if key in response_json and response_json[key]:
            return response_json[key]
    return None


def _fetch_with_pdl(linkedin_url):
    api_key = current_app.config.get("PDL_API_KEY")
    api_url = current_app.config.get("PDL_PERSON_ENRICH_URL")
    if not api_key or not api_url:
        return None, "PDL is not configured. Set PDL_API_KEY."

    try:
        res = requests.get(
            api_url,
            params={"profile": linkedin_url, "api_key": api_key},
            timeout=60,
        )
        if not res.ok:
            return None, f"PDL request failed ({res.status_code})"
        data = res.json()
        if not isinstance(data, dict) or "data" not in data:
            return None, "PDL returned unexpected response"
        return data["data"], None
    except requests.RequestException as e:
        return None, f"PDL request error: {e}"


def _analyze_with_ollama(profile_text):
    prompt = f"""
You are given LinkedIn profile text. Extract and return STRICT JSON:
{{
  "headline": "<string or empty>",
  "summary": "<string or empty>",
  "achievements": ["<item>", "..."],
  "posts": ["<post title or snippet>", "..."]
}}

Only return valid JSON. No markdown, no commentary.

Profile text:
{profile_text}
"""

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
        raise RuntimeError("Ollama did not return a response.")

    try:
        parsed = json.loads(result)
    except Exception as e:
        raise RuntimeError(f"Ollama returned invalid JSON: {e}")

    return parsed


def _analyze_image_with_ollama(image_bytes):
    prompt = """
You are given an image of a LinkedIn profile or document.
Extract and return STRICT JSON:
{
  "headline": "<string or empty>",
  "summary": "<string or empty>",
  "achievements": ["<item>", "..."],
  "posts": ["<post title or snippet>", "..."]
}

Only return valid JSON. No markdown, no commentary.
"""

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
        raise RuntimeError("Ollama did not return a response.")

    try:
        parsed = json.loads(result)
    except Exception as e:
        raise RuntimeError(f"Ollama returned invalid JSON: {e}")

    return parsed


def _infer_role(text_blob):
    text = (text_blob or "").lower()
    if not text:
        return None

    def has_any(words):
        return any(w in text for w in words)

    # Priority-based classification
    if has_any(["admin", "administrator", "director", "head of"]):
        return "admin"
    if has_any(["mentor", "advisor", "coach", "mentoring"]):
        return "mentor"
    if has_any(["alumni", "alumnus", "alumna"]):
        return "alumni"
    if has_any([
        "student",
        "undergraduate",
        "postgraduate",
        "graduate student",
        "btech",
        "mtech",
        "b.e",
        "b.e.",
        "bsc",
        "msc",
        "phd",
        "intern",
        "campus",
        "university",
        "college",
    ]):
        return "student"

    return None


def _read_text_file(file_storage):
    content = file_storage.read()
    try:
        return content.decode("utf-8")
    except Exception:
        return content.decode("latin-1", errors="ignore")


def _read_pdf(file_storage):
    try:
        from pypdf import PdfReader
    except Exception:
        raise RuntimeError("PDF support requires pypdf. Install it first.")

    reader = PdfReader(file_storage)
    text_parts = []
    for page in reader.pages:
        try:
            text_parts.append(page.extract_text() or "")
        except Exception:
            continue
    return "\n".join(text_parts)


def _read_docx(file_storage):
    try:
        from docx import Document
    except Exception:
        raise RuntimeError("DOCX support requires python-docx. Install it first.")

    doc = Document(file_storage)
    return "\n".join([p.text for p in doc.paragraphs])


@linkedin_bp.route("/sync", methods=["POST"])
@token_required
def sync_linkedin(current_user):
    """
    Sync LinkedIn data for the current user.
    Requires either:
      - configured LINKEDIN_API_URL + LINKEDIN_API_KEY (recommended), or
      - profile_text in request body for manual ingestion.
    """
    data = request.get_json(silent=True) or {}
    linkedin_url = data.get("linkedin_url") or current_user.get("linkedin_url")
    profile_text = data.get("profile_text")
    provider = (data.get("provider") or "ollama").lower().strip()

    if not linkedin_url and not profile_text:
        return jsonify({"error": "linkedin_url or profile_text required"}), 400

    if provider != "ollama":
        return jsonify({"error": "Only Ollama is supported for LinkedIn analysis right now."}), 400

    if not profile_text:
        provider = (current_app.config.get("LINKEDIN_PROVIDER") or "").lower()

        if provider == "pdl":
            data, err = _fetch_with_pdl(linkedin_url)
            if err:
                return jsonify({"error": err}), 502
            # Use the raw JSON as input to the model
            profile_text = json.dumps(data)
        else:
            api_url = current_app.config.get("LINKEDIN_API_URL")
            api_key = current_app.config.get("LINKEDIN_API_KEY")

            if not api_url or not api_key:
                return jsonify({
                    "error": "LinkedIn fetcher not configured. Provide profile_text or set LINKEDIN_API_URL and LINKEDIN_API_KEY."
                }), 501

            try:
                res = requests.get(
                    api_url,
                    params={"url": linkedin_url},
                    headers={"Authorization": f"Bearer {api_key}"},
                    timeout=60,
                )
                if not res.ok:
                    return jsonify({"error": "Failed to fetch LinkedIn profile"}), 502

                fetched = res.json() if res.content else {}
                profile_text = _extract_text_from_api(fetched)
                if not profile_text:
                    # Fallback to raw JSON if text not provided
                    profile_text = json.dumps(fetched)
            except requests.RequestException as e:
                return jsonify({"error": f"LinkedIn fetch failed: {e}"}), 502

    try:
        extracted = _analyze_with_ollama(profile_text)
    except Exception as e:
        return jsonify({"error": str(e)}), 502

    ok = LinkedInData.upsert(
        user_id=current_user["id"],
        headline=extracted.get("headline"),
        summary=extracted.get("summary"),
        achievements=extracted.get("achievements"),
        posts=extracted.get("posts"),
        raw_json=extracted,
    )

    if not ok:
        return jsonify({"error": "Failed to save LinkedIn analysis"}), 500

    inferred_role = _infer_role(
        " ".join(
            [
                extracted.get("headline") or "",
                extracted.get("summary") or "",
            ]
        )
    )
    updated_role = None
    if inferred_role and inferred_role != current_user.get("role"):
        if User.update_role(current_user["id"], inferred_role):
            updated_role = inferred_role

    return jsonify(
        {
            "status": "synced",
            "linkedin_data": extracted,
            "inferred_role": inferred_role,
            "updated_role": updated_role,
        }
    ), 200


@linkedin_bp.route("/sync-file", methods=["POST"])
@token_required
def sync_linkedin_file(current_user):
    """
    Sync LinkedIn data using an uploaded file (image or document).
    """
    if "file" not in request.files:
        return jsonify({"error": "file is required"}), 400

    file = request.files["file"]
    provider = (request.form.get("provider") or "ollama").lower().strip()
    if provider != "ollama":
        return jsonify({"error": "Only Ollama is supported for LinkedIn analysis right now."}), 400
    if not file or file.filename == "":
        return jsonify({"error": "file is required"}), 400

    filename = file.filename.lower()
    try:
        if filename.endswith((".png", ".jpg", ".jpeg", ".webp")):
            extracted = _analyze_image_with_ollama(file.read())
        elif filename.endswith((".txt", ".md")):
            text = _read_text_file(file)
            extracted = _analyze_with_ollama(text)
        elif filename.endswith(".pdf"):
            text = _read_pdf(file)
            extracted = _analyze_with_ollama(text)
        elif filename.endswith(".docx"):
            text = _read_docx(file)
            extracted = _analyze_with_ollama(text)
        else:
            return jsonify({"error": "Unsupported file type."}), 415
    except Exception as e:
        return jsonify({"error": str(e)}), 422

    ok = LinkedInData.upsert(
        user_id=current_user["id"],
        headline=extracted.get("headline"),
        summary=extracted.get("summary"),
        achievements=extracted.get("achievements"),
        posts=extracted.get("posts"),
        raw_json=extracted,
    )

    if not ok:
        return jsonify({"error": "Failed to save LinkedIn analysis"}), 500

    inferred_role = _infer_role(
        " ".join(
            [
                extracted.get("headline") or "",
                extracted.get("summary") or "",
            ]
        )
    )
    updated_role = None
    if inferred_role and inferred_role != current_user.get("role"):
        if User.update_role(current_user["id"], inferred_role):
            updated_role = inferred_role

    return jsonify(
        {
            "status": "synced",
            "linkedin_data": extracted,
            "inferred_role": inferred_role,
            "updated_role": updated_role,
        }
    ), 200
