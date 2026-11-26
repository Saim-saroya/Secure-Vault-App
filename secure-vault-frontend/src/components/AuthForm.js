import React, { useState } from "react";
import axiosClient from "../api/axiosClient";

export default function AuthForm({ onLoginSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    try {
      if (isRegister) {
        await axiosClient.post("/auth/register", { email, password });
        setMessage("Account created! Please login now.");
        setIsRegister(false);
      } else {
        const res = await axiosClient.post("/auth/login", { email, password });
        onLoginSuccess(res.data.token);
      }
    } catch (err) {
      setMessage(err.response?.data?.message || "Authentication failed");
    }
  };

  return (
    <div
      style={{
        maxWidth: "400px",
        margin: "50px auto",
        padding: "20px",
        border: "1px solid #ccc",
        borderRadius: "8px",
      }}
    >
      <h2>{isRegister ? "Create Secure Account" : "Vault Login"}</h2>
      {message && <p style={{ color: "crimson" }}>{message}</p>}
      <form onSubmit={handleSubmit}>
        <input
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={{ width: "100%", padding: "8px", marginBottom: "10px" }}
        />
        <input
          type="password"
          placeholder="Master Password (Min 8 chars)"
          value={password}
          minLength={8}
          onChange={(e) => setPassword(e.target.value)}
          required
          style={{ width: "100%", padding: "8px", marginBottom: "10px" }}
        />
        <button
          type="submit"
          style={{
            width: "100%",
            padding: "10px",
            background: "#0f172a",
            color: "#fff",
            border: "none",
          }}
        >
          {isRegister ? "Register" : "Unlock Vault"}
        </button>
      </form>
      <button
        onClick={() => setIsRegister(!isRegister)}
        style={{
          marginTop: "10px",
          background: "none",
          border: "none",
          color: "#2563eb",
          cursor: "pointer",
        }}
      >
        {isRegister
          ? "Already have an account? Login"
          : "Need an account? Register"}
      </button>
    </div>
  );
}
