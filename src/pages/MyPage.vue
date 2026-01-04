<template>
  <div class="container py-12">
    <div class="flex gap-8" style="justify-content: center">
      <!-- Sidebar -->
      <aside class="w-[250px]">
        <!-- 프로필 섹션 -->
        <section class="card mb-6">
          <div class="card-body text-center">
            <div class="profile-icon">👤</div>
            <h1 class="text-2xl font-bold mb-2">{{ authStore.user?.nickname || '사용자' }}</h1>
            <div class="flex items-center justify-center gap-2">
              <!-- 로그인 타입 아이콘 -->
              <svg
                v-if="authStore.user?.loginType === 'GOOGLE'"
                class="google-icon"
                viewBox="0 0 24 24"
                title="Google 계정"
              >
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              <p class="text-sub">{{ authStore.user?.email || '' }}</p>
            </div>
          </div>
        </section>
        <div class="card">
          <div class="card-body">
            <nav class="flex flex-col gap-2">
              <RouterLink to="/mypage" class="btn btn-ghost justify-start text-primary bg-teal-50">
                내 정보 관리
              </RouterLink>
              <RouterLink to="/schedules" class="btn btn-ghost justify-start">
                내 여행 일정
              </RouterLink>
              <RouterLink to="/my-posts" class="btn btn-ghost justify-start">작성한 글</RouterLink>
            </nav>
          </div>
        </div>
      </aside>

      <!-- Content -->
      <div class="flex-1">
        <!-- 닉네임 변경 섹션 -->
        <section class="card mb-6">
          <div class="card-body" style="width: 600px">
            <h2 class="text-xl font-bold mb-6">닉네임 변경</h2>

            <div
              v-if="nicknameSuccessMessage"
              class="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4"
            >
              {{ nicknameSuccessMessage }}
            </div>
            <div
              v-if="nicknameErrorMessage"
              class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4"
            >
              {{ nicknameErrorMessage }}
            </div>

            <form @submit.prevent="updateNickname">
              <div class="form-group">
                <label class="form-label">현재 닉네임</label>
                <input
                  type="text"
                  class="form-input bg-slate-100"
                  :value="authStore.user?.nickname"
                  disabled
                />
              </div>

              <div class="form-group">
                <label class="form-label">새 닉네임</label>
                <div class="flex gap-2">
                  <input
                    v-model="newNickname"
                    type="text"
                    class="form-input"
                    placeholder="변경할 닉네임을 입력하세요"
                    :disabled="nicknameLoading"
                  />
                  <button
                    type="button"
                    @click="checkNicknameDuplicate"
                    class="btn btn-outline"
                    style="white-space: nowrap"
                    :disabled="!newNickname || nicknameChecking"
                  >
                    {{ nicknameChecking ? '확인 중...' : '중복 확인' }}
                  </button>
                </div>
                <p
                  v-if="nicknameCheckMessage"
                  class="text-sm mt-1"
                  :class="nicknameAvailable ? 'text-primary' : 'text-secondary'"
                >
                  {{ nicknameCheckMessage }}
                </p>
              </div>

              <div class="flex justify-end">
                <button
                  type="submit"
                  class="btn btn-primary"
                  :disabled="nicknameLoading || !newNickname || nicknameAvailable === false"
                >
                  {{ nicknameLoading ? '변경 중...' : '닉네임 변경' }}
                </button>
              </div>
            </form>
          </div>
        </section>

        <!-- 비밀번호 변경 섹션 (일반 로그인 사용자만) -->
        <section v-if="authStore.user?.loginType !== 'GOOGLE'" class="card mb-6">
          <div class="card-body">
            <h2 class="text-xl font-bold mb-6">비밀번호 변경</h2>

            <div
              v-if="passwordSuccessMessage"
              class="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4"
            >
              {{ passwordSuccessMessage }}
            </div>
            <div
              v-if="passwordErrorMessage"
              class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4"
            >
              {{ passwordErrorMessage }}
            </div>

            <form @submit.prevent="updatePassword">
              <div class="form-group">
                <label class="form-label">현재 비밀번호</label>
                <div class="flex gap-2">
                  <input
                    v-model="currentPassword"
                    type="password"
                    class="form-input"
                    placeholder="현재 비밀번호를 입력하세요"
                    :disabled="passwordLoading"
                  />
                  <button
                    type="button"
                    @click="checkCurrentPassword"
                    class="btn btn-outline"
                    style="white-space: nowrap"
                    :disabled="!currentPassword || currentPasswordChecking"
                  >
                    {{ currentPasswordChecking ? '확인 중...' : '비밀번호 확인' }}
                  </button>
                </div>
                <p
                  v-if="currentPasswordCheckMessage"
                  class="text-sm mt-1"
                  :class="currentPasswordCorrect ? 'text-primary' : 'text-secondary'"
                >
                  {{ currentPasswordCheckMessage }}
                </p>
              </div>

              <div class="form-group">
                <label class="form-label">새 비밀번호</label>
                <input
                  v-model="newPassword"
                  type="password"
                  class="form-input"
                  placeholder="8자 이상 입력하세요"
                  :disabled="passwordLoading || currentPasswordCorrect !== true"
                />
                <p
                  v-if="currentPasswordCorrect !== true && !currentPasswordCheckMessage"
                  class="text-sm mt-1 text-sub"
                >
                  현재 비밀번호를 먼저 확인해주세요.
                </p>
              </div>

              <div class="form-group">
                <label class="form-label">새 비밀번호 확인</label>
                <input
                  v-model="newPasswordConfirm"
                  type="password"
                  class="form-input"
                  placeholder="비밀번호를 다시 입력하세요"
                  :disabled="passwordLoading || currentPasswordCorrect !== true"
                />
                <p
                  v-if="newPasswordConfirm"
                  class="text-sm mt-1"
                  :class="passwordMatch ? 'text-primary' : 'text-secondary'"
                >
                  {{ passwordMatch ? '비밀번호가 일치합니다.' : '비밀번호가 일치하지 않습니다.' }}
                </p>
              </div>

              <div class="flex justify-end">
                <button
                  type="submit"
                  class="btn btn-primary"
                  :disabled="passwordLoading || !currentPassword || !newPassword || !passwordMatch"
                >
                  {{ passwordLoading ? '변경 중...' : '비밀번호 변경' }}
                </button>
              </div>
            </form>
          </div>
        </section>

        <!-- 회원 탈퇴 섹션 -->
        <section class="card border-red-100">
          <div class="card-body">
            <h2 class="text-xl font-bold mb-2 text-secondary">회원 탈퇴</h2>
            <p class="text-sub mb-4">
              탈퇴 시 모든 여행 일정과 데이터가 삭제되며 복구할 수 없습니다.
            </p>
            <button @click="showDeleteModal = true" class="btn btn-secondary">계정 삭제</button>
          </div>
        </section>
      </div>
    </div>

    <!-- 회원 탈퇴 확인 모달 -->
    <ConfirmModal
      v-model:show="showDeleteModal"
      type="danger"
      title="회원 탈퇴"
      message="정말 탈퇴하시겠습니까? 모든 데이터가 삭제되며 복구할 수 없습니다."
      confirm-text="탈퇴하기"
      cancel-text="취소"
      @confirm="handleDeleteAccount"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import authService from '../services/authService'
