import api from "./axios";


export async function getDashboardBalances() {
  const response = await api.get(
    "/balances/dashboard",
    {
    }
  );

  return response.data;
}

export async function getGroupBalances(groupId) {
  const response = await api.get(
    `/balances/group/${groupId}`,
    {
    }
  );

  return response.data;
}
