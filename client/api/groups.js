import api from "./axios";


export async function getGroups() {
  const response = await api.get("/groups", {
  });

  return response.data;
}

export async function getGroupById(id) {
  const response = await api.get(`/groups/${id}`, {
  });

  return response.data;
}

export async function createGroup(data) {
  const response = await api.post("/groups", data, {
  });

  return response.data;
}

export async function updateGroup(id, data) {
  const response = await api.patch(
    `/groups/${id}`,
    data,
    {
    }
  );

  return response.data;
}

export async function addGroupMembers(id, memberIds) {
  const response = await api.post(
    `/groups/${id}/members`,
    { memberIds },
    {
    }
  );

  return response.data;
}
