import { create } from 'zustand'
import { outlineData } from '../data/questions'
import { apiFetch } from '../api'

function getDeviceId() {
  let id = localStorage.getItem('device_id')
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem('device_id', id)
  }
  return id
}

function getAllDescendantIds(topicId, nodes = outlineData) {
  const ids = [topicId]
  function collect(nodeList) {
    for (const node of nodeList) {
      if (ids.includes(node.id)) {
        if (node.children) {
          for (const child of node.children) {
            ids.push(child.id)
            if (child.children) collect(child.children)
          }
        }
      } else if (node.children) {
        collect(node.children)
      }
    }
  }
  collect(nodes)
  return ids
}

const useStore = create((set, get) => ({
  selectedTopic: null,
  questionStatus: {},
  questionComments: {},
  activeQuestion: null,
  questions: [],
  quizFilter: null,
  quizOriginRect: null,

  fetchQuestions: async () => {
    try {
      const data = await apiFetch('/api/questions')
      set({ questions: data })
    } catch (err) {
      console.error('Failed to fetch questions:', err)
    }
  },

  loadProgress: async () => {
    try {
      const deviceId = getDeviceId()
      const rows = await apiFetch(`/api/progress/${deviceId}`)
      const statusMap = {}
      const commentMap = {}
      for (const row of rows) {
        if (row.status) statusMap[row.question_id] = row.status
        if (row.comment) commentMap[row.question_id] = row.comment
      }
      set({ questionStatus: statusMap, questionComments: commentMap })
    } catch (err) {
      console.error('Failed to load progress:', err)
    }
  },

  selectTopic: (topicId) => set((state) => ({
    selectedTopic: state.selectedTopic === topicId ? null : topicId,
  })),

  openQuestion: (question) => set({ activeQuestion: question }),

  closeQuestion: () => set({ activeQuestion: null }),

  setQuestionStatus: (questionId, status) => {
    set((state) => ({
      questionStatus: { ...state.questionStatus, [questionId]: status },
      activeQuestion: null,
    }))
    const deviceId = getDeviceId()
    apiFetch(`/api/progress/${deviceId}/${questionId}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }).catch(() => {})
  },

  quizOriginRect: null,
  openQuiz: (filter, rect) => set({ quizFilter: filter, quizOriginRect: rect || null }),

  closeQuiz: () => set({ quizFilter: null, quizOriginRect: null }),

  rateQuestion: (questionId, status) => {
    set((state) => ({
      questionStatus: { ...state.questionStatus, [questionId]: status },
    }))
    const deviceId = getDeviceId()
    apiFetch(`/api/progress/${deviceId}/${questionId}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }).catch(() => {})
  },

  saveComment: (questionId, comment) => {
    set((state) => ({
      questionComments: { ...state.questionComments, [questionId]: comment },
    }))
    const deviceId = getDeviceId()
    apiFetch(`/api/progress/${deviceId}/${questionId}`, {
      method: 'PUT',
      body: JSON.stringify({ comment }),
    }).catch(() => {})
  },

  getQuizQuestions: () => {
    const { quizFilter, questions } = get()
    if (!quizFilter) return []
    if (quizFilter.type === 'year') {
      return questions
        .filter((q) => q.year === quizFilter.value && (q.content || (q.images && q.images.length > 0)))
        .sort((a, b) => a.number - b.number)
    }
    if (quizFilter.type === 'topic') {
      const topicIds = getAllDescendantIds(quizFilter.value)
      return questions
        .filter((q) => (q.content || (q.images && q.images.length > 0)) && q.topics && q.topics.some((t) => topicIds.includes(t)))
        .sort((a, b) => a.year - b.year || a.number - b.number)
    }
    return []
  },

  isQuestionHighlighted: (question) => {
    const { selectedTopic } = get()
    if (!selectedTopic) return true
    const topicIds = getAllDescendantIds(selectedTopic)
    return question.topics && question.topics.some((t) => topicIds.includes(t))
  },
}))

export default useStore
