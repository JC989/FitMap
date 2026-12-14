
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles,
  X,
  Send,
  Bot,
  User,
  LoaderCircle,
  RotateCcw,
  MapPin,
  AlertCircle,
  Maximize2,
  Minimize2,
} from 'lucide-react'

import ReactMarkdown from 'react-markdown'
import { chatService } from '../services/chatService'

import './Chatbot.css'

const suggestedQuestions = [
  'Find outdoor gyms in Brooklyn.',
  'Which gyms have pull-up bars?',
  'Find wheelchair-accessible gyms.',
  'Which gyms have the highest ratings?',
]

const initialMessage = {
  role: 'assistant',
  content:
    "Hi! I'm your FitMap AI assistant. I can help you discover outdoor gyms, find specific equipment, and explore accessible fitness locations.",
  gyms: [],
}

function Chatbot({
  userLocation = null,
  onRecommendGyms,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [messages, setMessages] = useState([initialMessage])
  const [history, setHistory] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [shareLocation, setShareLocation] = useState(false)

  const messagesEndRef = useRef(null)
  const requestPending = useRef(false)

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      })
    }
  }, [messages, loading, isOpen])

  async function sendMessage(value) {
    const message = value.trim()

    if (!message || requestPending.current) return

    requestPending.current = true

    setInput('')
    setError('')
    setLoading(true)

    setMessages((current) => [
      ...current,
      {
        role: 'user',
        content: message,
      },
    ])

    try {
      const response = await chatService.sendMessage(
        message,
        history,
        shareLocation ? userLocation : null
      )

      if (typeof response?.reply !== 'string') {
        throw new Error('Invalid response from AI assistant.')
      }

      const recommendedGyms = Array.isArray(response.gyms)
        ? response.gyms.filter((gym) => gym?.gym_id != null)
        : []

      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          content: response.reply,
          gyms: recommendedGyms,
        },
      ])

      if (Array.isArray(response.history)) {
        setHistory(response.history)
      }

      onRecommendGyms?.(
        recommendedGyms.map((gym) => gym.gym_id)
      )
    } catch (err) {
      setError(
        err.message || 'Unable to connect to FitMap AI.'
      )

      setInput(message)
    } finally {
      requestPending.current = false
      setLoading(false)
    }
  }

  function resetConversation() {
    if (requestPending.current) return

    setMessages([initialMessage])
    setHistory([])
    setInput('')
    setError('')
    onRecommendGyms?.([])
  }

  function handleSubmit(event) {
    event.preventDefault()
    sendMessage(input)
  }

  return (
    <div className="fitmap-chatbot">
      {!isOpen ? (
        <button
          type="button"
          className="chatbot-launcher"
          onClick={() => setIsOpen(true)}
          aria-label="Open FitMap AI assistant"
        >
          <Sparkles size={21} />
          Ask FitMap AI
        </button>
      ) : (
        <section
          className={`chatbot-window${isExpanded ? ' expanded' : ''}`}
          aria-label="FitMap AI assistant"
        >
          <header className="chatbot-header">
            <div className="chatbot-header-info">
              <div className="chatbot-header-icon">
                <Sparkles size={22} />
              </div>

              <div>
                <h3>FitMap AI</h3>
                <p>Your outdoor fitness assistant</p>
              </div>
            </div>

            <div className="chatbot-header-actions">
              <button
                type="button"
                onClick={() => setIsExpanded((current) => !current)}
                title={isExpanded ? 'Collapse chatbot' : 'Expand chatbot'}
                aria-label={isExpanded ? 'Collapse chatbot' : 'Expand chatbot'}
                aria-expanded={isExpanded}
              >
                {isExpanded ? (
                  <Minimize2 size={18} />
                ) : (
                  <Maximize2 size={18} />
                )}
              </button>

              <button
                type="button"
                onClick={resetConversation}
                disabled={loading}
                title="New conversation"
                aria-label="New conversation"
              >
                <RotateCcw size={17} />
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close chatbot"
                aria-label="Close chatbot"
              >
                <X size={22} />
              </button>
            </div>
          </header>

          <div
            className="chatbot-messages"
            role="log"
            aria-live="polite"
          >
            {messages.map((message, index) => (
              <div
                key={index}
                className={`chatbot-message ${message.role}`}
              >
                <div className="chatbot-avatar">
                  {message.role === 'assistant' ? (
                    <Bot size={18} />
                  ) : (
                    <User size={18} />
                  )}
                </div>

                <div className="chatbot-bubble">
                  {message.role === 'assistant' ? (
                    <ReactMarkdown>
                      {message.content}
                    </ReactMarkdown>
                  ) : (
                    <p>{message.content}</p>
                  )}

                  {message.gyms?.length > 0 && (
                    <div className="chatbot-recommendations">
                      <span>Recommended gyms</span>

                      {message.gyms.map((gym) => (
                        <Link
                          key={gym.gym_id}
                          to={`/gyms/${gym.gym_id}`}
                          className="chatbot-gym-link"
                        >
                          <MapPin size={15} />
                          {gym.name || `Gym #${gym.gym_id}`}
                        </Link>
                      ))}

                      <button
                        type="button"
                        className="chatbot-map-button"
                        onClick={() =>
                          onRecommendGyms?.(
                            message.gyms.map(
                              (gym) => gym.gym_id
                            )
                          )
                        }
                      >
                        Highlight on map
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {messages.length === 1 && (
              <div className="chatbot-suggestions">
                <span>Try asking</span>

                {suggestedQuestions.map((question) => (
                  <button
                    key={question}
                    type="button"
                    disabled={loading}
                    onClick={() => sendMessage(question)}
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div className="chatbot-thinking">
                <LoaderCircle
                  size={18}
                  className="chatbot-spinner"
                />
                Finding information...
              </div>
            )}

            {error && (
              <div className="chatbot-error" role="alert">
                <AlertCircle size={17} />
                <span>{error}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="chatbot-bottom">
            {userLocation && (
              <label className="chatbot-location">
                <input
                  type="checkbox"
                  checked={shareLocation}
                  onChange={(event) =>
                    setShareLocation(event.target.checked)
                  }
                />
                <MapPin size={14} />
                Use my location in recommendations
              </label>
            )}

            <form
              className="chatbot-input-form"
              onSubmit={handleSubmit}
            >
              <input
                type="text"
                value={input}
                onChange={(event) =>
                  setInput(event.target.value)
                }
                placeholder="Ask about outdoor gyms..."
                aria-label="Message FitMap AI"
                disabled={loading}
              />

              <button
                type="submit"
                disabled={!input.trim() || loading}
                aria-label="Send message"
              >
                {loading ? (
                  <LoaderCircle
                    size={19}
                    className="chatbot-spinner"
                  />
                ) : (
                  <Send size={19} />
                )}
              </button>
            </form>

            <p className="chatbot-disclaimer">
              Powered by Gemini AI. Verify gym information
              before visiting.
            </p>
          </div>
        </section>
      )}
    </div>
  )
}

export default Chatbot
