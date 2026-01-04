<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content">
      <h2 class="text-xl font-bold mb-4">초대 코드로 참여하기</h2>

      <div class="form-group">
        <label class="form-label">초대 코드</label>
        <input
          v-model="inviteCode"
          type="text"
          class="form-input"
          placeholder="예: AB12-CD34"
          @keyup.enter="handleJoin"
        />
      </div>

      <div class="flex justify-end gap-2">
        <button @click="$emit('close')" class="btn btn-ghost">취소</button>
        <button @click="handleJoin" class="btn btn-primary" :disabled="isLoading || !inviteCode">
          {{ isLoading ? '참여 중...' : '참여하기' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { joinPlan } from '@/api/plan'

const emit = defineEmits(['close', 'joined'])
const router = useRouter()

const inviteCode = ref('')
const isLoading = ref(false)

const handleJoin = async () => {
  if (!inviteCode.value.trim()) {
    alert('초대 코드를 입력해주세요.')
    return
  }

  try {
    isLoading.value = true
    const result = await joinPlan(inviteCode.value.trim())

    emit('joined')
    emit('close')

    // 참여한 일정으로 이동
    if (result.planId) {
      router.push(`/plan/${result.planId}`)
    }
  } catch (error) {
    console.error('일정 참여 실패:', error)
    if (error.response?.status === 404) {
      alert('유효하지 않은 초대 코드입니다.')
    } else if (error.response?.status === 400) {
      alert('이미 참여 중인 일정입니다.')
    } else {
      alert('일정 참여에 실패했습니다. 다시 시도해주세요.')
    }
  } finally {
    isLoading.value = false
  }
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  padding: 2rem;
  border-radius: var(--radius-lg);
  width: 90%;
  max-width: 500px;
}
</style>
