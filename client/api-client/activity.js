import api from "./axios";

export async function getActivity({
  category = "all",
  page = 1,
  limit = 20,
} = {}) {
  const response = await api.get("/activity", {
    params: {
      category,
      page,
      limit,
    },
  });

  return response.data;
}
