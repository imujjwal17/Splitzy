import axios from "axios";

const api = axios.create({
  baseURL:
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:8001/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

export default api;