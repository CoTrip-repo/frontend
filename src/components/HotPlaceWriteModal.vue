<!-- src/components/HotPlaceWriteModal.vue -->
<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title">
          {{ isEditMode ? '핫플레이스 수정' : '핫플레이스 등록' }}
        </h3>
        <button @click="$emit('close')" class="btn-close">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>

      <div class="modal-body">
        <!-- 제목 -->
        <div class="form-section">
          <label class="form-label">제목</label>
          <input v-model="title" type="text" class="form-input" placeholder="제목을 입력하세요" />
        </div>

        <!-- 관광지 선택 -->
        <div v-if="selectedPlace" class="form-section">
          <label class="form-label">선택된 장소</label>
          <div class="selected-card">
            <div class="flex justify-between items-start">
              <div>
                <div class="selected-card-title">{{ selectedPlace.title }}</div>
                <div class="selected-card-desc">{{ selectedPlace.addr }}</div>
              </div>
              <button @click="cancelPlaceSelection" class="btn-close" style="padding: 0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
          </div>
        </div>

        <!-- 검색 (only if no selected place) -->
        <div v-else>
          <div class="form-section">
            <label class="form-label">장소 검색</label>
            <div class="search-wrapper">
              <input
                v-model="searchQuery"
                type="text"
                class="form-input search-input"
                placeholder="장소 이름을 검색하세요 (카카오 검색)"
                @input="searchPlaces"
              />
              <div v-if="isSearching" class="search-spinner"></div>
            </div>
          </div>

          <!-- 검색 결과 -->
          <div v-if="searchResults.length > 0" class="search-results">
            <div
              v-for="item in searchResults"
              :key="item.id || item.title"
              class="result-card"
              @click="selectPlace(item)"
            >
              <div class="result-info">
                <div class="result-name">{{ item.title }}</div>
                <div class="result-addr">{{ item.addr }}</div>
              </div>
            </div>
          </div>

          <div
            v-else-if="searchQuery && !isSearching && searchResults.length === 0"
            class="no-results"
          >
            검색 결과가 없습니다.
          </div>
        </div>

        <!-- 사진 업로드 영역 -->
        <div class="form-section">
          <label class="form-label"
            >사진 업로드 <span class="text-xs text-sub font-normal">(최대 3장)</span></label
          >

          <div class="image-preview-container">
            <!-- 업로드된 이미지 미리보기 -->
            <div v-for="(fileData, index) in selectedFiles" :key="index" class="image-preview-item">
              <img
                :src="fileData.preview"
                alt="preview"
                class="preview-image"
                @error="handleImageError"
              />
              <button @click="removeFile(index)" class="remove-image-btn" type="button">✕</button>
            </div>

            <!-- 업로드 버튼 -->
            <div
              v-if="selectedFiles.length < 3"
              class="upload-button"
              @click="triggerFileSelect"
              @dragover.prevent
              @dragenter.prevent="onDrag(true)"
              @dragleave.prevent="onDrag(false)"
              @drop.prevent="handleDrop"
              :class="{ 'upload-button--dragover': isDragging }"
            >
              <span class="upload-button-plus">+</span>
            </div>
          </div>

          <input
            ref="fileInput"
            type="file"
            accept="image/jpeg,image/png"
            multiple
            style="display: none"
            @change="handleFileChange"
          />
        </div>

        <!-- 설명 -->
        <div class="form-section">
          <label class="form-label">설명</label>
          <textarea
            v-model="description"
            class="form-textarea description-textarea"
            rows="4"
            placeholder="이 장소의 매력을 설명해주세요"
          ></textarea>
        </div>
      </div>

      <div class="modal-footer">
        <button @click="$emit('close')" class="btn btn-ghost" :disabled="submitting">취소</button>
        <button @click="submit" class="btn btn-primary" :disabled="submitting">
          {{
            submitting ? (isEditMode ? '수정 중...' : '등록 중...') : isEditMode ? '수정' : '등록'
          }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { searchKakaoPlaces } from '@/api/kakao'
import { uploadImages, getImageReadUrl } from '@/api/image'
import { createPost, updatePost } from '@/api/hotplace'

const props = defineProps({
  postToEdit: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['close', 'submit'])

const title = ref('')
const description = ref('')

const searchQuery = ref('')
const searchResults = ref([])
const selectedPlace = ref(null)
const isSearching = ref(false)

const submitting = ref(false)

// 파일 업로드 관련 상태
const fileInput = ref(null)
const selectedFiles = ref([])
const isDragging = ref(false)

const isEditMode = computed(() => !!props.postToEdit)

onMounted(async () => {
  if (isEditMode.value) {
    const post = props.postToEdit
    title.value = post.title
    description.value = post.content

    selectedPlace.value = {
      id: post.attractionId,
      title: post.attractionName,
      addr: post.attractionAddress,
    }

    if (post.imageUrls && post.imageUrls.length > 0) {
      const imagePromises = post.imageUrls.map(async (key) => {
        try {
          const previewUrl = await getImageReadUrl(key)
          return {
            file: null,
            preview: previewUrl,
            key: key,
            isExisting: true,
          }
        } catch (error) {
          console.error(`이미지 URL 조회 실패 (${key}):`, error)
          return {
            file: null,
            preview: '/image_not_found.png',
            key: key,
            isExisting: true,
          }
        }
      })

      selectedFiles.value = await Promise.all(imagePromises)
    }
  }
})

let searchTimeout = null
const searchPlaces = async () => {
  if (searchTimeout) clearTimeout(searchTimeout)

  if (!searchQuery.value || searchQuery.value.trim().length < 2) {
    searchResults.value = []
    return
  }

  searchTimeout = setTimeout(async () => {
    try {
      isSearching.value = true
      const results = await searchKakaoPlaces(searchQuery.value.trim())
      searchResults.value = results.map((place) => {
        return {
          id: place.id,
          title: place.placeName,
          addr: place.addressName,
          kakaoPlaceData: place,
        }
      })
    } catch (error) {
      console.error('Kakao 검색 실패:', error)
      searchResults.value = []
    } finally {
      isSearching.value = false
    }
  }, 300)
}

const selectPlace = (item) => {
  selectedPlace.value = item
  searchResults.value = []
}

const cancelPlaceSelection = () => {
  selectedPlace.value = null
}

const triggerFileSelect = () => {
  if (fileInput.value) {
    fileInput.value.click()
  }
}

const isValidImageFile = (file) => {
  if (!file) return false
  const name = file.name || ''
  const extMatch = name.toLowerCase().match(/\.(\w+)$/)
  const ext = extMatch ? extMatch[1] : ''
  const allowedExt = ['jpg', 'jpeg', 'png']
  if (!allowedExt.includes(ext)) return false
  if (file.type && !['image/jpeg', 'image/png'].includes(file.type)) return false
  return true
}

const handleFileChange = (event) => {
  const files = Array.from(event.target.files || [])
  if (files.length === 0) return

  for (const file of files) {
    if (selectedFiles.value.length >= 3) {
      break
    }
    if (!isValidImageFile(file)) {
      continue
    }
    const preview = URL.createObjectURL(file)
    selectedFiles.value.push({ file, preview, isExisting: false })
  }
  event.target.value = ''
}

const onDrag = (dragging) => {
  isDragging.value = dragging
}

const handleDrop = (event) => {
  isDragging.value = false
  const files = Array.from(event.dataTransfer?.files || [])
  if (files.length === 0) return

  for (const file of files) {
    if (selectedFiles.value.length >= 3) {
      break
    }
    if (!isValidImageFile(file)) {
      continue
    }
    const preview = URL.createObjectURL(file)
    selectedFiles.value.push({ file, preview, isExisting: false })
  }
}

const removeFile = (index) => {
  const file = selectedFiles.value[index]
  if (!file.isExisting) {
    URL.revokeObjectURL(file.preview)
  }
  selectedFiles.value.splice(index, 1)
}

const handleImageError = (event) => {
  event.target.src = '/image_not_found.png'
}

const resetForm = () => {
  title.value = ''
  description.value = ''
  searchQuery.value = ''
  searchResults.value = []
  selectedPlace.value = null
  isSearching.value = false
  isDragging.value = false
  selectedFiles.value.forEach((f) => {
    if (!f.isExisting) URL.revokeObjectURL(f.preview)
  })
  selectedFiles.value = []
}

const submit = async () => {
  if (!title.value) {
    alert('제목을 입력해주세요.')
    return
  }
  if (!selectedPlace.value) {
    alert('관광지를 선택해주세요.')
    return
  }

  submitting.value = true

  try {
    const newFiles = selectedFiles.value.filter((f) => !f.isExisting).map((f) => f.file)
    let uploadedImages = []

    if (newFiles.length > 0) {
      uploadedImages = await uploadImages(newFiles)
    }

    const finalImageKeys = []
    let uploadIndex = 0

    for (const f of selectedFiles.value) {
      if (f.isExisting) {
        finalImageKeys.push(f.key)
      } else {
        if (uploadedImages[uploadIndex]) {
          finalImageKeys.push(uploadedImages[uploadIndex].url)
          uploadIndex++
        }
      }
    }

    const kakaoData = selectedPlace.value.kakaoPlaceData
      ? JSON.parse(JSON.stringify(selectedPlace.value.kakaoPlaceData))
      : null

    const postData = {
      title: title.value,
      content: description.value,
      attractionId: selectedPlace.value.kakaoPlaceData ? null : selectedPlace.value.id,
      kakaoPlaceData: kakaoData,
      imageUrls: finalImageKeys,
    }

    if (isEditMode.value) {
      await updatePost(props.postToEdit.id, postData)
      alert('핫플레이스가 수정되었습니다!')
    } else {
      await createPost(postData)
      alert('핫플레이스가 등록되었습니다!')
    }

    resetForm()
    emit('close')
    emit('submit')
  } catch (e) {
    console.error('핫플레이스 저장 중 오류 발생:', e)
    alert(isEditMode.value ? '수정에 실패했습니다.' : '등록에 실패했습니다.')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
/* Reuse premium styles from AddAttractionModal.vue */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(15, 23, 42, 0.5);
  backdrop-filter: blur(8px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
  transition: opacity 0.3s ease;
}

.modal-content {
  background: #ffffff;
  border-radius: 24px;
  width: 90%;
  max-width: 520px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  animation: modalSlideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  overflow: hidden;
}

@keyframes modalSlideUp {
  from {
    transform: translateY(40px) scale(0.95);
    opacity: 0;
  }
  to {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
}

.modal-header {
  padding: 1.5rem 1.5rem 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--border);
  background: #ffffff;
}

.modal-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-main);
}

.btn-close {
  background: transparent;
  border: none;
  color: var(--text-sub);
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 50%;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-close:hover {
  background-color: #f1f5f9;
  color: var(--text-main);
}

.modal-body {
  padding: 1.5rem;
  overflow-y: auto;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

/* Scrollbar hide */
.modal-body::-webkit-scrollbar {
  display: none;
}
.modal-body {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.form-section {
  margin-bottom: 0;
}

.form-section:last-child {
  margin-bottom: 0;
}

.form-label {
  display: block;
  font-size: 0.925rem;
  font-weight: 600;
  color: var(--text-main);
  margin-bottom: 0.5rem;
}

.form-input,
.form-textarea {
  width: 100%;
  padding: 0.75rem 1rem;
  border: 1px solid var(--border);
  border-radius: 12px;
  font-size: 1rem;
  background-color: #f8fafc;
  transition: all 0.2s;
  color: var(--text-main);
}

.form-input:focus,
.form-textarea:focus {
  outline: none;
  border-color: var(--primary);
  background-color: #ffffff;
  box-shadow: 0 0 0 4px rgba(15, 118, 110, 0.1);
}

.form-textarea {
  resize: vertical;
  line-height: 1.5;
  min-height: 120px;
}

.description-textarea {
  resize: none;
}

/* Search Results Cards */
.search-wrapper {
  position: relative;
}

.search-results {
  margin-bottom: 0;
  max-height: 240px;
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: #ffffff;
}

.result-card {
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #f1f5f9;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  transition: background-color 0.2s;
}

.result-card:last-child {
  border-bottom: none;
}

.result-card:hover {
  background-color: #f8fafc;
}

.result-info {
  flex: 1;
  min-width: 0;
}

.result-name {
  font-weight: 600;
  color: var(--text-main);
  font-size: 0.95rem;
  margin-bottom: 0.125rem;
}

.result-addr {
  color: var(--text-sub);
  font-size: 0.8rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.no-results {
  text-align: center;
  padding: 2rem;
  color: var(--text-sub);
  font-size: 0.9rem;
  background: #f8fafc;
  border-radius: 12px;
  margin-top: 0.5rem;
}

/* Selected Card */
.selected-card {
  background: rgba(15, 118, 110, 0.05);
  border: 1px dashed var(--primary);
  border-radius: 12px;
  padding: 1rem;
}

.selected-card-title {
  font-weight: 700;
  color: var(--primary);
  margin-bottom: 0.25rem;
}

.selected-card-desc {
  font-size: 0.875rem;
  color: var(--text-sub);
}

/* Image Upload Styling */
.image-preview-container {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 0.5rem;
}

.image-preview-item {
  position: relative;
  width: 80px;
  height: 80px;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
}

.preview-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.remove-image-btn {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.6);
  color: white;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  font-size: 0.7rem;
  transition: background 0.2s;
}

.remove-image-btn:hover {
  background: rgba(0, 0, 0, 0.8);
}

.upload-button {
  width: 80px;
  height: 80px;
  border: 2px dashed #cbd5e1;
  border-radius: 12px;
  background: #f8fafc;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.upload-button:hover {
  border-color: #94a3b8;
  background: #f1f5f9;
}

.upload-button-plus {
  font-size: 1.5rem;
  color: #94a3b8;
}

/* Modal Footer */
.modal-footer {
  padding: 1.25rem 1.5rem;
  background: #ffffff;
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

.btn {
  padding: 0.75rem 1.5rem;
  border-radius: 10px;
  font-weight: 600;
  font-size: 0.95rem;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-ghost {
  background: transparent;
  color: var(--text-sub);
  border: none;
}

.btn-ghost:hover {
  background: #f1f5f9;
  color: var(--text-main);
}

.btn-primary {
  background: var(--primary);
  color: white;
  border: none;
}

.btn-primary:hover:not(:disabled) {
  background: var(--primary-light);
  transform: translateY(-1px);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
