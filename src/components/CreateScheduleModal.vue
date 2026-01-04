<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content">
      <h2 class="text-xl font-bold mb-4">새 일정 만들기</h2>

      <div class="form-group">
        <label class="form-label">여행 제목</label>
        <input v-model="title" type="text" class="form-input" placeholder="예: 제주도 힐링 여행" />
      </div>

      <div class="flex gap-2 mb-4">
        <div class="form-group flex-1" style="min-width: 0">
          <label class="form-label">시작일</label>
          <input v-model="startDate" type="date" class="form-input" />
        </div>
        <div class="form-group flex-1" style="min-width: 0">
          <label class="form-label">종료일</label>
          <input v-model="endDate" type="date" class="form-input" />
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">예산 (선택)</label>
        <input
          v-model.number="budget"
          type="number"
          class="form-input"
          placeholder="예: 500000"
          min="0"
          max="999999999"
        />
      </div>

      <div v-if="isCreated" class="bg-slate-50 p-4 rounded-md mb-4">
        <p class="text-sm text-sub mb-2">초대 코드</p>
        <div class="flex gap-2 items-center">
          <input
            type="text"
            :value="inviteCode"
            class="form-input text-center font-bold flex-1"
            style="height: 46px; margin-bottom: 0"
            readonly
          />
          <button
            class="btn btn-outline"
            style="height: 46px; white-space: nowrap; min-width: fit-content"
            @click="copyCode"
          >
            복사
          </button>
        </div>
      </div>

      <div class="flex justify-end gap-2">
        <button @click="$emit('close')" class="btn btn-ghost">취소</button>
        <button
          v-if="!isCreated"
          @click="createSchedule"
          class="btn btn-primary"
          :disabled="isLoading"
        >
          {{ isLoading ? '생성 중...' : '일정 생성' }}
        </button>
        <button v-else @click="enterPlan" class="btn btn-primary">입장하기</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { createPlan } from '@/api/plan'

const emit = defineEmits(['close'])
const router = useRouter()

const title = ref('')
const startDate = ref('')
const endDate = ref('')
const budget = ref(null)
const isCreated = ref(false)
const isLoading = ref(false)
const createdPlanId = ref(null)
const inviteCode = ref('')

const createSchedule = async () => {
  if (!title.value || !startDate.value || !endDate.value) {
    return
  }

  // 날짜 유효성 검사
  if (new Date(endDate.value) < new Date(startDate.value)) {
    console.error('종료일은 시작일보다 이후여야 합니다.')
    return
  }

  try {
    isLoading.value = true
    const payload = {
      title: title.value,
      startDate: startDate.value,
      endDate: endDate.value,
    }

    // budget이 입력된 경우에만 추가
    if (budget.value && budget.value > 0) {
      payload.budget = budget.value
    }

    const result = await createPlan(payload)

    // 백엔드 응답에서 planId와 inviteCode 저장
    createdPlanId.value = result.planId
    inviteCode.value = result.code || 'N/A'
    isCreated.value = true
  } catch (error) {
    console.error('일정 생성 실패:', error)
  } finally {
    isLoading.value = false
  }
}

const copyCode = () => {
  if (inviteCode.value) {
    navigator.clipboard.writeText(inviteCode.value)
  }
}

const enterPlan = () => {
  if (createdPlanId.value) {
    router.push(`/plan/${createdPlanId.value}`)
  } else {
    router.push('/plan')
  }
  emit('close')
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
  padding: 1.5rem;
  border-radius: var(--radius-lg);
  width: 100%;
  max-width: 420px;
}
</style>
