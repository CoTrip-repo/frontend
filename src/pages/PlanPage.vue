<!-- PlanPage.vue - Refreshed -->
<template>
  <div v-if="isLoading" class="container py-12 text-center">
    <p class="text-sub">일정 정보를 불러오는 중...</p>
  </div>

  <div v-else-if="!planData" class="container py-12 text-center">
    <p class="text-sub">일정을 찾을 수 없습니다.</p>
    <RouterLink to="/schedules" class="btn btn-primary mt-4">일정 목록으로</RouterLink>
  </div>

  <div v-else>
    <header class="header">
      <div class="container header-inner" style="max-width: 100%">
        <div class="flex items-center gap-4">
          <RouterLink to="/schedules" class="btn btn-ghost">←</RouterLink>
          <h1 class="font-bold text-lg">{{ planData.title }}</h1>
          <span
            class="badge badge-primary hover:opacity-80 transition-opacity active:scale-95 inline-flex items-center gap-3"
            style="cursor: pointer"
            @click="copyInvitationCode"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="mt-[2px]"
            >
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
            <span>&nbsp;&nbsp;초대코드: {{ planData.code || 'N/A' }}</span>
          </span>
          <span v-if="planData.budget" class="badge badge-hot"
            >예산: {{ formatBudget(planData.budget) }}</span
          >
        </div>

        <div class="flex items-center gap-4">
          <!-- Participants Dropdown -->
          <div class="relative" style="position: relative">
            <button
              @click.stop="toggleParticipants"
              class="participants-toggle"
              :class="{ active: showParticipants }"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
              <span>참여자 ({{ activeParticipantsCount }})</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="chevron"
                :class="{ rotated: showParticipants }"
              >
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>

            <!-- Participants List Dropdown -->
            <Transition name="slide-down">
              <div v-if="showParticipants" class="participants-dropdown" @click.stop>
                <div v-for="user in activeParticipants" :key="user.userId" class="participant-item">
                  <div class="participant-avatar">
                    <span>{{ getInitial(user.nickname) }}</span>
                  </div>
                  <span class="participant-name">{{ user.nickname }}</span>
                  <span v-if="user.userId === planData?.leaderId" class="leader-badge">리더</span>
                </div>
              </div>
            </Transition>
          </div>

          <button @click="toggleChatSidebar" class="btn btn-outline btn-sm">💬 채팅</button>
          <RouterLink :to="`/plan/${planData?.planId}/settlement`" class="btn btn-outline btn-sm"
            >정산하기</RouterLink
          >
          <button @click="openAiRecommendations" class="btn btn-primary btn-sm">AI 추천</button>

          <!-- Leader Menu Button - 오른쪽 끝에 배치 -->
          <div v-if="isLeader" class="relative">
            <button
              @click="toggleMenu"
              class="btn btn-ghost btn-sm p-2 h-auto min-h-0 rounded-lg hover:bg-gray-100 transition-colors"
            >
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
                <circle cx="12" cy="12" r="1"></circle>
                <circle cx="12" cy="5" r="1"></circle>
                <circle cx="12" cy="19" r="1"></circle>
              </svg>
            </button>

            <!-- Dropdown Menu -->
            <Transition name="slide-fade">
              <div v-if="showMenu" class="dropdown-menu" @click.stop>
                <button @click.stop="openEditModal" class="dropdown-item">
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
                    <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path>
                  </svg>
                  <span>수정</span>
                </button>
                <div class="dropdown-divider"></div>
                <button @click.stop="openDeleteModal" class="dropdown-item dropdown-item-danger">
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
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path
                      d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"
                    ></path>
                  </svg>
                  <span>삭제</span>
                </button>
              </div>
            </Transition>
          </div>
        </div>
      </div>
    </header>

    <div class="plan-container">
      <!-- Left Sidebar: Schedule -->
      <div class="plan-sidebar">
        <div class="day-selector">
          <button
            v-for="day in planDays"
            :key="day.id"
            @click="handleDaySelect(day.id)"
            class="day-tab"
            :class="{ active: selectedDayId === day.id }"
          >
            <div class="day-number">{{ day.dayNumber }}일차</div>
            <div class="day-date">{{ day.date }}</div>
          </button>
        </div>

        <div class="schedule-list">
          <!-- Real Schedule Items -->
          <div
            v-for="item in scheduleItems"
            :key="item.id"
            class="schedule-item"
          >
            <!-- Timeline Dot -->
            <div class="schedule-time-dot"></div>

            <div class="schedule-content-wrapper">
              <!-- Time Selection -->
              <!-- Native Time Select -->
              <div class="mb-2 pl-1" style="margin-bottom: 7px; margin-top: 10px;">
                <select
                  v-model="item.time"
                  @change="updateTime(item.id, item.time)"
                  class="time-select"
                >
                  <option v-for="time in timeOptions" :key="time" :value="time">
                    {{ time }}
                  </option>
                </select>
              </div>

              <div class="schedule-card relative">
                <!-- 편집 중 배지 (다른 사람이 메모를 편집 중일 때만) -->
                <div v-if="isEditingByOther(item.id)" class="editing-badge">
                  <div class="avatar-badge">
                    <span class="avatar-initial">
                      {{ getInitial(editingUsers[item.id].username) }}
                    </span>
                    <div class="edit-pulse"></div>
                  </div>
                  <span class="editing-label"
                    >{{ editingUsers[item.id].username }}님이 메모 편집 중</span
                  >
                </div>

                <!-- 장소 제목 + 변경/삭제 버튼 -->
                <div class="flex items-start justify-between mb-1">
                  <div class="flex items-center gap-2 flex-1 min-w-0 mr-2">
                    <div
                      class="attraction-title cursor-pointer hover:text-primary transition-colors truncate"
                      @click="focusOnLocation(item)"
                      :title="item.attractionTitle"
                    >
                      {{ item.attractionTitle || '장소 정보 없음' }}
                    </div>
                    <button
                      @click.stop="openKakaoMap(item)"
                      class="kakaomap-btn"
                      title="카카오맵에서 보기"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        width="14"
                        height="14"
                      >
                        <path
                          d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"
                        />
                      </svg>
                    </button>
                  </div>

                  <div class="flex gap-2">
                    <button
                      @click="openChangeLocationModal(item)"
                      class="location-change-btn"
                      title="장소 변경"
                    >
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                        />
                      </svg>
                    </button>
                    <button
                      @click="handleDeleteAttraction(item.id)"
                      class="delete-attraction-btn"
                      title="삭제"
                    >
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  </div>
                </div>

                <p v-if="item.addr1" class="attraction-address">{{ item.addr1 }}</p>

                <!-- 메모 입력 영역 (자동 높이 조절) -->
                <div class="relative w-full mt-3">
                  <textarea
                    :ref="`textarea-${item.id}`"
                    v-model="item.content"
                    @focus="onFocus(item.id)"
                    @input="handleTextareaInput(item.id, $event)"
                    @blur="onBlur(item.id)"
                    :disabled="isEditingByOther(item.id)"
                    placeholder="메모를 입력하세요..."
                    class="textarea w-full resize-none"
                    :class="{
                      'textarea-editing-me': isEditingByMe(item.id),
                      'textarea-locked': isEditingByOther(item.id),
                    }"
                    :style="{ minHeight: '60px' }"
                  ></textarea>
                </div>
              </div>
            </div>
          </div>

          <!-- Add Button (Modern Design) -->
          <div class="schedule-item">
            <button class="add-schedule-btn" @click="openAddModal">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 4v16m8-8H4"
                />
              </svg>
              <span>일정 추가하기</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Right: Map -->
      <div class="plan-map relative w-full h-full">
        <div id="map" class="w-full h-full"></div>

        <!-- Map Controls (Optional) -->
        <!-- Map Controls (Removed custom buttons to use native Kakao controls) -->
      </div>

      <!-- Add Attraction Modal -->
      <AddAttractionModal
        :show="showAddModal"
        :planDayId="selectedDayId"
        @close="showAddModal = false"
        @add="handleAddAttractionFromModal"
      />

      <!-- Change Location Modal -->
      <ChangeLocationModal
        :show="showChangeLocationModal"
        @close="closeChangeLocationModal"
        @change="handleLocationChange"
      />

      <!-- AI Recommendations Modal -->
      <AiRecommendationsModal
        :show="showAiModal"
        :planId="planData?.planId"
        :planDayId="selectedDayId"
        :planDays="planDays"
        @close="showAiModal = false"
        @added="handleAiRecommendationsAdded"
      />

      <!-- Chat Sidebar -->
      <Transition name="slide-left">
        <div v-if="showChatSidebar" class="chat-sidebar">
          <div class="chat-header">
            <h3 class="font-bold text-lg">채팅</h3>
            <button @click="toggleChatSidebar" class="btn btn-ghost btn-sm p-2 h-auto min-h-0">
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

          <div class="chat-messages" ref="chatMessagesContainer" @scroll="handleScroll">
            <template v-for="(message, index) in chatMessages" :key="message.id">
              <div
                v-if="index === 0 || isNewDay(message.fullDate, chatMessages[index - 1].fullDate)"
                class="chat-date-separator"
              >
                <span>{{ formatDate(message.fullDate) }}</span>
              </div>

              <!-- System Message (ENTER/LEAVE) -->
              <div v-if="['ENTER', 'LEAVE'].includes(message.type)" class="system-message">
                <span
                  >{{ message.name }}님이
                  {{ message.type === 'ENTER' ? '입장' : '퇴장' }}했습니다</span
                >
              </div>

              <!-- User Message -->
              <div
                v-else
                class="chat-message"
                :class="{
                  'my-message': message.userId === authStore.user?.userId,
                  'same-group': !shouldShowGroupHeader(index),
                }"
              >
                <div class="chat-message-content">
                  <!-- Nickname Header: Show only for first message in group (and not my message) -->
                  <div
                    class="chat-message-header"
                    v-if="message.userId !== authStore.user?.userId && shouldShowGroupHeader(index)"
                  >
                    <span class="chat-message-name">{{ message.name }}</span>
                  </div>

                  <div class="chat-bubble-container">
                    <!-- My Time: Show only on the last message of the group -->
                    <span
                      class="chat-message-time"
                      v-if="message.userId === authStore.user?.userId && shouldShowTime(index)"
                      >{{ message.time }}</span
                    >

                    <div class="chat-message-text">{{ message.text }}</div>

                    <!-- Other Time: Show only on the last message of the group -->
                    <span
                      class="chat-message-time"
                      v-if="message.userId !== authStore.user?.userId && shouldShowTime(index)"
                      >{{ message.time }}</span
                    >
                  </div>
                </div>
              </div>
            </template>
          </div>

          <!-- Scroll to Bottom Button -->
          <button
            v-if="showScrollBottomBtn"
            @click="scrollToBottom"
            class="scroll-bottom-btn scroll-bottom-btn-visible"
          >
            <span style="font-size: 14px; margin-right: 4px">↓</span>
            최근 메시지로 돌아가기
          </button>

          <div class="chat-input-container">
            <input
              v-model="newMessage"
              @keyup.enter="handleSendMessage"
              type="text"
              placeholder="메시지를 입력하세요..."
              class="chat-input"
            />
            <button @click="handleSendMessage" class="chat-send-btn" :disabled="!newMessage.trim()">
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
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </button>
          </div>
        </div>
      </Transition>
    </div>
  </div>

  <!-- Edit Plan Modal -->
  <Teleport to="body">
    <div
      v-if="showEditModal"
      style="
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background-color: rgba(0, 0, 0, 0.6);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        backdrop-filter: blur(4px);
      "
      @click="closeEditModal"
    >
      <div
        style="
          background-color: white;
          border-radius: 24px;
          padding: 48px 56px;
          min-width: 650px;
          max-width: 750px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
        "
        @click.stop
      >
        <h2 style="font-size: 28px; font-weight: 700; margin-bottom: 40px; color: #1a1a1a">
          일정 수정
        </h2>

        <div style="margin-bottom: 32px">
          <label
            style="
              display: block;
              font-size: 15px;
              font-weight: 600;
              color: #4a5568;
              margin-bottom: 12px;
            "
            >여행 제목</label
          >
          <input
            v-model="editForm.title"
            type="text"
            placeholder="예: 제주도 우정 여행"
            style="
              width: 100%;
              padding: 16px 20px;
              font-size: 16px;
              border: 2px solid #e2e8f0;
              border-radius: 12px;
              outline: none;
              transition: all 0.2s;
            "
            @focus="handleInputFocus"
            @blur="handleInputBlur"
          />
        </div>



        <div style="margin-bottom: 32px">
          <label
            style="
              display: block;
              font-size: 15px;
              font-weight: 600;
              color: #4a5568;
              margin-bottom: 12px;
            "
            >예산 (선택)</label
          >
          <input
            v-model.number="editForm.budget"
            type="number"
            placeholder="예: 500000"
            min="0"
            style="
              width: 100%;
              padding: 16px 20px;
              font-size: 16px;
              border: 2px solid #e2e8f0;
              border-radius: 12px;
              outline: none;
              transition: all 0.2s;
            "
            @focus="handleInputFocus"
            @blur="handleInputBlur"
          />
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 12px; margin-top: 48px">
          <button
            @click="closeEditModal"
            style="
              padding: 14px 32px;
              font-size: 15px;
              font-weight: 600;
              color: #64748b;
              background: #f1f5f9;
              border: none;
              border-radius: 10px;
              cursor: pointer;
              transition: all 0.2s;
            "
            @mouseover="$event.target.style.backgroundColor = '#e2e8f0'"
            @mouseout="$event.target.style.backgroundColor = '#f1f5f9'"
          >
            취소
          </button>
          <button
            @click="handleUpdate"
            :disabled="isUpdating"
            style="
              padding: 14px 32px;
              font-size: 15px;
              font-weight: 600;
              color: white;
              background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
              border: none;
              border-radius: 10px;
              cursor: pointer;
              transition: all 0.2s;
              box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
            "
            @mouseover="
              $event.target.style.transform = 'translateY(-1px)';
              $event.target.style.boxShadow = '0 6px 16px rgba(59, 130, 246, 0.4)';
            "
            @mouseout="
              $event.target.style.transform = 'translateY(0)';
              $event.target.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.3)';
            "
          >
            {{ isUpdating ? '수정 중...' : '수정 완료' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>

  <!-- Delete Confirmation Modal -->
  <Teleport to="body">
    <div
      v-if="showDeleteModal"
      style="
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background-color: rgba(0, 0, 0, 0.6);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        backdrop-filter: blur(4px);
      "
      @click="closeDeleteModal"
    >
      <div
        style="
          background-color: white;
          border-radius: 24px;
          padding: 48px 56px;
          min-width: 550px;
          max-width: 650px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
        "
        @click.stop
      >
        <div style="text-align: center; margin-bottom: 32px">
          <div
            style="
              width: 64px;
              height: 64px;
              background: #fee2e2;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              margin: 0 auto 20px;
            "
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#dc2626"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M3 6h18"></path>
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
            </svg>
          </div>
          <h2 style="font-size: 26px; font-weight: 700; color: #dc2626; margin-bottom: 12px">
            일정 삭제
          </h2>
          <p style="font-size: 16px; color: #64748b; line-height: 1.6">
            정말로 이 일정을 삭제하시겠습니까?<br />이 작업은 되돌릴 수 없습니다.
          </p>
        </div>

        <div style="display: flex; gap: 12px; margin-top: 40px">
          <button
            @click="closeDeleteModal"
            style="
              flex: 1;
              padding: 14px 24px;
              font-size: 15px;
              font-weight: 600;
              color: #64748b;
              background: #f1f5f9;
              border: none;
              border-radius: 10px;
              cursor: pointer;
              transition: all 0.2s;
            "
            @mouseover="$event.target.style.backgroundColor = '#e2e8f0'"
            @mouseout="$event.target.style.backgroundColor = '#f1f5f9'"
          >
            취소
          </button>
          <button
            @click="handleDelete"
            style="
              flex: 1;
              padding: 14px 24px;
              font-size: 15px;
              font-weight: 600;
              color: white;
              background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);
              border: none;
              border-radius: 10px;
              cursor: pointer;
              transition: all 0.2s;
              box-shadow: 0 4px 12px rgba(220, 38, 38, 0.3);
            "
            @mouseover="
              $event.target.style.transform = 'translateY(-1px)';
              $event.target.style.boxShadow = '0 6px 16px rgba(220, 38, 38, 0.4)';
            "
            @mouseout="
              $event.target.style.transform = 'translateY(0)';
              $event.target.style.boxShadow = '0 4px 12px rgba(220, 38, 38, 0.3)';
            "
          >
            삭제하기
          </button>
        </div>
      </div>
    </div>
  </Teleport>

  <!-- Toast Notification -->
  <Teleport to="body">
    <Transition name="toast-fade">
      <div
        v-if="showToast"
        style="
          position: fixed;
          bottom: 24px;
          left: 50%;
          transform: translateX(-50%);
          background-color: rgba(30, 41, 59, 0.9);
          color: white;
          padding: 12px 24px;
          border-radius: 9999px;
          font-size: 14px;
          font-weight: 500;
          z-index: 10000;
          box-shadow:
            0 4px 6px -1px rgba(0, 0, 0, 0.1),
            0 2px 4px -1px rgba(0, 0, 0, 0.06);
          display: flex;
          align-items: center;
          gap: 8px;
        "
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#4ade80"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        <span>{{ toastMessage }}</span>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, onMounted, computed, onUnmounted, nextTick, reactive } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { getPlan, updatePlan, deletePlan } from '@/api/plan'
import { loadKakaoSDK } from '@/api/kakao'
// import { searchAttractionsByName } from '@/api/attraction' - Removed unused import
import AddAttractionModal from '@/components/AddAttractionModal.vue'
import ChangeLocationModal from '@/components/ChangeLocationModal.vue'
import AiRecommendationsModal from '@/components/AiRecommendationsModal.vue'
import { useAuthStore } from '@/stores/auth'
import { debounce } from 'lodash-es'
import {
  connectWebSocket,
  subscribeToChatRoom,
  sendMessage,
  disconnectWebSocket,
  getChatHistory,
} from '@/api/chat'
import {
  connectScheduleWebSocket,
  subscribeToSchedule,
  addAttraction,
  disconnectScheduleWebSocket,
  getStompClient,
} from '@/api/schedule'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const planData = ref(null)
const isLoading = ref(false)
const showEditModal = ref(false)
const showDeleteModal = ref(false)
const showAddModal = ref(false)
const showChangeLocationModal = ref(false)
const showAiModal = ref(false) // AI 추천 모달
const showMenu = ref(false)
const showParticipants = ref(false)
const isUpdating = ref(false)
const showChatSidebar = ref(false)
const newMessage = ref('')
const chatMessagesContainer = ref(null)
const chatSubscription = ref(null)

// Toast State
const showToast = ref(false)
const toastMessage = ref('')

// Chat messages - 실제 메시지는 WebSocket으로 받아옴
const chatMessages = ref([])
const historyCursorId = ref(null)
const historyCursorTimestamp = ref(null)
const hasHistoryNext = ref(false)
const isLoadingHistory = ref(false) // 중복 요청 방지
const showScrollBottomBtn = ref(false)

// 채팅 히스토리 로드
const loadChatHistory = async (isInitial = false) => {
  const planId = route.params.planId
  if (!planId) return
  if (isLoadingHistory.value) return

  try {
    isLoadingHistory.value = true

    // 현재 스크롤 위치 저장 (무한 스크롤 시)
    const container = chatMessagesContainer.value
    const previousHeight = container ? container.scrollHeight : 0

    const response = await getChatHistory(
      Number(planId),
      historyCursorId.value,
      historyCursorTimestamp.value,
    )
    console.log('Chat History:', response)

    const historyMessages = response.content.map((msg) => {
      const timestamp = new Date(msg.timestamp)
      const hours = timestamp.getHours().toString().padStart(2, '0')
      const minutes = timestamp.getMinutes().toString().padStart(2, '0')
      return {
        id: msg.id,
        userId: msg.userId,
        type: msg.type, // type 추가
        name: msg.sender,
        avatarColor: getRandomColor(),
        text: msg.content,
        time: `${hours}:${minutes}`,
        fullDate: timestamp, // 날짜 구분선용
      }
    })

    if (historyMessages.length > 0) {
      // 과거 메시지를 앞에 추가
      chatMessages.value = [...historyMessages.reverse(), ...chatMessages.value]

      // 스크롤 위치 복원
      nextTick(() => {
        if (container) {
          if (isInitial) {
            // 처음 로드할 때는 맨 아래로
            container.scrollTop = container.scrollHeight
          } else {
            // 무한 스크롤일 때는 이전 위치 유지
            // (새로 추가된 높이만큼 스크롤을 내려줘야 사용자가 보던 위치 유지)
            const newHeight = container.scrollHeight
            container.scrollTop = newHeight - previousHeight
          }
        }
      })
    }

    hasHistoryNext.value = response.hasNext
    if (response.nextCursor) {
      historyCursorId.value = response.nextCursor.id
      historyCursorTimestamp.value = response.nextCursor.timestamp
    } else {
      historyCursorId.value = null
      historyCursorTimestamp.value = null
    }
  } catch (error) {
    console.error('채팅 히스토리 로드 실패:', error)
  } finally {
    isLoadingHistory.value = false
  }
}

// 스크롤 핸들러
const handleScroll = async (e) => {
  const container = e.target
  if (!container) return

  // 무한 스크롤 로직
  if (container.scrollTop === 0 && hasHistoryNext.value && !isLoadingHistory.value) {
    await loadChatHistory(false)
  }

  // 맨 아래 감지 로직 (버튼 표시 여부)
  // 여유분 50px 정도 둠
  const isAtBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 50
  showScrollBottomBtn.value = !isAtBottom
}

const scrollToBottom = () => {
  nextTick(() => {
    if (chatMessagesContainer.value) {
      chatMessagesContainer.value.scrollTop = chatMessagesContainer.value.scrollHeight
    }
    showScrollBottomBtn.value = false
  })
}

const shouldShowGroupHeader = (index) => {
  if (index === 0) return true

  const curr = chatMessages.value[index]
  const prev = chatMessages.value[index - 1]

  // 날짜가 다르면 헤더 표시 (이미 날짜 구분선이 있지만 로직상 분리)
  if (isNewDay(curr.fullDate, prev.fullDate)) return true

  // 시스템 메시지면 (또는 이전이 시스템 메시지면) 그룹화 안 함 -> 헤더(라고 하긴 좀 그렇지만) 분리
  if (curr.type !== 'MESSAGE' || prev.type !== 'MESSAGE') return true

  // 보낸 사람이 다르거나 시간이 다르면 헤더 표시
  if (curr.userId !== prev.userId || curr.time !== prev.time) return true

  return false
}

const shouldShowTime = (index) => {
  // 마지막 메시지면 시간 표시
  if (index === chatMessages.value.length - 1) return true

  const curr = chatMessages.value[index]
  const next = chatMessages.value[index + 1]

  // 다음 메시지와의 날짜가 다르면 시간 표시
  if (next.fullDate && isNewDay(next.fullDate, curr.fullDate)) return true

  // 다음 메시지가 시스템 메시지면 시간 표시
  if (next.type !== 'MESSAGE') return true

  // 다음 메시지의 보낸 사람이 다르거나 시간이 다르면 시간 표시
  if (next.userId !== curr.userId || next.time !== curr.time) return true

  return false
}

const isNewDay = (currentDate, prevDate) => {
  if (!prevDate) return true
  const current = new Date(currentDate)
  const prev = new Date(prevDate)

  return (
    current.getFullYear() !== prev.getFullYear() ||
    current.getMonth() !== prev.getMonth() ||
    current.getDate() !== prev.getDate()
  )
}

const formatDate = (date) => {
  if (!date) return ''
  const d = new Date(date)
  const year = d.getFullYear()
  const month = d.getMonth() + 1
  const day = d.getDate()
  const weekDay = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()]
  return `${year}년 ${month}월 ${day}일 ${weekDay}요일`
}

