import { useContext, useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import { AuthContext } from "../context/AuthContext";

function Chat() {
  const { user } = useContext(AuthContext);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const role = user?.role || "student";
  const name = user?.email || "You";

  const loadMessages = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/chat/messages?limit=50");
      if (!res.ok) throw new Error("Failed to load messages");
      const data = await res.json();
      setMessages(data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Unable to load chat messages.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMessages();
    const id = setInterval(loadMessages, 5000);
    return () => clearInterval(id);
  }, []);

  const handleSend = async () => {
    const text = input.trim();
    if (!text) return;

    try {
      const res = await fetch("http://localhost:5000/api/chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderRole: role,
          senderName: name,
          message: text,
        }),
      });

      if (!res.ok) throw new Error("Failed to send message");
      setInput("");
      await loadMessages();
    } catch (err) {
      console.error(err);
      setError("Unable to send message.");
    }
  };

  return (
    <div className="graph-page">
      <Navbar role={role} />

      <div className="dashboard">
        <div className="card-box chat-card">
          <h2 className="chat-title">Mentor–Student Chat</h2>
          {loading && <p className="text-muted">Loading conversation…</p>}
          {error && <p className="text-error">{error}</p>}

          <div className="chat-messages">
            {messages.length === 0 && !loading && (
              <p className="text-muted">No messages yet. Start the conversation.</p>
            )}
            {messages.map((m) => (
              <p className="chat-message" key={m.id}>
                <span className="chat-message-sender">
                  {m.sender_name || m.sender_role}:
                </span>{" "}
                <span className="chat-message-text">{m.message}</span>
              </p>
            ))}
          </div>

          <div className="chat-input-row">
            <input
              className="chat-input"
              placeholder="Type a message..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSend();
              }}
            />
            <button className="chat-send-btn" onClick={handleSend}>
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Chat;