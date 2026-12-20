import api from "./axios";

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("splitzy_token")}`,
});

export async function getGroupExpenses(groupId, page = 1, limit = 20) {
  const response = await api.get(`/expenses/group/${groupId}`, {
    headers: authHeaders(),
    params: { page, limit },
  });

  return response.data;
}

export async function getExpenseById(id) {
  const response = await api.get(`/expenses/${id}`, {
    headers: authHeaders(),
  });

  return response.data;
}

export async function createExpense(data) {
  const response = await api.post("/expenses", data, {
    headers: authHeaders(),
  });

  return response.data;
}

export async function updateExpense(id, data) {
  const response = await api.patch(`/expenses/${id}`, data, {
    headers: authHeaders(),
  });

  return response.data;
}

export async function deleteExpense(id) {
  const response = await api.delete(`/expenses/${id}`, {
    headers: authHeaders(),
  });

  return response.data;
}

export async function getAllExpenses(params = {}) {
  const response = await api.get("/expenses", {
    headers: authHeaders(),
    params,
  });

  return response.data;
}