// Schedule data
const planDays = ref([])
const selectedDayId = ref(null)
const scheduleItems = ref([])
const scheduleSubscription = ref(null)

// Collaborative editing state
const editingUsers = reactive({}) // { attractionId: { userId, username } }
const currentUserId = computed(() => {
  if (!authStore.user) return null
  return authStore.user.id || authStore.user.userId
})

// Change location modal state (removed duplicate - already declared above)
const selectedAttractionForChange = ref(null)

const editForm = ref({
  title: '',
  startDate: '',
  endDate: '',
})

// 30분 단위 시간 옵션 생성
const timeOptions = computed(() => {
  const options = []
  for (let hour = 0; hour < 24; hour++) {
    for (let minute of ['00', '30']) {
      const time = `${String(hour).padStart(2, '0')}:${minute}`
      options.push(time)
    }
  }
  return options
})

// Check if current user is the leader
const isLeader = computed(() => {
  if (!planData.value || !authStore.user) return false
  return planData.value.leaderId === authStore.user.userId
})

// Active participants (excluding deleted users)
const activeParticipants = computed(() => {
  if (!planData.value?.users) return []
  return planData.value.users.filter((user) => !user.isDeleted)
})

// Active participants count
const activeParticipantsCount = computed(() => {
  return activeParticipants.value.length
})

