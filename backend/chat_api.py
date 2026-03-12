from flask import Blueprint, request, jsonify
from db import get_db, get_db_cursor

chat_bp = Blueprint("chat", __name__)


@chat_bp.route("/messages", methods=["GET"])
def get_messages():
  """
  Return the most recent mentor-student chat messages.
  This keeps things simple and does not require auth yet.
  """
  limit = int(request.args.get("limit", 50))
  # Use a DictCursor so the frontend gets objects with keys
  cursor = get_db_cursor(dictionary=True)

  cursor.execute(
      """
      SELECT id, sender_role, sender_name, message, created_at
      FROM chat_messages
      ORDER BY created_at DESC
      LIMIT %s
      """,
      (limit,),
  )
  # fetchall() returns a tuple; convert to list so we can reverse
  rows = list(cursor.fetchall())
  cursor.close()

  # Reverse so newest is at the bottom in the UI
  rows.reverse()
  return jsonify(rows), 200


@chat_bp.route("/messages", methods=["POST"])
def post_message():
  """
  Store a new chat message.
  Expects JSON: { senderRole, senderName, message }
  """
  data = request.json or {}
  sender_role = data.get("senderRole")
  sender_name = data.get("senderName") or "Anonymous"
  message = (data.get("message") or "").strip()

  if not sender_role or not message:
    return jsonify({"error": "senderRole and message are required"}), 400

  db = get_db()
  cursor = db.cursor()
  cursor.execute(
      """
      INSERT INTO chat_messages (sender_role, sender_name, message)
      VALUES (%s, %s, %s)
      """,
      (sender_role, sender_name, message),
  )
  db.commit()
  new_id = cursor.lastrowid
  cursor.close()

  return jsonify(
      {
          "id": new_id,
          "sender_role": sender_role,
          "sender_name": sender_name,
          "message": message,
      }
  ), 201

