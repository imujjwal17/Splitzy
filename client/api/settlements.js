import api from "./axios";

function authHeaders() {
  const token = localStorage.getItem("splitzy_token");

  return {
    Authorization: `Bearer ${token}`,
  };
}

export async function createSettlement(data) {
  const response = await api.post("/settlements", data, {
    headers: authHeaders(),
  });

  return response.data;
}

export async function getGroupSettlements(
  groupId,
  page = 1,
  limit = 20
) {
  const response = await api.get(
    `/settlements/group/${groupId}`,
    {
      headers: authHeaders(),
      params: { page, limit },
    }
  );

  return response.data;
}

export async function reverseSettlement(id) {
  const response = await api.patch(
    `/settlements/${id}/reverse`,
    {},
    {
      headers: authHeaders(),
    }
  );

  return response.data;
}
