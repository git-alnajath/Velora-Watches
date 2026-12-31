import React, { useState } from "react";
import { Link } from "react-router-dom";
import "./Auth.css";
import veloraLogo from "../../assets/images/brand/velora-logo.svg";

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleRegister = (e) => {
    e.preventDefault();
    if (!username || !password) {
      window.alert("Please fill all fields");
      return;
    }
    if (localStorage.getItem(`velora-user:${username}`)) {
      window.alert("User already exists!");
      return;
    }
    localStorage.setItem(
      `velora-user:${username}`,
      JSON.stringify({ password })
    );
    window.alert("Registration successful! Please login.");
    setIsLogin(true);
    setUsername("");
    setPassword("");
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const user = localStorage.getItem(`velora-user:${username}`);
    if (!user) {
      window.alert("User not found! Please register.");
      return;
    }
    const userData = JSON.parse(user);
    if (userData.password === password) {
      window.alert("Login Successful!");
      localStorage.setItem("loggedInUser", username);
    } else {
      window.alert("Incorrect password!");
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-wrapper">
        <Link to="/" className="auth-brand" aria-label="Velora home">
          <img src={veloraLogo} alt="Velora Logo" />
          <span>VELORA</span>
        </Link>

        {isLogin ? (
          <form onSubmit={handleLogin} className="auth-card">
            <h2>Welcome back</h2>
            <p className="auth-subtitle">Login to your Velora account</p>
            <input
              type="text"
              placeholder="Username"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <input
              type="password"
              placeholder="Password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button type="submit">Login</button>
            <p className="auth-switch">
              Don&apos;t have an account?{" "}
              <button type="button" onClick={() => setIsLogin(false)}>
                Register
              </button>
            </p>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="auth-card">
            <h2>Create account</h2>
            <p className="auth-subtitle">Join Velora in a few seconds</p>
            <input
              type="text"
              placeholder="Username"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <input
              type="password"
              placeholder="Password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button type="submit">Register</button>
            <p className="auth-switch">
              Already have an account?{" "}
              <button type="button" onClick={() => setIsLogin(true)}>
                Login
              </button>
            </p>
          </form>
        )}

        <Link to="/" className="auth-back">
          ← Back to store
        </Link>
      </div>
    </div>
  );
};

export default Auth;