// Toggle participants dropdown
const toggleParticipants = () => {
  showParticipants.value = !showParticipants.value
}

// 일정 상세 정보 가져오기
const fetchPlanDetail = async () => {
  const planId = route.params.planId
  if (!planId) {
    console.error('Plan ID가 없습니다.')
    return
  }

  try {
    if (!planData.value) {
      isLoading.value = true
    }
    const result = await getPlan(planId)
    console.log('Plan detail result:', result)
    planData.value = result

    // 백엔드에서 받은 전체 일정 데이터 처리 (Nested Data)
    if (result.days) {
      planDays.value = result.days.map((d) => ({
        id: d.planDayId,
        dayNumber: d.day || d.dayNumber || result.days.indexOf(d) + 1, // Fallback safety
        date: d.date.substring(5),
      }))

      result.days.forEach((d) => {
        allSchedules.value[d.planDayId] = d.attractions || []
      })

      // 첫 날짜 자동 선택
      if (!selectedDayId.value && planDays.value.length > 0) {
        handleDaySelect(planDays.value[0].id)
      }

      // 지도 업데이트 (지연 호출 - AI 추천 추가 후는 더 긴 지연)
      if (map) {
        setTimeout(() => drawFullRoute(), 500)
      }
    }

    console.log('Plan detail data:', planData.value)
  } catch (error) {
    console.error('일정 상세 조회 실패:', error)
    alert('일정 정보를 불러오는데 실패했습니다.')
  } finally {
    isLoading.value = false
  }
}

