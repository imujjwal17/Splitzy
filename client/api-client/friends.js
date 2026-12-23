import api from "./axios";


export const getFriends = async () => {
  const response = await api.get("/friends");
  return response.data;
};

export const getFriendRequests = async () => {
  const response = await api.get(
    "/friends/requests"
  );
  return response.data;
};

export const searchUsers = async (query) => {
  const response = await api.get("/friends/search", {
    params: { q: query },
  });

  return response.data;
};

export const sendFriendRequest = async (recipientId) => {
  const response = await api.post(
    "/friends/request",
    { recipientId }
  );

  return response.data;
};

export const acceptFriendRequest = async (id) => {
  const response = await api.patch(
    `/friends/${id}/accept`,
    {}
  );

  return response.data;
};

export const declineFriendRequest = async (id) => {
  const response = await api.patch(
    `/friends/${id}/decline`,
    {}
  );

  return response.data;
};

export const cancelFriendRequest = async (id) => {
  const response = await api.delete(
    `/friends/${id}/cancel`
  );

  return response.data;
};
