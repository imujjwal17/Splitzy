import api from "./axios";

const authHeaders = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("splitzy_token")}`,
  },
});

export const getFriends = async () => {
  const response = await api.get("/friends", authHeaders());
  return response.data;
};

export const getFriendRequests = async () => {
  const response = await api.get(
    "/friends/requests",
    authHeaders()
  );
  return response.data;
};

export const searchUsers = async (query) => {
  const response = await api.get("/friends/search", {
    ...authHeaders(),
    params: { q: query },
  });

  return response.data;
};

export const sendFriendRequest = async (recipientId) => {
  const response = await api.post(
    "/friends/request",
    { recipientId },
    authHeaders()
  );

  return response.data;
};

export const acceptFriendRequest = async (id) => {
  const response = await api.patch(
    `/friends/${id}/accept`,
    {},
    authHeaders()
  );

  return response.data;
};

export const declineFriendRequest = async (id) => {
  const response = await api.patch(
    `/friends/${id}/decline`,
    {},
    authHeaders()
  );

  return response.data;
};

export const cancelFriendRequest = async (id) => {
  const response = await api.delete(
    `/friends/${id}/cancel`,
    authHeaders()
  );

  return response.data;
};