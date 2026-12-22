import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  withCredentials: true,

  headers: {
    "Content-Type": "application/json",
    "X-Splitzy-Session": "cookie",
  },

  timeout: 15000,
});

export default api;