// Format budget with commas
const formatBudget = (amount) => {
  if (!amount) return '0'
  return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

// Copy invitation code to clipboard
const copyInvitationCode = () => {
  if (!planData.value?.code) return

  navigator.clipboard
    .writeText(planData.value.code)
    .then(() => {
      toastMessage.value = '초대코드가 복사되었습니다!'
      showToast.value = true

      // 2초 후 토스트 숨기기
      setTimeout(() => {
        showToast.value = false
      }, 2000)
    })
    .catch((err) => {
      console.error('클립보드 복사 실패:', err)
      alert('복사에 실패했습니다.')
    })
}

// Menu Logic
const toggleMenu = (e) => {
  e.stopPropagation()
  showMenu.value = !showMenu.value
}

const closeMenu = () => {
  showMenu.value = false
}

// Click outside to close menu and participants dropdown
const handleClickOutside = () => {
  if (showMenu.value) {
    closeMenu()
  }
  if (showParticipants.value) {
    showParticipants.value = false
  }
}

// Edit Modal Logic
const openEditModal = () => {
  console.log('openEditModal called')
  console.log('planData:', planData.value)
  if (!planData.value) return
  editForm.value = {
    title: planData.value.title,
    startDate: planData.value.startDate,
    endDate: planData.value.endDate,
    budget: planData.value.budget || null,
  }
  showEditModal.value = true
  console.log('showEditModal set to true')
  closeMenu()
}

// AI 추천 모달
const openAiRecommendations = () => {
  showAiModal.value = true
}

const handleAiRecommendationsAdded = () => {
  // AI 추천으로 장소 추가 완료
  console.log(' AI 추천 장소 추가 완료 - WebSocket 이벤트로 자동 업데이트됨')
  // WebSocket 이벤트가 자동으로 UI를 업데이트하므로 별도로 fetchPlanDetail을 호출하지 않음
}

const closeEditModal = () => {
  showEditModal.value = false
}

const handleUpdate = async () => {
  if (!editForm.value.title || !editForm.value.startDate || !editForm.value.endDate) {
    return
  }

  try {
    isUpdating.value = true
    const planId = route.params.planId

    await updatePlan(planId, {
      title: editForm.value.title,
      startDate: editForm.value.startDate,
      endDate: editForm.value.endDate,
      budget: editForm.value.budget || null,
    })

    // 성공 시 데이터 다시 로드
    await fetchPlanDetail()
    closeEditModal()
  } catch (error) {
    console.error('일정 수정 실패:', error)
    alert('일정 수정에 실패했습니다.')
  } finally {
    isUpdating.value = false
  }
}

// Delete Modal Logic
const openDeleteModal = () => {
  console.log('openDeleteModal called')
  showDeleteModal.value = true
  console.log('showDeleteModal set to true')
  closeMenu()
}

const closeDeleteModal = () => {
  showDeleteModal.value = false
}

const handleDelete = async () => {
  try {
    await deletePlan(planData.value.planId)
    closeDeleteModal()
    router.push('/schedules')
  } catch (error) {
    console.error('일정 삭제 실패:', error)
  }
}

// Chat Sidebar Logic
const toggleChatSidebar = () => {
  showChatSidebar.value = !showChatSidebar.value
  if (showChatSidebar.value) {
    nextTick(() => {
      scrollToBottom()
    })
  }
}

// WebSocket 채팅 연결 초기화
const initializeChatConnection = async () => {
  const planId = route.params.planId
  if (!planId) return

  try {
    // WebSocket 연결
    await connectWebSocket()
    console.log('WebSocket 연결 성공')

    // 채팅방 구독
    chatSubscription.value = subscribeToChatRoom(planId, handleMessageReceived)

    // 채팅 히스토리 로드 (초기 로드)
    await loadChatHistory(true)
  } catch (error) {
    console.error('채팅 연결 실패:', error)
    alert('채팅 연결에 실패했습니다.')
  }
}

// 메시지 수신 처리
const handleMessageReceived = async (message) => {
  console.log('메시지 수신:', message)

  // 모든 메시지 타입 처리 (MESSAGE, ENTER, LEAVE)
  const timestamp = new Date(message.timestamp)
  const hours = timestamp.getHours().toString().padStart(2, '0')
  const minutes = timestamp.getMinutes().toString().padStart(2, '0')

  // PLAN_UPDATE, PLAN_DELETE는 채팅 메시지로 보여주지 않고 로직만 처리
  if (message.type !== 'PLAN_UPDATE' && message.type !== 'PLAN_DELETE') {
    chatMessages.value.push({
      id: message.id,
      userId: message.userId ?? message.senderId,
      type: message.type, // type 추가
      name: message.sender,
      avatarColor: getRandomColor(),
      text: message.content,
      time: `${hours}:${minutes}`,
      fullDate: timestamp,
    })
  }

  // ENTER/LEAVE 메시지일 때 참여자 목록 업데이트
  if (message.type === 'ENTER' || message.type === 'LEAVE') {
    console.log('참여자 변경 감지, 일정 정보 다시 불러오기')
    await fetchPlanDetail()
  }

  if (message.type === 'PLAN_UPDATE') {
    console.log('일정 수정 감지, 정보 갱신')
    await fetchPlanDetail()
    // 채팅 메시지로도 추가되어 있으므로 따로 토스트는 안 띄워도 됨 (시스템 메시지로 처리됨)
  }

  if (message.type === 'PLAN_DELETE') {
    alert('여행 일정이 삭제되었습니다.')
    router.push('/schedules')
    return
  }

  // 자동 스크롤
  nextTick(() => {
    if (chatMessagesContainer.value) {
      chatMessagesContainer.value.scrollTop = chatMessagesContainer.value.scrollHeight
    }
  })
}

// 랜덤 아바타 색상 생성
const getRandomColor = () => {
  const colors = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#ec4899']
  return colors[Math.floor(Math.random() * colors.length)]
}

// 채팅 연결 정리
const cleanupChatConnection = () => {
  if (chatSubscription.value) {
    chatSubscription.value.unsubscribe()
    chatSubscription.value = null
  }

  disconnectWebSocket()
}

const handleSendMessage = async () => {
  if (!newMessage.value.trim()) return

  const planId = route.params.planId
  if (!planId) return

  // WebSocket으로 메시지 전송
  const success = sendMessage(Number(planId), newMessage.value)

  if (success) {
    newMessage.value = ''
  } else {
    alert('메시지 전송에 실패했습니다.')
  }
}

// ========== Schedule Functions ==========

// 특정 날짜의 일정 목록 가져오기
const fetchScheduleItems = async (planDayId) => {
  if (!planDayId) return

  // API 호출 없이 이미 로드된 데이터 사용
  scheduleItems.value = allSchedules.value[planDayId] || []
}

// 날짜 선택 핸들러
const handleDaySelect = async (dayId) => {
  selectedDayId.value = dayId
  await fetchScheduleItems(dayId)
}

// 장소 추가 모달 열기
const openAddModal = () => {
  console.log('openAddModal called')
  console.log('selectedDayId:', selectedDayId.value)
  console.log('planDays:', planDays.value)

  // 선택된 날짜가 없으면 첫 번째 날짜 자동 선택
  if (!selectedDayId.value && planDays.value && planDays.value.length > 0) {
    console.log('Auto-selecting first day:', planDays.value[0])
    selectedDayId.value = planDays.value[0].id
    fetchScheduleItems(selectedDayId.value)
  }

  if (!selectedDayId.value) {
    console.error('No day selected and no days available')
    alert('먼저 날짜를 선택해주세요.')
    return
  }

  console.log('Opening add modal for day:', selectedDayId.value)
  showAddModal.value = true
}

// WebSocket 일정 변경 이벤트 핸들러
const handleAttractionEvent = (event) => {
  console.log('Attraction event received:', event)

  // 유효한 일정 이벤트 타입만 처리 (채팅 메시지 등 필터링)
  const validTypes = ['ADD', 'UPDATE_TIME', 'UPDATE_CONTENT', 'DELETE', 'CHANGE_LOCATION']
  if (!validTypes.includes(event.type)) {
    console.log('Ignoring non-attraction event:', event.type)
    return
  }

  const planDayId = event.data?.planDayId || event.planDayId

  switch (event.type) {
    case 'ADD':
      // allSchedules 업데이트 (지도용)
      if (!allSchedules.value[planDayId]) {
        allSchedules.value[planDayId] = []
      }
      allSchedules.value[planDayId].push(event.data)
      allSchedules.value[planDayId].sort((a, b) => a.time.localeCompare(b.time))

      // 현재 선택된 날짜라면 scheduleItems도 업데이트
      if (planDayId === selectedDayId.value) {
        scheduleItems.value = allSchedules.value[planDayId]
      }

      // 지도 경로 다시 그리기
      setTimeout(() => drawFullRoute(), 100)
      break

    case 'UPDATE_TIME':
    case 'UPDATE_CONTENT':
      // allSchedules 업데이트
      if (allSchedules.value[planDayId]) {
        const allIndex = allSchedules.value[planDayId].findIndex(
          (item) => item.id === event.data.id,
        )
        if (allIndex !== -1) {
          allSchedules.value[planDayId][allIndex] = event.data
          if (event.type === 'UPDATE_TIME') {
            allSchedules.value[planDayId].sort((a, b) => a.time.localeCompare(b.time))
          }
        }
      }

      // 현재 선택된 날짜라면 scheduleItems도 업데이트
      if (planDayId === selectedDayId.value) {
        scheduleItems.value = allSchedules.value[planDayId]
      }

      // 지도 경로 다시 그리기
      setTimeout(() => drawFullRoute(), 100)
      break

    case 'CHANGE_LOCATION':
      // allSchedules 업데이트 (장소 정보 변경)
      if (allSchedules.value[planDayId]) {
        const allIndex = allSchedules.value[planDayId].findIndex(
          (item) => item.id === event.data.id,
        )
        if (allIndex !== -1) {
          allSchedules.value[planDayId][allIndex] = event.data
        }
      }

      // 현재 선택된 날짜라면 scheduleItems도 업데이트
      if (planDayId === selectedDayId.value) {
        scheduleItems.value = allSchedules.value[planDayId]
      }

      // 지도 경로 다시 그리기 (새 좌표로 업데이트)
      setTimeout(() => drawFullRoute(), 100)
      console.log(' 장소 변경 완료:', event.data)
      break

    case 'DELETE':
      // allSchedules에서 제거
      Object.keys(allSchedules.value).forEach((dayId) => {
        allSchedules.value[dayId] = allSchedules.value[dayId].filter(
          (item) => item.id !== event.deletedId,
        )
      })

      // 현재 선택된 날짜라면 scheduleItems도 업데이트
      if (allSchedules.value[selectedDayId.value]) {
        scheduleItems.value = allSchedules.value[selectedDayId.value]
      }

      // 지도 경로 다시 그리기
      setTimeout(() => drawFullRoute(), 100)
      break
  }
}

// 일정 WebSocket 연결 초기화
const initializeScheduleConnection = async () => {
  const planId = route.params.planId
  if (!planId) {
    console.warn(' planId is missing, skipping schedule connection')
    return
  }

  try {
    console.log(' Starting initializeScheduleConnection for planId:', planId)

    // 연결 시도 (이미 연결되어 있으면 기존 클라이언트 반환)
    console.log(' Calling connectScheduleWebSocket...')
    await connectScheduleWebSocket()
    console.log(' connectScheduleWebSocket completed')

    // 일반 일정 구독
    console.log(' Calling subscribeToSchedule...')
    scheduleSubscription.value = subscribeToSchedule(Number(planId), handleAttractionEvent)
    console.log(' subscribeToSchedule completed')

    // 편집 기능을 위한 클라이언트 직접 가져오기 (가장 확실한 방법)
    const client = getStompClient()
    console.log(' Collaborative Client:', client)
    console.log(' Collaborative Active:', client?.active)

    if (client?.active) {
      console.log(' Subscribing to editing and typing channels...')

      client.subscribe(`/sub/plan/${planId}/editing`, (message) => {
        const event = JSON.parse(message.body)
        console.log(' Editing event received:', event)

        switch (event.type) {
          case 'START':
            editingUsers[event.attractionId] = {
              userId: event.userId,
              username: event.username,
            }
            break
          case 'END':
          case 'EXPIRED': // Handle TTL expiration the same as explicit END
            delete editingUsers[event.attractionId]
            console.log(`🔓 Lock released for attraction ${event.attractionId} (${event.type})`)
            break
        }
      })

      client.subscribe(`/sub/plan/${planId}/typing`, (message) => {
        const event = JSON.parse(message.body)
        console.log(' Typing event received:', event)
        console.log(
          `🧐 Check: event.userId(${event.userId}) !== currentUserId(${currentUserId.value})`,
        )

        if (event.userId !== currentUserId.value) {
          const item = scheduleItems.value.find((i) => i.id === event.attractionId)
          if (item) {
            console.log(`📝 Updating content for attraction ${event.attractionId}`)
            item.content = event.content
          } else {
            console.warn(`⚠️ Item not found for attraction ${event.attractionId}`)
          }
        } else {
          console.log(' Ignoring own typing event')
        }
      })
      console.log(' Collaborative channels subscribed!')
    } else {
      console.error(' Client is not active! Cannot subscribe to collaborative channels')
    }

    console.log(' Schedule WebSocket 구독 완료')
  } catch (error) {
    console.error(' Schedule WebSocket 연결 실패:', error)
    console.error('Error stack:', error.stack)
  }
}
// 일정 WebSocket 연결 정리
const cleanupScheduleConnection = () => {
  if (scheduleSubscription.value) {
    scheduleSubscription.value.unsubscribe()
    scheduleSubscription.value = null
  }
  disconnectScheduleWebSocket()
}

// ========== Add Attraction Modal Functions ==========

// 장소 추가/변경 (모달에서 호출)
const handleAddAttractionFromModal = (attractionData) => {
  const planId = route.params.planId
  if (!planId) {
    console.error('Plan ID가 없습니다.')
    return
  }

  // 변경 모드인지 확인
  if (selectedAttractionForChange.value) {
    console.log('Changing attraction location:', attractionData)
    changeAttractionLocation(selectedAttractionForChange.value.id, attractionData)
    selectedAttractionForChange.value = null
  } else {
    // 추가 모드 - 30개 제한 확인
    console.log('Adding attraction:', attractionData)

    // 현재 선택된 날짜의 관광지 개수 확인
    const currentDayAttractions = allSchedules.value[selectedDayId.value] || []
    if (currentDayAttractions.length >= 30) {
      alert('하루에 최대 30개의 관광지만 등록할 수 있습니다.')
      return
    }

    try {
      const success = addAttraction(Number(planId), attractionData)
      if (success) {
        showAddModal.value = false
        console.log(' 장소 추가 메시지 전송 완료')
        // WebSocket 이벤트로 실시간 업데이트됨
      } else {
        console.error(' WebSocket 연결 안 됨')
        alert('WebSocket이 연결되지 않았습니다. 페이지를 새로고침해주세요.')
      }
    } catch (error) {
      console.error(' 장소 추가 실패:', error)
      alert('장소 추가에 실패했습니다.')
    }
  }

  showAddModal.value = false
}


// Input Focus/Blur Handlers
const handleInputFocus = (event) => {
  event.target.style.borderColor = '#3b82f6'
  event.target.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.1)'
}

