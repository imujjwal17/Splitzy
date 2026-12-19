import api from "./axios";

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("splitzy_token")}`,
});

export async function getGroups() {
  const response = await api.get("/groups", {
    headers: authHeaders(),
  });

  return response.data;
}

export async function getGroupById(id) {
  const response = await api.get(`/groups/${id}`, {
    headers: authHeaders(),
  });

  return response.data;
}

export async function createGroup(data) {
  const response = await api.post("/groups", data, {
    headers: authHeaders(),
  });

  return response.data;
}

export async function updateGroup(id, data) {
  const response = await api.patch(
    `/groups/${id}`,
    data,
    {
      headers: authHeaders(),
    }
  );

  return response.data;
}

export async function addGroupMembers(id, memberIds) {
  const response = await api.post(
    `/groups/${id}/members`,
    { memberIds },
    {
      headers: authHeaders(),
    }
  );

  return response.data;
}