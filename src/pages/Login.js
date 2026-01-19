import { useState } from "react";
import axios from "axios";
import "./Login.css";

export default function Login() {
  const [university_id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      const res = await axios.post("http://localhost:5000/api/login", {
        university_id,
        password,
      });

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));

      setMessage("Login successful! Welcome " + res.data.user.full_name);

      const role = res.data.user.role;
      if (role === 1) window.location.href = "/admin";
      else if (role === 2) window.location.href = "/coordinator";
      else if (role === 3) window.location.href = "/instructor";
      else window.location.href = "/student";

    } catch (err) {
      setMessage(err.response?.data?.message || "Login failed");
    }
  };

  const handleForgotPassword = (e) => {
    e.preventDefault();
    setMessage("Forgot password feature coming soon...");
  };

  return (
    <div className="liu-login">
      <div className="login-wrapper">
        <header className="liu-header">
          <div className="university-name">
            {/* <div className="main-title">View Your Exam Schedule</div> */}
           
          </div>
        </header>
        
        <div className="login-card">
          <form onSubmit={handleLogin} className="login-form">
            <div className="form-group">
              <label>University ID:</label>
              <input
                type="text"
                value={university_id}
                onChange={(e) => setId(e.target.value)}
                required
              />
            </div>
            
            <div className="form-group">
              <label>Password:</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            
            <button type="submit" className="btn-login">
              Login
            </button>

            <button className="forgot" onClick={handleForgotPassword}>
              Forgot my password
            </button>

            {message && (
              <div className={`message ${message.includes("success") ? "success" : "error"}`}>
                {message}
              </div>
            )}
          </form>

          <div className="test-accounts">
            <h4>Test Accounts:</h4>
            <ul>
              <li>admin → admin123</li>
              {/* <li>csitcoord → 123</li> */}
               <li>  proctor:  888001 - 123456 </li>
              <li>student :202300010 → 123456</li>
            
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}