const handleInputBlur = (event) => {
  event.target.style.borderColor = '#e2e8f0'
  event.target.style.boxShadow = 'none'
}

// Open Kakao Map
const openKakaoMap = (item) => {
  // 주소(addr1)가 있으면 주소로 검색, 없으면 장소명으로 검색
  const query = item.addr1 || item.attractionTitle
  if (query) {
    window.open(`https://map.kakao.com/link/search/${query}`, '_blank')
  }
}

// ========== Map & Route Logic ==========
let map = null
let markers = []
let polylines = []
const allSchedules = ref({}) // { planDayId: [attractions] }

// 지도 초기화
const initMap = async () => {
  console.log(' initMap 시작')
  try {
    console.log(' Kakao SDK 로딩 중...')
    await loadKakaoSDK()
    console.log(' Kakao SDK 로드 완료')

    const container = document.getElementById('map')
    console.log(' Map container:', container)

    if (!container) {
      console.error(' Map container not found. DOM may not be ready yet.')
      return
    }

    const options = {
      center: new window.kakao.maps.LatLng(36.2683, 127.6358), // 한국 중심 (초기값)
      level: 13,
      draggable: true, // 마우스 드래그 활성화
      scrollwheel: true, // 마우스 휠 줌 활성화
    }
    console.log(' Map options:', options)

    map = new window.kakao.maps.Map(container, options)

    // 지도 컨트롤 추가
    // 지도 컨트롤 추가
    const mapTypeControl = new window.kakao.maps.MapTypeControl()
    map.addControl(mapTypeControl, window.kakao.maps.ControlPosition.TOPRIGHT)

    const zoomControl = new window.kakao.maps.ZoomControl()
    map.addControl(zoomControl, window.kakao.maps.ControlPosition.RIGHT)

    console.log(' Map 객체 생성 완료:', map)

    // 지도 로드 후 전체 경로 그리기 시도
    if (Object.keys(allSchedules.value).length > 0) {
      console.log('🛣️ 경로 그리기 시작...')
      setTimeout(() => drawFullRoute(), 100)
    } else {
      console.log('ℹ️ 경로 데이터 없음 (allSchedules 비어있음)')
    }
  } catch (error) {
    console.error(' 지도 로드 실패:', error)
  }
}

