import api from './api'

const userService = {
  // Get current user information
  async getUserInfo() {
    const response = await api.get('/api/v1/users/my')
    return response.data.result
  },

  // Update user nickname
  async updateNickname(nickname) {
    const response = await api.patch('/api/v1/users/nickname', {
      nickname,
    })
    return response.data
  },

  // Update user password
  async updatePassword(password) {
    const response = await api.patch('/api/v1/users/password', {
      password,
    })
    return response.data
  },

  // Delete user account
  async deleteAccount() {
    const response = await api.delete('/api/v1/users')
    return response.data
  },

  // Check if password is correct
  async checkPassword(password) {
    const response = await api.post('/api/v1/users/password', {
      password,
    })
    return response.data.result.isRight
  },
}

export default userService