import userService from '../services/userService'
import ConfirmModal from '../components/ConfirmModal.vue'

const router = useRouter()
const authStore = useAuthStore()

// 닉네임 변경 관련
const newNickname = ref('')
const nicknameLoading = ref(false)
const nicknameErrorMessage = ref('')
const nicknameSuccessMessage = ref('')
const nicknameChecking = ref(false)
const nicknameAvailable = ref(null)
const nicknameCheckMessage = ref('')

// 비밀번호 변경 관련
const currentPassword = ref('')
const currentPasswordChecking = ref(false)
const currentPasswordCorrect = ref(null)
const currentPasswordCheckMessage = ref('')
const newPassword = ref('')
const newPasswordConfirm = ref('')
const passwordLoading = ref(false)
const passwordErrorMessage = ref('')
const passwordSuccessMessage = ref('')

// 회원 탈퇴 모달
const showDeleteModal = ref(false)

const passwordMatch = computed(() => {
  if (!newPasswordConfirm.value) return true
  return newPassword.value === newPasswordConfirm.value
})

onMounted(async () => {
  // Fetch user data if not in store
  if (!authStore.user) {
    const result = await authStore.fetchUserInfo()
    if (!result.success) {
      nicknameErrorMessage.value = '사용자 정보를 불러오는데 실패했습니다.'
    }
  }
})

