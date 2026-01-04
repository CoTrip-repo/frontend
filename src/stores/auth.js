import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import authService from '../services/authService'
import userService from '../services/userService'
import { disconnectWebSocket } from '../api/chat'

export const useAuthStore = defineStore('auth', () => {
  // State
  const user = ref(null)
  const accessToken = ref(null)

  // Getters
  const isLoggedIn = computed(() => !!accessToken.value && !!user.value)

  // Actions
  const setToken = (token) => {
    accessToken.value = token
    localStorage.setItem('accessToken', token)
  }

  const setUser = (userData) => {
    user.value = userData
    localStorage.setItem('user', JSON.stringify(userData))
  }

  const clearAuth = () => {
    user.value = null
    accessToken.value = null
    localStorage.removeItem('accessToken')
    localStorage.removeItem('user')
  }

  const login = async (email, password) => {
    try {
      const response = await authService.login(email, password)
      setToken(response.accessToken)

      // Fetch user info after login
      await fetchUserInfo()

      // WebSocket은 PlanPage에서 필요할 때 연결
      // 로그인 시점에 자동 연결하지 않음

      return { success: true }
    } catch (error) {
      console.error('Login failed:', error)
      return {
        success: false,
        message: error.response?.data?.message || '로그인에 실패했습니다.',
      }
    }
  }

  const signup = async (email, password, nickname) => {
    try {
      await authService.signup(email, password, nickname)

      // Auto login after signup
      return await login(email, password)
    } catch (error) {
      console.error('Signup failed:', error)
      return {
        success: false,
        message: error.response?.data?.message || '회원가입에 실패했습니다.',
      }
    }
  }

  const logout = async () => {
    try {
      // WebSocket 연결 해제
      disconnectWebSocket()

      await authService.logout()
    } catch (error) {
      console.error('Logout API call failed:', error)
    } finally {
      clearAuth()
    }
  }

  const fetchUserInfo = async () => {
    try {
      const userData = await userService.getUserInfo()
      setUser(userData)
      return { success: true, data: userData }
    } catch (error) {
      console.error('Failed to fetch user info:', error)
      return {
        success: false,
        message: error.response?.data?.message || '사용자 정보를 불러오는데 실패했습니다.',
      }
    }
  }

  const updateUserNickname = async (nickname) => {
    try {
      await userService.updateNickname(nickname)
      // Update local user data
      if (user.value) {
        user.value.nickname = nickname
        localStorage.setItem('user', JSON.stringify(user.value))
      }
      return { success: true }
    } catch (error) {
      console.error('Failed to update nickname:', error)
      return {
        success: false,
        message: error.response?.data?.message || '닉네임 변경에 실패했습니다.',
      }
    }
  }

  const updateUserPassword = async (password) => {
    try {
      await userService.updatePassword(password)
      return { success: true }
    } catch (error) {
      console.error('Failed to update password:', error)
      return {
        success: false,
        message: error.response?.data?.message || '비밀번호 변경에 실패했습니다.',
      }
    }
  }

  const deleteUserAccount = async () => {
    try {
      await userService.deleteAccount()
      clearAuth()
      return { success: true }
    } catch (error) {
      console.error('Failed to delete account:', error)
      return {
        success: false,
        message: error.response?.data?.message || '계정 삭제에 실패했습니다.',
      }
    }
  }

  // Initialize auth state from localStorage
  const initAuth = async () => {
    const storedToken = localStorage.getItem('accessToken')
    const storedUser = localStorage.getItem('user')

    if (storedToken && storedUser) {
      accessToken.value = storedToken
      try {
        user.value = JSON.parse(storedUser)

        // 토큰 유효성 검증: 실제 API 호출로 확인
        // 백엔드가 재시작되었거나 토큰이 만료되었으면 자동 로그아웃
        try {
          await fetchUserInfo()
          // 성공하면 토큰이 유효함
        } catch (error) {
          // 토큰이 유효하지 않으면 로그아웃
          console.warn('Token validation failed, logging out:', error)
          clearAuth()
        }
      } catch (error) {
        console.error('Failed to parse stored user data:', error)
        clearAuth()
      }
    }
  }

  return {
    // State
    user,
    accessToken,
    // Getters
    isLoggedIn,
    // Actions
    login,
    signup,
    logout,
    fetchUserInfo,
    updateUserNickname,
    updateUserPassword,
    deleteUserAccount,
    setToken,
    setUser,
    clearAuth,
    initAuth,
  }
})
