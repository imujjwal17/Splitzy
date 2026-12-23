import api from "./axios";


export async function getGroupExpenses(groupId, page = 1, limit = 20) {
  const response = await api.get(`/expenses/group/${groupId}`, {
    params: { page, limit },
  });

  return response.data;
}

export async function getExpenseById(id) {
  const response = await api.get(`/expenses/${id}`, {
  });

  return response.data;
}

export async function createExpense(data) {
  const response = await api.post("/expenses", data, {
  });

  return response.data;
}

export async function updateExpense(id, data) {
  const response = await api.patch(`/expenses/${id}`, data, {
  });

  return response.data;
}

export async function deleteExpense(id) {
  const response = await api.delete(`/expenses/${id}`, {
  });

  return response.data;
}

export async function getAllExpenses(params = {}) {
  const response = await api.get("/expenses", {
    params,
  });

  return response.data;
}