// 닉네임 중복 확인
const checkNicknameDuplicate = async () => {
  if (!newNickname.value || newNickname.value.length < 2) {
    nicknameCheckMessage.value = '닉네임은 2자 이상이어야 합니다.'
    nicknameAvailable.value = false
    return
  }

  if (newNickname.value === authStore.user?.nickname) {
    nicknameCheckMessage.value = '현재 사용 중인 닉네임입니다.'
    nicknameAvailable.value = false
    return
  }

  nicknameChecking.value = true
  nicknameCheckMessage.value = ''

  try {
    const isDuplicated = await authService.checkNicknameDuplicate(newNickname.value)
    nicknameAvailable.value = !isDuplicated
    nicknameCheckMessage.value = isDuplicated
      ? '이미 사용 중인 닉네임입니다.'
      : '사용 가능한 닉네임입니다.'
  } catch (error) {
    console.error('Nickname check failed:', error)
    nicknameCheckMessage.value = '중복 확인에 실패했습니다.'
    nicknameAvailable.value = null
  } finally {
    nicknameChecking.value = false
  }
}

// 닉네임 변경
const updateNickname = async () => {
  if (!newNickname.value) {
    nicknameErrorMessage.value = '새 닉네임을 입력해주세요.'
    return
  }

  if (nicknameAvailable.value === false) {
    nicknameErrorMessage.value = '사용할 수 없는 닉네임입니다.'
    return
  }

  if (newNickname.value === authStore.user?.nickname) {
    nicknameErrorMessage.value = '현재 닉네임과 동일합니다.'
    return
  }

  nicknameLoading.value = true
  nicknameErrorMessage.value = ''
  nicknameSuccessMessage.value = ''

  const result = await authStore.updateUserNickname(newNickname.value)

  nicknameLoading.value = false

  if (result.success) {
    nicknameSuccessMessage.value = '닉네임이 변경되었습니다.'
    newNickname.value = ''
    nicknameCheckMessage.value = ''
    nicknameAvailable.value = null
  } else {
    nicknameErrorMessage.value = result.message
  }
}

// 현재 비밀번호 확인
const checkCurrentPassword = async () => {
  if (!currentPassword.value) {
    currentPasswordCheckMessage.value = '비밀번호를 입력해주세요.'
    currentPasswordCorrect.value = false
    return
  }

  currentPasswordChecking.value = true
  currentPasswordCheckMessage.value = ''

  try {
    const isCorrect = await userService.checkPassword(currentPassword.value)
    currentPasswordCorrect.value = isCorrect
    currentPasswordCheckMessage.value = isCorrect
      ? '비밀번호가 확인되었습니다.'
      : '비밀번호가 일치하지 않습니다.'
  } catch (error) {
    console.error('Password check failed:', error)
    currentPasswordCheckMessage.value = '비밀번호 확인에 실패했습니다.'
    currentPasswordCorrect.value = null
  } finally {
    currentPasswordChecking.value = false
  }
}

