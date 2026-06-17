import { defineStore } from 'pinia'

export const useTravelStore = defineStore('travel', {
  state: () => ({
    currentItinerary: null, // complete 返回的行程 JSON
    loading: false,
    error: null,
  }),
  actions: {
    setItinerary(data) {
      this.currentItinerary = data
      this.error = null
    },
    setLoading(v) {
      this.loading = v
    },
    setError(e) {
      this.error = e
    },
  },
})
