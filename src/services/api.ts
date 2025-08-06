// src/services/api.ts
import axios from "axios";

const api = axios.create({
  baseURL: "https://vs-code-backend-cnij.onrender.com/api", // 🔁 Adjust as needed
});

export default api;