// 비밀번호 변경
const updatePassword = async () => {
  if (!currentPassword.value) {
    passwordErrorMessage.value = '현재 비밀번호를 입력해주세요.'
    return
  }

  if (!newPassword.value) {
    passwordErrorMessage.value = '새 비밀번호를 입력해주세요.'
    return
  }

  if (newPassword.value.length < 8) {
    passwordErrorMessage.value = '비밀번호는 8자 이상이어야 합니다.'
    return
  }

  if (!passwordMatch.value) {
    passwordErrorMessage.value = '비밀번호가 일치하지 않습니다.'
    return
  }

  passwordLoading.value = true
  passwordErrorMessage.value = ''
  passwordSuccessMessage.value = ''

  try {
    // 현재 비밀번호가 이미 확인되지 않았다면 확인
    if (currentPasswordCorrect.value !== true) {
      const isPasswordCorrect = await userService.checkPassword(currentPassword.value)

      if (!isPasswordCorrect) {
        passwordErrorMessage.value = '현재 비밀번호가 일치하지 않습니다.'
        passwordLoading.value = false
        return
      }
    }

    // 현재 비밀번호가 맞으면 새 비밀번호로 변경
    const result = await authStore.updateUserPassword(newPassword.value)

    passwordLoading.value = false

    if (result.success) {
      passwordSuccessMessage.value = '비밀번호가 변경되었습니다.'
      currentPassword.value = ''
      currentPasswordCheckMessage.value = ''
      currentPasswordCorrect.value = null
      newPassword.value = ''
      newPasswordConfirm.value = ''
    } else {
      passwordErrorMessage.value = result.message
    }
  } catch (error) {
    console.error('Password update failed:', error)
    passwordErrorMessage.value = '비밀번호 변경에 실패했습니다.'
    passwordLoading.value = false
  }
}

// 회원 탈퇴
const handleDeleteAccount = async () => {
  const result = await authStore.deleteUserAccount()

  if (result.success) {
    alert('탈퇴되었습니다.')
    router.push('/')
  } else {
    alert(result.message || '계정 삭제에 실패했습니다.')
  }
}
</script>

<style scoped>
.google-icon {
  width: 20px; /* 여기 숫자 키우면 아이콘 커짐 */
  height: 20px;
  flex-shrink: 0;
}

.w-\[250px\] {
  width: 250px;
}

.justify-start {
  justify-content: flex-start;
}

.bg-teal-50 {
  background-color: rgba(15, 118, 110, 0.1);
}

.bg-slate-100 {
  background-color: #f1f5f9;
}

.bg-slate-200 {
  background-color: #e2e8f0;
}

.rounded-full {
  border-radius: 9999px;
}

.mb-6 {
  margin-bottom: 1.5rem;
}

.border-red-100 {
  border-color: #fee2e2;
}

.bg-green-50 {
  background-color: #f0fdf4;
}

.border-green-200 {
  border-color: #bbf7d0;
}

.text-green-700 {
  color: #15803d;
}

.bg-red-50 {
  background-color: #fef2f2;
}

.border-red-200 {
  border-color: #fecaca;
}

.text-red-700 {
  color: #b91c1c;
}

.px-4 {
  padding-left: 1rem;
  padding-right: 1rem;
}

.py-3 {
  padding-top: 0.75rem;
  padding-bottom: 0.75rem;
}

.rounded {
  border-radius: var(--radius-md);
}

.grid-cols-2 {
  grid-template-columns: repeat(2, 1fr);
}

.text-sub {
  color: var(--text-sub);
}

.form-input:disabled {
  background-color: #f1f5f9;
  cursor: not-allowed;
  opacity: 0.6;
}

.profile-icon {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: linear-gradient(135deg, #0f766e 0%, #14b8a6 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2.5rem;
  margin: 0 auto 1rem;
  box-shadow: 0 4px 12px rgba(15, 118, 110, 0.2);
  transition:
    transform 0.3s ease,
    box-shadow 0.3s ease;
}

.profile-icon:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(15, 118, 110, 0.3);
}
</style>
