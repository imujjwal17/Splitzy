import api from "./axios";


export async function createSettlement(data) {
  const response = await api.post("/settlements", data, {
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
    }
  );

  return response.data;
}

