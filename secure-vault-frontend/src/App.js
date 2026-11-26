import React, { useState } from "react";
import { setAuthToken } from "./api/axiosClient";
import AuthForm from "./components/AuthForm";
import PasswordVault from "./components/PasswordVault";
import DocumentVault from "./components/DocumentVault";

function App() {
  // Stored in RAM (State) instead of localStorage to prevent XSS token theft
  const [token, setToken] = useState(null);

  const handleLoginSuccess = (jwtToken) => {
    setAuthToken(jwtToken);
    setToken(jwtToken);
  };

  const handleLogout = () => {
    setAuthToken(null);
    setToken(null);
  };

  if (!token) {
    return <AuthForm onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div
      style={{
        maxWidth: "800px",
        margin: "30px auto",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <h1>🛡️ DevSecOps Secure Vault</h1>
        <button
          onClick={handleLogout}
          style={{
            padding: "8px 15px",
            background: "crimson",
            color: "#fff",
            border: "none",
          }}
        >
          Lock Vault (Logout)
        </button>
      </div>
      <hr />
      <PasswordVault />
      <DocumentVault />
    </div>
  );
}

export default App;
