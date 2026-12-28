
import api from "./api";

// Get all conversations belonging to the logged-in student.
export const getAIConversations = async () => {
  const response = await api.get("ai-tutor/conversations/");
  return response.data;
};

// Create a new course-specific conversation.
export const createAIConversation = async (courseId, title) => {
  const response = await api.post("ai-tutor/conversations/", {
    course_id: courseId,
    title: title || "New Conversation",
  });

  return response.data;
};

// Get one conversation with its messages.
export const getAIConversation = async (conversationId) => {
  const response = await api.get(
    `ai-tutor/conversations/${conversationId}/`
  );

  return response.data;
};

// Send a question to the AI Tutor.
export const askAITutor = async (conversationId, question) => {
  const response = await api.post(
    `ai-tutor/conversations/${conversationId}/ask/`,
    { question }
  );

  return response.data;
};

// Delete a conversation.
export const deleteAIConversation = async (conversationId) => {
  const response = await api.delete(
    `ai-tutor/conversations/${conversationId}/`
  );

  return response.data;
};
