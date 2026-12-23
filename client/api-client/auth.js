import api from "./axios";

function clearLegacyToken() {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem("splitzy_token");
  } catch {
    // Authentication no longer depends on localStorage.
  }
}

export const registerUser = async (data) => {
  const response = await api.post("/auth/register", data);
  return response.data;
};

export const loginUser = async (data) => {
  clearLegacyToken();

  const response = await api.post("/auth/login", data);
  return response.data;
};

export const getCurrentUser = async () => {
  clearLegacyToken();

  const response = await api.get("/auth/me");
  return response.data.user;
};

export const logoutUser = async () => {
  await api.post("/auth/logout", {});
  clearLegacyToken();
};
