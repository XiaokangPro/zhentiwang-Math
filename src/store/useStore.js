import { create } from 'zustand'
import { questions, outlineData } from '../data/questions'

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
  activeQuestion: null,
  slotImages: {},

  selectTopic: (topicId) => set((state) => ({
    selectedTopic: state.selectedTopic === topicId ? null : topicId,
  })),

  openQuestion: (question) => set({ activeQuestion: question }),

  closeQuestion: () => set({ activeQuestion: null }),

  setQuestionStatus: (questionId, status) => set((state) => ({
    questionStatus: { ...state.questionStatus, [questionId]: status },
    activeQuestion: null,
  })),

  setSlotImage: (slotKey, dataUrl) => set((state) => {
    const updated = { ...state.slotImages }
    if (dataUrl) {
      updated[slotKey] = dataUrl
    } else {
      delete updated[slotKey]
    }
    return { slotImages: updated }
  }),

  isQuestionHighlighted: (question) => {
    const { selectedTopic } = get()
    if (!selectedTopic) return true
    const topicIds = getAllDescendantIds(selectedTopic)
    return question.topics.some((t) => topicIds.includes(t))
  },
}))

export default useStore
