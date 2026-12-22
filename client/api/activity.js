import api from "./axios";

export async function getActivity({
  category = "all",
  page = 1,
  limit = 20,
} = {}) {
  const token = localStorage.getItem("splitzy_token");

  const response = await api.get("/activity", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    params: {
      category,
      page,
      limit,
    },
  });

  return response.data;
}
