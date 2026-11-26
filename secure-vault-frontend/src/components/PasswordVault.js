import React, { useState, useEffect, useCallback } from "react";
import axiosClient from "../api/axiosClient";

export default function PasswordVault() {
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [revealed, setRevealed] = useState({});
  const [error, setError] = useState("");

  const fetchItems = useCallback(async () => {
    try {
      const res = await axiosClient.get("/vault");
      setItems(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load vault items.");
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    axiosClient
      .get("/vault")
      .then((res) => {
        if (isMounted) {
          setItems(res.data);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(
            err.response?.data?.message || "Failed to load vault items.",
          );
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await axiosClient.post("/vault", { title, username, password });
      setTitle("");
      setUsername("");
      setPassword("");
      await fetchItems();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save password.");
    }
  };

  const handleReveal = async (id) => {
    setError("");
    if (revealed[id]) {
      setRevealed((prev) =>
        Object.fromEntries(Object.entries(prev).filter(([key]) => key !== id)),
      );
      return;
    }

    try {
      const res = await axiosClient.get(`/vault/${id}`);
      setRevealed((prev) => ({ ...prev, [id]: res.data.password }));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to decrypt password.");
    }
  };

  return (
    <div className="vault-card">
      <h3>🔐 Encrypted Password Vault (AES-256-GCM)</h3>
      {error && <p className="error-text">{error}</p>}
      <form onSubmit={handleSave} className="vault-form">
        <input
          placeholder="Website / Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <input
          placeholder="Username / Email"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit">Encrypt & Save</button>
      </form>

      <ul>
        {items.map((item) => (
          <li key={item._id} className="vault-list-item">
            <strong>{item.title}</strong> ({item.username}) —{" "}
            <code>{revealed[item._id] || "••••••••••••"}</code>{" "}
            <button type="button" onClick={() => handleReveal(item._id)}>
              {revealed[item._id] ? "Hide" : "Decrypt & View"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
