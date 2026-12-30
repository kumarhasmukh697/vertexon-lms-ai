import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  BrainCircuit,
  Plus,
  MessageSquare,
  Trash2,
  BookOpen,
  Send,
  LoaderCircle,
  Bot,
  UserRound,
  RefreshCw,
  Sparkles,
} from "lucide-react";

import { getMyEnrollments } from "../../services/enrollmentService";

import {
  getAIConversations,
  createAIConversation,
  getAIConversation,
  deleteAIConversation,
  askAITutor,
} from "../../services/aiTutorService";

import "../../styles/ai-tutor.css";


function normalizeAIContent(content) {
  return (content || "").replace(/\\([#*`_~])/g, "$1");
}

function AITutor() {
  

  const [enrollments, setEnrollments] = useState([]);
  const [conversations, setConversations] = useState([]);

  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [activeConversation, setActiveConversation] = useState(null);

  const [loading, setLoading] = useState(true);
  const [conversationLoading, setConversationLoading] = useState(false);
  const [creatingConversation, setCreatingConversation] = useState(false);
  const [deletingConversationId, setDeletingConversationId] = useState(null);

  const [error, setError] = useState("");
  const [conversationError, setConversationError] = useState("");

  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef(null);

  // Load enrolled courses and existing conversations.
  const loadInitialData = async () => {
    try {
      setLoading(true);
      setError("");

      const [enrollmentData, conversationData] = await Promise.all([
        getMyEnrollments(),
        getAIConversations(),
      ]);

      const enrollmentList = Array.isArray(enrollmentData)
        ? enrollmentData
        : enrollmentData.results || [];

      const conversationList = Array.isArray(conversationData)
        ? conversationData
        : conversationData.results || [];

      setEnrollments(enrollmentList);
      setConversations(conversationList);

      if (enrollmentList.length > 0) {
        setSelectedCourseId(String(enrollmentList[0].course));
      }
    } catch (error) {
      console.error("AI Tutor loading error:", error);
      setError("Unable to load your AI Tutor. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Open an existing conversation.
  const handleOpenConversation = async (conversationId) => {
    try {
      setConversationLoading(true);
      setConversationError("");

      const conversation = await getAIConversation(conversationId);

      setActiveConversation(conversation);
      setSelectedCourseId(String(conversation.course));
    } catch (error) {
      console.error("Failed to open AI conversation:", error);
      setConversationError(
        "Unable to open this conversation. Please try again."
      );
    } finally {
      setConversationLoading(false);
    }
  };

  // Create a new conversation for the selected course.
  const handleCreateConversation = async () => {
    if (!selectedCourseId) {
      setConversationError("Please select a course first.");
      return;
    }

    try {
      setCreatingConversation(true);
      setConversationError("");

      const selectedCourse = enrollments.find(
        (item) => String(item.course) === String(selectedCourseId)
      );

      const conversation = await createAIConversation(
        selectedCourseId,
        selectedCourse?.course_title
          ? `Learning ${selectedCourse.course_title}`
          : "New Conversation"
      );

      setConversations((previous) => [
        conversation,
        ...previous,
      ]);

      setActiveConversation({
        ...conversation,
        messages: [],
      });
    } catch (error) {
      console.error("Failed to create AI conversation:", error);

      setConversationError(
        error.response?.data?.detail ||
        error.response?.data?.error ||
        "Unable to create a conversation. Please try again."
      );
    } finally {
      setCreatingConversation(false);
    }
  };

  // Delete an existing conversation.
  const handleDeleteConversation = async (event, conversationId) => {
    event.stopPropagation();

    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation? Its messages will also be deleted."
    );

    if (!confirmed) return;

    try {
      setDeletingConversationId(conversationId);

      await deleteAIConversation(conversationId);

      setConversations((previous) =>
        previous.filter((item) => item.id !== conversationId)
      );

      if (activeConversation?.id === conversationId) {
        setActiveConversation(null);
      }
    } catch (error) {
      console.error("Failed to delete AI conversation:", error);

      setConversationError(
        "Unable to delete this conversation. Please try again."
      );
    } finally {
      setDeletingConversationId(null);
    }
  };


  // Send a question to the AI Tutor.
    const handleSendQuestion = async (event) => {
    event.preventDefault();

    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || !activeConversation || sending) {
        return;
    }

    try {
        setSending(true);
        setConversationError("");
        setQuestion("");

        const response = await askAITutor(
        activeConversation.id,
        trimmedQuestion
        );

        const studentMessage = response.question;
        const assistantMessage = response.answer;

        if (
          !studentMessage ||
          !assistantMessage ||
          typeof assistantMessage.content !== "string" ||
          !assistantMessage.content.trim()
      ) {
          throw new Error(
              "The AI Tutor could not generate an answer. Please try again."
          );
      }

        setActiveConversation((previous) => ({
        ...previous,
        title:
            previous.messages?.length === 0
            ? studentMessage.content.slice(0, 200)
            : previous.title,
        messages: [
            ...(previous.messages || []),
            studentMessage,
            assistantMessage,
        ],
        }));

        // Update the conversation in the sidebar.
        setConversations((previous) =>
        previous.map((conversation) =>
            conversation.id === activeConversation.id
            ? {
                ...conversation,
                title:
                    activeConversation.messages?.length === 0
                    ? studentMessage.content.slice(0, 200)
                    : conversation.title,
                updated_at: new Date().toISOString(),
                }
            : conversation
        )
        );
    } catch (error) {
        console.error("AI Tutor question error:", error);

        setQuestion(trimmedQuestion);

        setConversationError(
        error.response?.data?.detail ||
        error.response?.data?.error ||
        error.message ||
        "Unable to get an answer. Please try again."
        );
    } finally {
        setSending(false);
    }
    };


    // Automatically scroll to the latest message.
useEffect(() => {
  messagesEndRef.current?.scrollIntoView({
    behavior: "smooth",
    block: "end",
  });
}, [
  activeConversation?.messages?.length,
  sending,
]);

  const selectedCourse = useMemo(
    () =>
      enrollments.find(
        (item) => String(item.course) === String(selectedCourseId)
      ),
    [enrollments, selectedCourseId]
  );

  const formatDate = (dateValue) => {
    if (!dateValue) return "";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString([], {
      day: "numeric",
      month: "short",
    });
  };

  if (loading) {
    return (
      <div className="ai-tutor-page">
        <div className="ai-tutor-loading">
          <LoaderCircle size={30} className="ai-tutor-spinner" />
          <p>Preparing your AI learning space...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="ai-tutor-page">
        <div className="ai-tutor-error-state">
          <BrainCircuit size={35} />
          <h2>Unable to load AI Tutor</h2>
          <p>{error}</p>

          <button
            type="button"
            className="ai-primary-button"
            onClick={loadInitialData}
          >
            <RefreshCw size={17} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="ai-tutor-page">

      {/* Page heading */}
      <section className="ai-tutor-heading">
        <div>
          <span className="ai-tutor-eyebrow">
            YOUR PERSONAL LEARNING ASSISTANT
          </span>

          <h1>
            AI Tutor
            <Sparkles size={25} />
          </h1>

          <p>
            Understand difficult concepts and learn more effectively
            with help from your course material.
          </p>
        </div>

        <div className="ai-tutor-heading-icon">
          <BrainCircuit size={32} />
        </div>
      </section>

      {/* Main AI Tutor layout */}
      <section className="ai-tutor-workspace">

        {/* Conversation sidebar */}
        <aside className="ai-tutor-conversations">

          <div className="ai-tutor-sidebar-heading">
            <div>
              <h2>Conversations</h2>
              <span>
                {conversations.length} conversation
                {conversations.length !== 1 ? "s" : ""}
              </span>
            </div>

            <button
              type="button"
              className="ai-new-chat-button"
              onClick={handleCreateConversation}
              disabled={!selectedCourseId || creatingConversation}
              title="Start a new conversation"
            >
              {creatingConversation ? (
                <LoaderCircle size={17} className="ai-tutor-spinner" />
              ) : (
                <Plus size={19} />
              )}
            </button>
          </div>

          {/* Course selector */}
          <div className="ai-course-selector">
            <label htmlFor="ai-course-select">
              <BookOpen size={16} />
              Select course
            </label>

            <select
              id="ai-course-select"
              value={selectedCourseId}
              onChange={(event) => {
                setSelectedCourseId(event.target.value);
                setActiveConversation(null);
                setConversationError("");
              }}
              disabled={enrollments.length === 0}
            >
              {enrollments.map((enrollment) => (
                <option
                  key={enrollment.id}
                  value={enrollment.course}
                >
                  {enrollment.course_title}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="ai-start-conversation-button"
            onClick={handleCreateConversation}
            disabled={!selectedCourseId || creatingConversation}
          >
            <Plus size={17} />
            New conversation
          </button>

          <div className="ai-conversation-list-heading">
            Recent conversations
          </div>

          <div className="ai-conversation-list">

            {conversations.length === 0 ? (
              <div className="ai-no-conversations">
                <MessageSquare size={25} />
                <p>No conversations yet.</p>
                <span>Start your first AI Tutor conversation.</span>
              </div>
            ) : (
              conversations.map((conversation) => (
                <button
                  type="button"
                  key={conversation.id}
                  className={`ai-conversation-item ${
                    activeConversation?.id === conversation.id
                      ? "active"
                      : ""
                  }`}
                  onClick={() =>
                    handleOpenConversation(conversation.id)
                  }
                >
                  <MessageSquare size={17} />

                  <div className="ai-conversation-item-content">
                    <strong>{conversation.title}</strong>

                    <span>
                      {conversation.course_title}
                    </span>

                    <small>
                      {formatDate(conversation.updated_at)}
                    </small>
                  </div>

                  <span
                    role="button"
                    tabIndex={0}
                    className="ai-delete-conversation"
                    title="Delete conversation"
                    aria-label="Delete conversation"
                    onClick={(event) =>
                      handleDeleteConversation(
                        event,
                        conversation.id
                      )
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        handleDeleteConversation(
                          event,
                          conversation.id
                        );
                      }
                    }}
                  >
                    {deletingConversationId === conversation.id ? (
                      <LoaderCircle
                        size={16}
                        className="ai-tutor-spinner"
                      />
                    ) : (
                      <Trash2 size={16} />
                    )}
                  </span>
                </button>
              ))
            )}

          </div>
        </aside>

        {/* Chat area */}
        <main className="ai-tutor-chat-area">

          {conversationLoading ? (
            <div className="ai-tutor-chat-empty">
              <LoaderCircle
                size={30}
                className="ai-tutor-spinner"
              />
              <p>Loading conversation...</p>
            </div>
          ) : activeConversation ? (
            <>
              <div className="ai-chat-header">
                <div className="ai-chat-header-icon">
                  <BrainCircuit size={22} />
                </div>

                <div>
                  <h2>{activeConversation.title}</h2>
                  <p>
                    {activeConversation.course_title}
                  </p>
                </div>
              </div>

              <div className="ai-chat-messages">

                <div className="ai-chat-messages">

  {!activeConversation.messages?.length ? (
    <div className="ai-chat-welcome">
      <div className="ai-chat-welcome-icon">
        <Bot size={30} />
      </div>

      <h2>Let's start learning!</h2>

      <p>
        Ask a question about{" "}
        <strong>
          {activeConversation.course_title}
        </strong>
        . I'll help you understand it using your
        course learning material.
      </p>
    </div>
  ) : (
    activeConversation.messages.map((message) => (
      <div
        key={message.id}
        className={`ai-message-row ${
          message.role === "student"
            ? "student-message-row"
            : "assistant-message-row"
        }`}
      >
        <div className="ai-message-avatar">
          {message.role === "student" ? (
            <UserRound size={18} />
          ) : (
            <Bot size={19} />
          )}
        </div>

        <div className="ai-message-content">
          <span className="ai-message-sender">
            {message.role === "student"
              ? "You"
              : "Vertexon AI Tutor"}
          </span>

          <div className="ai-message-bubble">
            {message.role === "assistant" ? (
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {normalizeAIContent(message.content)}
              </ReactMarkdown>
            ) : (
              message.content
            )}
          </div>

          {message.sources?.length > 0 && (
            <div className="ai-message-sources">
              <strong>Sources</strong>

              {message.sources.map((source, index) => (
                <div
                  key={`${source.document_id}-${source.page_number}-${index}`}
                  className="ai-source-item"
                >
                  <BookOpen size={14} />
                  <span>
                    {source.source} · Page{" "}
                    {source.page_number}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    ))
  )}

  {/* ADD THE THINKING INDICATOR HERE */}
  {sending && (
    <div className="ai-message-row assistant-message-row">
      <div className="ai-message-avatar">
        <Bot size={19} />
      </div>

      <div className="ai-message-content">
        <span className="ai-message-sender">
          Vertexon AI Tutor
        </span>

        <div className="ai-message-bubble ai-thinking-bubble">
          <LoaderCircle
            size={17}
            className="ai-tutor-spinner"
          />
          <span>Thinking and preparing your answer...</span>
        </div>
      </div>
    </div>
  )}

  {/* SCROLL REFERENCE */}
  <div ref={messagesEndRef} />

</div>
                <div ref={messagesEndRef} />

              </div>
            </>
          ) : (
            <div className="ai-tutor-chat-empty">

              <div className="ai-chat-welcome-icon">
                <BrainCircuit size={35} />
              </div>

              {enrollments.length === 0 ? (
                <>
                  <h2>No enrolled courses found</h2>
                  <p>
                    Enroll in a course before starting an AI Tutor
                    conversation.
                  </p>
                </>
              ) : (
                <>
                  <h2>Your AI learning companion</h2>

                  <p>
                    Select one of your enrolled courses and start
                    a conversation to explore its learning material.
                  </p>

                  <button
                    type="button"
                    className="ai-primary-button"
                    onClick={handleCreateConversation}
                    disabled={creatingConversation}
                  >
                    <Sparkles size={17} />
                    Start learning
                  </button>
                </>
              )}
            </div>
          )}

          {conversationError && (
            <div className="ai-conversation-error">
              {conversationError}
            </div>
          )}

         {activeConversation && (
            <form
                className="ai-chat-input-form"
                onSubmit={handleSendQuestion}
            >
                <textarea
                className="ai-chat-question-input"
                placeholder={`Ask anything about ${activeConversation.course_title}...`}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    handleSendQuestion(event);
                    }
                }}
                rows={1}
                disabled={sending}
                />

                <button
                type="submit"
                className="ai-chat-send-button"
                disabled={!question.trim() || sending}
                title="Send question"
                >
                {sending ? (
                    <LoaderCircle size={19} className="ai-tutor-spinner" />
                ) : (
                    <Send size={19} />
                )}
                </button>
            </form>
        )}
        </main>

      </section>

    </div>
  );
}

export default AITutor;
