import api from './api'

const authService = {
  // Email/password login
  async login(email, password) {
    const response = await api.post('/api/v1/auth/login', {
      email,
      password,
    })
    return response.data.result
  },

  // User registration
  async signup(email, password, nickname) {
    const response = await api.post('/api/v1/auth/users', {
      email,
      password,
      nickname,
    })
    return response.data.result
  },

  // Logout
  async logout() {
    const response = await api.post('/api/v1/auth/logout')
    return response.data
  },

  // Refresh access token
  async refreshToken() {
    const response = await api.post('/api/v1/auth/refresh')
    return response.data.result
  },

  // Check if email is already registered
  async checkEmailDuplicate(email) {
    const response = await api.get('/api/v1/auth/users/email', {
      params: { email },
    })
    return response.data.result.isDuplicated
  },

  // Check if nickname is already taken
  async checkNicknameDuplicate(nickname) {
    const response = await api.get('/api/v1/auth/users/nickname', {
      params: { nickname },
    })
    return response.data.result.isDuplicated
  },
}

export default authService
