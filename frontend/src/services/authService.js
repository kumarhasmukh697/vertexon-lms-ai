import api from "./api";


// Register a new student
export const registerUser = async (userData) => {
  const response = await api.post(
    "auth/register/",
    userData
  );

  return response.data;
};


// Login user
export const loginUser = async (credentials) => {
  const response = await api.post(
    "auth/login/",
    credentials
  );

  return response.data;
};


export const logoutUser = async () =>
  (await api.post("auth/logout/")).data;


// Get authenticated user profile
export const getUserProfile = async (accessToken) => {
  const response = await api.get(
    "auth/me/",
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  return response.data;
};


// Refresh access token
export const refreshAccessToken = async () =>
  (await api.post("auth/refresh/", {})).data;
