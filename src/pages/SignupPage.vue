<template>
  <main
    class="container flex justify-center items-center"
    style="min-height: calc(100vh - var(--header-height)); padding: 2rem 0"
  >
    <div class="card" style="width: 100%; max-width: 400px">
      <div class="card-body">
        <h1 class="text-2xl font-bold text-center mb-2">회원가입</h1>
        <p class="text-center text-sub mb-8">CoTrip과 함께 여행을 시작해보세요.</p>

        <form @submit.prevent="handleSignup">
          <div
            v-if="errorMessage"
            class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4"
          >
            {{ errorMessage }}
          </div>

          <div class="form-group">
            <label class="form-label">닉네임</label>
            <div class="flex gap-2">
              <input
                v-model="nickname"
                type="text"
                class="form-input"
                placeholder="홍길동"
                required
                :disabled="loading"
              />
              <button
                type="button"
                @click="checkNickname"
                class="btn btn-outline"
                style="white-space: nowrap; height: 46px"
                :disabled="!nickname || nicknameChecking"
              >
                {{ nicknameChecking ? '확인 중...' : '중복 확인' }}
              </button>
            </div>
            <p v-if="nicknameChecking" class="text-sm mt-1 text-sub">확인 중...</p>
            <p v-else-if="nicknameAvailable === true" class="text-sm mt-1 text-primary">
              사용 가능한 닉네임입니다.
            </p>
            <p v-else-if="nicknameAvailable === false" class="text-sm mt-1 text-secondary">
              이미 사용 중인 닉네임입니다.
            </p>
          </div>

          <div class="form-group">
            <label class="form-label">이메일</label>
            <div class="flex gap-2">
              <input
                v-model="email"
                type="email"
                class="form-input"
                placeholder="name@example.com"
                required
                :disabled="loading"
              />
              <button
                type="button"
                @click="checkEmail"
                class="btn btn-outline"
                style="white-space: nowrap; height: 46px"
                :disabled="!email || emailChecking"
              >
                {{ emailChecking ? '확인 중...' : '중복 확인' }}
              </button>
            </div>
            <p v-if="emailChecking" class="text-sm mt-1 text-sub">확인 중...</p>
            <p v-else-if="emailAvailable === true" class="text-sm mt-1 text-primary">
              사용 가능한 이메일입니다.
            </p>
            <p v-else-if="emailAvailable === false" class="text-sm mt-1 text-secondary">
              이미 사용 중인 이메일입니다.
            </p>
          </div>

          <div class="form-group">
            <label class="form-label">비밀번호</label>
            <input
              v-model="password"
              type="password"
              class="form-input"
              placeholder="8자 이상 입력해주세요"
              required
              :disabled="loading"
            />
          </div>

          <div class="form-group">
            <label class="form-label">비밀번호 확인</label>
            <input
              v-model="passwordConfirm"
              type="password"
              class="form-input"
              placeholder="비밀번호를 다시 입력해주세요"
              required
              :disabled="loading"
            />
            <p
              v-if="passwordConfirm"
              class="text-sm mt-1"
              :class="passwordMatch ? 'text-primary' : 'text-secondary'"
            >
              {{ passwordMatch ? '비밀번호가 일치합니다.' : '비밀번호가 일치하지 않습니다.' }}
            </p>
          </div>

          <button
            type="submit"
            class="btn btn-primary"
            style="width: 100%; margin-top: 1rem"
            :disabled="loading"
          >
            {{ loading ? '가입 중...' : '가입하기' }}
          </button>
        </form>

        <div class="text-center mt-8 text-sm text-sub">
          이미 계정이 있으신가요?
          <RouterLink to="/login" class="text-primary font-medium hover:underline">
            로그인
          </RouterLink>
        </div>
      </div>
    </div>
  </main>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import authService from '../services/authService'

const router = useRouter()
const authStore = useAuthStore()

const nickname = ref('')
const email = ref('')
const password = ref('')
const passwordConfirm = ref('')
const loading = ref(false)
const errorMessage = ref('')

// Validation states
const emailChecking = ref(false)
const emailAvailable = ref(null)
const nicknameChecking = ref(false)
const nicknameAvailable = ref(null)

const passwordMatch = computed(() => {
  return password.value === passwordConfirm.value
})

// 닉네임 중복 확인
const checkNickname = async () => {
  if (!nickname.value || nickname.value.length < 2) {
    nicknameAvailable.value = false
    return
  }

  nicknameChecking.value = true
  try {
    const isDuplicated = await authService.checkNicknameDuplicate(nickname.value)
    nicknameAvailable.value = !isDuplicated
  } catch (error) {
    console.error('Nickname check failed:', error)
    nicknameAvailable.value = null
  } finally {
    nicknameChecking.value = false
  }
}

// 이메일 중복 확인
const checkEmail = async () => {
  if (!email.value || email.value.length < 3) {
    emailAvailable.value = false
    return
  }

  emailChecking.value = true
  try {
    const isDuplicated = await authService.checkEmailDuplicate(email.value)
    emailAvailable.value = !isDuplicated
  } catch (error) {
    console.error('Email check failed:', error)
    emailAvailable.value = null
  } finally {
    emailChecking.value = false
  }
}

const handleSignup = async () => {
  if (!passwordMatch.value) {
    errorMessage.value = '비밀번호를 확인해주세요.'
    return
  }

  if (emailAvailable.value === false) {
    errorMessage.value = '이미 사용 중인 이메일입니다.'
    return
  }

  if (nicknameAvailable.value === false) {
    errorMessage.value = '이미 사용 중인 닉네임입니다.'
    return
  }

  if (password.value.length < 8) {
    errorMessage.value = '비밀번호는 8자 이상이어야 합니다.'
    return
  }

  loading.value = true
  errorMessage.value = ''

  const result = await authStore.signup(email.value, password.value, nickname.value)

  loading.value = false

  if (result.success) {
    alert('회원가입이 완료되었습니다! 메인 페이지로 이동합니다.')
    router.push('/')
  } else {
    errorMessage.value = result.message
  }
}
</script>
