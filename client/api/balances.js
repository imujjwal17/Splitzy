import api from "./axios";

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("splitzy_token")}`,
});

export async function getDashboardBalances() {
  const response = await api.get(
    "/balances/dashboard",
    {
      headers: authHeaders(),
    }
  );

  return response.data;
}

export async function getGroupBalances(groupId) {
  const response = await api.get(
    `/balances/group/${groupId}`,
    {
      headers: authHeaders(),
    }
  );

  return response.data;
}