// 전체 일정 로드 (더 이상 사용 안 함 - fetchPlanDetail에서 통합 로드)
const drawFullRoute = () => {
  try {
    console.log('🛣️ drawFullRoute 호출됨')
    console.log('📊 planDays:', planDays.value)
    console.log('📊 allSchedules:', allSchedules.value)

    if (!map) {
      console.error(' map 객체가 없음')
      return
    }

    // Kakao Maps API가 준비되지 않았으면 무시
    if (!window.kakao || !window.kakao.maps || !window.kakao.maps.Polyline) {
      console.warn(' Kakao Maps API 아직 로드 중')
      return
    }

    // 기존 오버레이 제거
    markers.forEach((m) => m.setMap(null))
    polylines.forEach((p) => p.setMap(null))
    markers = []
    polylines = []

    const bounds = new window.kakao.maps.LatLngBounds()
    let hasPoints = false
    let globalIndex = 1 // 전체 순서 번호

    // 날짜별 색상 팔레트
    const dayColors = [
      '#3b82f6', // blue-500
      '#ef4444', // red-500
      '#10b981', // green-500
      '#f59e0b', // amber-500
      '#8b5cf6', // violet-500
      '#ec4899', // pink-500
      '#06b6d4', // cyan-500
    ]

    const allPoints = [] // 전체 경로 포인트 (모든 날짜 연결)

    // 날짜 순서대로 경로 수집 및 마커 생성
    planDays.value.forEach((day, dayIndex) => {
      const items = allSchedules.value[day.id] || []
      console.log(`📅 Day ${day.dayNumber} (ID: ${day.id}):`, items.length, '개 장소')

      if (items.length === 0) return

      const dayColor = dayColors[dayIndex % dayColors.length]

      items.forEach((item, itemIndex) => {
        // 디버깅용 전체 데이터 로그
        if (itemIndex === 0)
          console.log(' 첫번째 아이템 데이터 구조:', JSON.stringify(item, null, 2))

        console.log(
          `  장소 [${itemIndex}]:`,
          item.attractionTitle,
          `(${item.latitude}, ${item.longitude})`,
          `주소: ${item.addr1}`,
        )

        if (
          item.latitude &&
          item.longitude &&
          !isNaN(Number(item.latitude)) &&
          !isNaN(Number(item.longitude))
        ) {
          const lat = Number(item.latitude)
          const lng = Number(item.longitude)
          const pos = new window.kakao.maps.LatLng(lat, lng)
          allPoints.push(pos) // 전체 경로에 추가
          bounds.extend(pos)
          hasPoints = true

          // 커스텀 마커 생성 (DOM 요소 직접 생성 방식으로 변경)
          const content = document.createElement('div')
          content.style.cssText = `
                    width: 32px;
                    height: 32px;
                    background: ${dayColor};
                    border: 3px solid white;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-weight: bold;
                    font-size: 14px;
                    box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                    cursor: pointer;
                `
          content.innerHTML = globalIndex

          const customOverlay = new window.kakao.maps.CustomOverlay({
            position: pos,
            content: content,
            yAnchor: 0.5,
            clickable: true, // 클릭 가능 설정
          })

          // 인포윈도우 생성
          const infowindow = new window.kakao.maps.InfoWindow({
            content: `<div style="padding:10px 14px;font-size:14px;min-width:180px;max-width:300px;">
                        <strong style="color:#3b82f6;">Day ${day.dayNumber} - #${globalIndex}</strong><br/>
                        <div style="margin-top:4px;font-size:15px;font-weight:500;">${item.attractionTitle || '장소 정보 없음'}</div>
                        ${item.addr1 ? `<div style="margin-top:2px;font-size:12px;color:#64748b;">${item.addr1}</div>` : ''}
                        <small style="color:#64748b;display:block;margin-top:4px;">${item.time || ''}</small>
                    </div>`,
            removable: true,
          })

          // DOM 요소에 직접 이벤트 리스너 추가 (가장 안정적)
          content.addEventListener('click', (e) => {
            e.stopPropagation() // 지도 클릭 이벤트 전파 방지
            console.log('마커 클릭:', item.attractionTitle)
            // 기존 인포윈도우 닫기
            if (activeInfoWindow) {
              activeInfoWindow.close()
              activeInfoWindow = null
            }
            // 지도 중심 이동 (setCenter 사용)
            map.setCenter(pos)
            // 줌 레벨 설정
            setTimeout(() => {
              map.setLevel(3)
            }, 100)
            // 인포윈도우 열기
            infowindow.setPosition(pos)
            infowindow.open(map)
            activeInfoWindow = infowindow
          })

          // 리스트 아이템 클릭 시 해당 위치로 이동 (재사용 가능한 함수)

          customOverlay.setMap(map)
          markers.push(customOverlay)

          globalIndex++
        }
      })
    })

    // 전체 경로를 하나의 선으로 연결
    if (allPoints.length > 0) {
      const polyline = new window.kakao.maps.Polyline({
        path: allPoints,
        strokeWeight: 4,
        strokeColor: '#3b82f6', // 전체 경로는 파란색
        strokeOpacity: 0.7,
        strokeStyle: 'solid',
      })
      try {
        polyline.setMap(map)
        polylines.push(polyline)
        console.log(`전체 경로 Polyline 생성 완료 (${allPoints.length}개 포인트)`)
      } catch {
        // Kakao Maps 내부 타이밍 이슈 - 무시해도 됨
        console.warn('Polyline 렌더링 지연됨 (지도는 정상 작동)')
      }
    }

    console.log('총 마커:', markers.length)

    if (hasPoints) {
      map.setBounds(bounds)
      console.log('지도 범위 조정 완료')
    } else {
      console.warn('좌표 데이터가 없어서 지도 범위를 조정할 수 없음')
    }
  } catch (error) {
    console.error('drawFullRoute 오류:', error)
    // Kakao Maps API 타이밍 문제는 무시
  }
}

