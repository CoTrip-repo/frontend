<template>
  <main
    class="container flex justify-center items-center"
    style="min-height: calc(100vh - var(--header-height))"
  >
    <div class="card" style="width: 100%; max-width: 400px">
      <div class="card-body">
        <h1 class="text-2xl font-bold text-center mb-8">로그인</h1>

        <form @submit.prevent="handleLogin">
          <div
            v-if="errorMessage"
            class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4"
          >
            {{ errorMessage }}
          </div>

          <div class="form-group">
            <label class="form-label">이메일</label>
            <input
              v-model="email"
              type="email"
              class="form-input"
              placeholder="name@example.com"
              required
              :disabled="loading"
            />
          </div>
          <div class="form-group">
            <label class="form-label">비밀번호</label>
            <input
              v-model="password"
              type="password"
              class="form-input"
              placeholder="비밀번호를 입력하세요"
              required
              :disabled="loading"
            />
          </div>

          <button
            type="submit"
            class="btn btn-primary"
            style="width: 100%; margin-top: 1rem"
            :disabled="loading"
          >
            {{ loading ? '로그인 중...' : '이메일로 로그인' }}
          </button>
        </form>

        <div class="flex items-center my-8">
          <div style="flex: 1; height: 1px; background: var(--border)"></div>
          <span class="text-sub text-sm" style="padding: 0 1rem">또는</span>
          <div style="flex: 1; height: 1px; background: var(--border)"></div>
        </div>

        <button
          @click="handleGoogleLogin"
          class="btn btn-outline"
          style="width: 100%; position: relative"
          :disabled="loading"
        >
          <img
            src="https://www.svgrepo.com/show/475656/google-color.svg"
            alt="Google"
            style="width: 20px; height: 20px; margin-right: 8px"
          />
          Google 계정으로 계속하기
        </button>

        <div class="text-center mt-8 text-sm text-sub">
          아직 계정이 없으신가요?
          <RouterLink to="/signup" class="text-primary font-medium hover-underline">
            회원가입
          </RouterLink>
        </div>
      </div>
    </div>
  </main>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const email = ref('')
const password = ref('')
const loading = ref(false)
const errorMessage = ref('')

const handleLogin = async () => {
  if (!email.value || !password.value) {
    errorMessage.value = '이메일과 비밀번호를 입력해주세요.'
    return
  }

  loading.value = true
  errorMessage.value = ''

  const result = await authStore.login(email.value, password.value)

  loading.value = false

  if (result.success) {
    router.push('/')
  } else {
    errorMessage.value = result.message
  }
}

const handleGoogleLogin = () => {
  // Redirect to backend Google OAuth endpoint
  window.location.href = `${import.meta.env.VITE_API_URL}/oauth2/authorization/google`
}
</script>
