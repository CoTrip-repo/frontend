<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="modal-overlay"
      @click.self="$emit('close')"
    >
      <div class="modal-content" style="max-width: 500px">
        <div class="modal-header">
          <h3 class="font-bold text-lg">장소 변경</h3>
          <button @click="$emit('close')" class="btn btn-ghost btn-sm p-2 h-auto min-h-0">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div class="modal-body">
          <!-- Search -->
          <div class="mb-6">
            <label class="block text-sm font-medium mb-3">새 장소 검색</label>
            <input
              v-model="searchQuery"
              @input="handleSearch"
              type="text"
              placeholder="변경할 장소 이름을 입력하세요"
              class="input w-full"
            />
          </div>

          <!-- Search Results -->
          <div v-if="searchResults.length > 0" class="mb-6 max-h-64 overflow-y-auto">
            <div
              v-for="result in searchResults"
              :key="result.id"
              :class="[
                'card p-3 mb-2 cursor-pointer transition-all',
                selectedAttraction?.id === result.id
                  ? 'border-2 border-blue-500 bg-blue-50 shadow-sm'
                  : 'border border-gray-200 hover:bg-gray-50'
              ]"
              @click="selectedAttraction = result"
            >
              <div class="flex justify-between items-start">
                <div>
                  <div class="font-bold">{{ result.placeName }}</div>
                  <div class="text-sm text-sub">{{ result.addressName }}</div>
                </div>
                <!-- 선택됨 표시 -->
                <div v-if="selectedAttraction?.id === result.id" class="text-blue-500">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                </div>
              </div>
            </div>
          </div>

          <div v-else-if="isSearching" class="mb-6 text-center text-sub">
            검색 중...
          </div>
        </div>

        <div class="modal-footer">
          <button @click="$emit('close')" class="btn btn-ghost">취소</button>
          <button
            @click="handleChange"
            :disabled="!selectedAttraction"
            class="btn btn-primary"
          >
            변경
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, watch } from 'vue'
import { searchKakaoPlaces } from '@/api/kakao'

const props = defineProps({
  show: Boolean
})

const emit = defineEmits(['close', 'change'])

const searchQuery = ref('')
const searchResults = ref([])
const selectedAttraction = ref(null)
const isSearching = ref(false)

// 검색
let searchTimeout = null
const handleSearch = async () => {
  if (searchTimeout) clearTimeout(searchTimeout)
  
  if (!searchQuery.value || searchQuery.value.length < 2) {
    searchResults.value = []
    return
  }

  searchTimeout = setTimeout(async () => {
    try {
      isSearching.value = true
      const results = await searchKakaoPlaces(searchQuery.value)
      searchResults.value = results
    } catch (error) {
      console.error('카카오 검색 실패:', error)
      searchResults.value = []
    } finally {
      isSearching.value = false
    }
  }, 300)
}

const handleChange = () => {
  if (!selectedAttraction.value) return

  emit('change', {
    kakaoPlaceData: selectedAttraction.value
  })

  // 초기화
  searchQuery.value = ''
  searchResults.value = []
  selectedAttraction.value = null
}

// 모달이 닫힐 때 초기화
watch(() => props.show, (newVal) => {
  if (!newVal) {
    searchQuery.value = ''
    searchResults.value = []
    selectedAttraction.value = null
  }
})
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, rgba(0, 0, 0, 0.4) 0%, rgba(0, 0, 0, 0.6) 100%);
  backdrop-filter: blur(4px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
  animation: fadeIn 0.2s ease-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.modal-content {
  background: linear-gradient(to bottom, #ffffff 0%, #fafbfc 100%);
  padding: 24px;
  border-radius: 16px;
  width: 90%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1),
              0 10px 10px -5px rgba(0, 0, 0, 0.04),
              0 0 0 1px rgba(0, 0, 0, 0.05);
  position: relative;
  z-index: 10000;
  animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes slideUp {
  from {
    transform: translateY(20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid #e5e7eb;
}

.modal-header h3 {
  font-size: 20px;
  font-weight: 700;
  color: #1e293b;
}

.modal-body {
  margin-bottom: 20px;
}

.modal-body label {
  color: #475569;
  font-weight: 600;
}

.modal-body .input {
  border: 1.5px solid #e2e8f0;
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 14px;
  transition: all 0.2s ease;
  background: white;
}

.modal-body .input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.modal-body .card {
  border-radius: 10px;
  transition: all 0.2s ease;
}

.modal-body .card:hover {
  transform: translateY(-1px);
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid #e5e7eb;
}

.modal-footer .btn {
  padding: 10px 20px;
  border-radius: 8px;
  font-weight: 600;
  font-size: 14px;
  transition: all 0.2s ease;
}

.modal-footer .btn-ghost {
  color: #64748b;
}

.modal-footer .btn-ghost:hover {
  background: #f1f5f9;
  color: #475569;
}

.modal-footer .btn-primary {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: white;
  border: none;
}

.modal-footer .btn-primary:hover:not(:disabled) {
  background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

.modal-footer .btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