// 지도 컨트롤러 함수 (native control 사용하므로 제거)
// const zoomIn = () => map && map.setLevel(map.getLevel() - 1)
// const zoomOut = () => map && map.setLevel(map.getLevel() + 1)

let activeInfoWindow = null // 현재 열려있는 인포윈도우 추적용

// 리스트 아이템 클릭 시 해당 위치로 이동
const focusOnLocation = (item) => {
  if (item.latitude && item.longitude && map) {
    const pos = new window.kakao.maps.LatLng(item.latitude, item.longitude)

    // 1. 기존 인포윈도우 닫기
    if (activeInfoWindow) {
      activeInfoWindow.close()
      activeInfoWindow = null
    }

    // 2. 즉시 이동 후 부드럽게 확대 (가장 안정적)
    map.setCenter(pos)
    map.setLevel(3, { animate: true })

    // 참고: 리스트 클릭 시에는 인포윈도우를 띄울 마커(CustomOverlay) 객체를 찾기 복잡하므로
    // 일단 이동만 시키거나, allSchedules 처리 시 마커 객체를 map에 저장해두었다면 찾아서 띄울 수 있음.
    // 현재 구조에서는 마커 객체를 쉽게 찾기 어려우므로 이동만 처리.
  }
}

// ===== Collaborative Editing Functions =====

// 이름 이니셜 추출
const getInitial = (name) => {
  return name ? name.charAt(0).toUpperCase() : '?'
}

// 내가 편집 중인지 확인
const isEditingByMe = (attractionId) => {
  return editingUsers[attractionId]?.userId === currentUserId.value
}

// 다른 사람이 편집 중인지 확인
const isEditingByOther = (attractionId) => {
  return editingUsers[attractionId] && editingUsers[attractionId].userId !== currentUserId.value
}

// 포커스 (편집 시작)
const onFocus = (attractionId) => {
  const client = getStompClient()
  console.log('onFocus called:', attractionId)
  console.log('Client active:', client?.active)

  if (isEditingByOther(attractionId)) {
    console.log('Already editing by other user')
    return
  }

  if (client?.active) {
    const path = `/pub/plan/${route.params.planId}/attraction/${attractionId}/focus`
    console.log('Sending focus message to:', path)

    client.publish({
      destination: path,
      body: '',
    })
  } else {
    console.error('WebSocket not connected!')
  }
}

// 타이핑 중 (디바운스 200ms)
const onTyping = debounce((attractionId, content) => {
  console.log(
    `onTyping triggered for attr:${attractionId}, content:${content?.substring(0, 10)}...`,
  )
  const client = getStompClient()
  if (client?.active) {
    const path = `/pub/plan/${route.params.planId}/attraction/${attractionId}/typing`
    console.log(`Sending typing message to: ${path}`)
    client.publish({
      destination: path,
      body: content || '',
    })
  } else {
    console.warn('Client not active during typing')
  }
}, 200)

// 블러 (편집 종료 + 저장)
const onBlur = (attractionId) => {
  const client = getStompClient()
  console.log('onBlur called:', attractionId)

  const item = scheduleItems.value.find((i) => i.id === attractionId)
  if (!item) return

  if (client?.active) {
    const path = `/pub/plan/${route.params.planId}/attraction/update-content`
    const payload = {
      id: attractionId,
      content: item.content || '',
    }
    client.publish({
      destination: path,
      body: JSON.stringify(payload),
    })
  }
}

// Textarea 자동 높이 조절 + 타이핑 이벤트
const handleTextareaInput = (attractionId, event) => {
  const textarea = event.target

  // 자동 높이 조절
  textarea.style.height = 'auto'
  textarea.style.height = textarea.scrollHeight + 'px'

  // 타이핑 이벤트 전송
  onTyping(attractionId, textarea.value)
}

// 시간 업데이트 (WebSocket 사용)
const updateTime = (attractionId, time) => {
  const client = getStompClient()
  if (client?.active) {
    const path = `/pub/plan/${route.params.planId}/attraction/update-time`
    const payload = {
      id: attractionId,
      newTime: time, // 백엔드 DTO에 맞춰 newTime으로 변경
    }
    client.publish({
      destination: path,
      body: JSON.stringify(payload),
    })
    console.log('시간 업데이트 전송:', attractionId, time)
  } else {
    console.warn('WebSocket not connected')
  }
}

// 장소 변경 모달 열기
const openChangeLocationModal = (item) => {
  selectedAttractionForChange.value = item
  showChangeLocationModal.value = true
}

// 장소 변경 모달 닫기
const closeChangeLocationModal = () => {
  showChangeLocationModal.value = false
  selectedAttractionForChange.value = null
}

// 장소 변경 핸들러
const handleLocationChange = (data) => {
  if (selectedAttractionForChange.value) {
    changeAttractionLocation(selectedAttractionForChange.value.id, data)
  }
  closeChangeLocationModal()
}

// 장소 변경 함수 (WebSocket 사용)
const changeAttractionLocation = (attractionId, newAttractionData) => {
  const client = getStompClient()
  if (client?.active) {
    const path = `/pub/plan/${route.params.planId}/attraction/${attractionId}/change-location`
    const payload = {
      id: attractionId,
      newAttractionId: newAttractionData.kakaoPlaceData.id,
      kakaoPlaceData: newAttractionData.kakaoPlaceData,
    }
    client.publish({
      destination: path,
      body: JSON.stringify(payload),
    })
    console.log('장소 변경 전송:', attractionId)
  } else {
    console.warn('WebSocket not connected')
    alert('WebSocket이 연결되지 않았습니다.')
  }
}

// 장소 삭제 핸들러
const handleDeleteAttraction = (attractionId) => {
  const client = getStompClient()
  if (client?.active) {
    const planId = route.params.planId
    const path = `/pub/plan/${planId}/attraction/delete`

    client.publish({
      destination: path,
      body: JSON.stringify(attractionId),
    })
    console.log('장소 삭제 전송:', attractionId)
  } else {
    console.warn('WebSocket not connected')
    alert('WebSocket이 연결되지 않았습니다.')
  }
}

onMounted(async () => {
  // 상세 정보 로드 (여기에 전체 일정 포함됨)
  await fetchPlanDetail()

  // planData가 설정되어 DOM이 렌더링될 때까지 대기
  await nextTick()

  // 지도 초기화 (DOM이 준비된 후)
  await initMap()

  // fetchPlanDays 호출 제거 (fetchPlanDetail에 포함됨)

  document.addEventListener('click', handleClickOutside)

  // 로그인한 사용자만 WebSocket 연결
  const token = localStorage.getItem('accessToken')
  if (token) {
    // 페이지 진입 시 자동으로 채팅방 구독
    await initializeChatConnection()

    // 일정 WebSocket 연결
    await initializeScheduleConnection()
  }
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
  // 채팅 연결 정리
  cleanupChatConnection()
  // 일정 연결 정리
  cleanupScheduleConnection()
})
</script>

<style scoped src="./PlanPage.css"></style>
