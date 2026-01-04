import SockJS from 'sockjs-client'
import { Client } from '@stomp/stompjs'
import axios from '@/api/axios'

const SOCKET_URL = `${import.meta.env.VITE_API_URL}/app/chat`

let stompClient = null // Client instance
let isConnected = false
let currentPlanId = null
let currentCallback = null
let currentSubscription = null

const getConnectHeaders = () => {
  const token = localStorage.getItem('accessToken')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

const safeUnsubscribe = () => {
  try {
    if (currentSubscription) currentSubscription.unsubscribe()
  } catch (e) {
    console.log(e)
  } finally {
    currentSubscription = null
  }
}

const resubscribeIfNeeded = () => {
  if (!stompClient || !isConnected) return
  if (!currentPlanId || typeof currentCallback !== 'function') return

  // reconnect되면서 subscription이 끊겼을 수 있으니 항상 정리 후 재구독
  safeUnsubscribe()

  currentSubscription = stompClient.subscribe(`/sub/chat/${currentPlanId}`, (message) => {
    try {
      const chatMessage = JSON.parse(message.body)
      currentCallback(chatMessage)
    } catch (error) {
      console.error('메시지 파싱 실패:', error)
    }
  })
}

/**
 * WebSocket 연결 초기화 (+ auto reconnect)
 * - 연결 끊기면 reconnectDelay 간격으로 자동 재연결
 * - 재연결 성공 시 마지막 planId로 자동 재구독
 */
export const connectWebSocket = () => {
  return new Promise((resolve, reject) => {
    try {
      // 이미 활성화된 클라이언트가 있으면 그대로 반환
      if (stompClient && stompClient.active) {
        console.log('Reusing existing active chat WebSocket')
        resolve(stompClient)
        return
      }

      // 기존 연결이 끊어져 있으면 정리
      if (stompClient) {
        console.log('Cleaning up inactive chat stompClient')
        try {
          stompClient.deactivate()
        } catch (e) {
          console.warn('Error deactivating old chat client:', e)
        }
        stompClient = null
      }

      console.log('Creating new chat WebSocket connection...')
      stompClient = new Client({
        webSocketFactory: () => new SockJS(SOCKET_URL),
        connectHeaders: getConnectHeaders(),

        // Auto reconnect delay (ms)
        reconnectDelay: 5000,

        // heartbeat (선택) - 서버/환경에 따라 조정
        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,

        // 디버그 끄기
        debug: () => { },

        onConnect: (frame) => {
          console.log('Chat WebSocket connected:', frame)
          isConnected = true

          // Auto resubscribe on reconnect
          resubscribeIfNeeded()

          resolve(stompClient)
        },

        onStompError: (frame) => {
          console.error('Chat STOMP error:', frame.headers?.message, frame.body)
          // STOMP 레벨 오류는 연결이 살아있을 수도 있으므로 connected 플래그는 유지/상황에 따라 조정
        },

        onWebSocketClose: (evt) => {
          console.warn('Chat WebSocket closed:', evt)
          isConnected = false
          // reconnectDelay가 설정되어 있으면 자동으로 다시 activate/재연결 시도함
        },

        onWebSocketError: (evt) => {
          console.error('Chat WebSocket error:', evt)
          // 여기서 reject를 해버리면, 이후 자동 재연결 흐름을 방해할 수 있어
          // 최초 연결 실패를 잡고 싶으면 activate 직후 타임아웃/상태 체크 방식이 더 안전함
        },
      })

      // 최신 토큰으로 연결 헤더 갱신(activate 전에 세팅)
      stompClient.connectHeaders = getConnectHeaders()

      stompClient.activate()
    } catch (error) {
      console.error('Chat WebSocket initialization failed:', error)
      reject(error)
    }
  })
}

/**
 * 특정 플랜의 채팅방 구독
 * - 연결된 상태면 즉시 구독
 * - 연결이 끊겼다 재연결되어도 onConnect에서 자동 재구독됨
 */
export const subscribeToChatRoom = (planId, callback) => {
  if (!stompClient || !isConnected) {
    // 연결 전이라도 "구독 의도"를 저장해 두면, 연결/재연결 시 자동 재구독 가능
    currentPlanId = planId
    currentCallback = callback
    console.warn('WebSocket이 아직 연결되지 않아 구독 정보를 저장해 둡니다.')
    return null
  }

  currentPlanId = planId
  currentCallback = callback

  resubscribeIfNeeded()
  return currentSubscription
}

/**
 * 채팅 메시지 전송
 */
export const sendChatMessage = (messageData) => {
  if (!stompClient || !isConnected) {
    console.error('WebSocket이 연결되지 않았습니다.')
    return false
  }

  try {
    stompClient.publish({
      destination: '/pub/chat/message',
      body: JSON.stringify(messageData),
    })
    return true
  } catch (error) {
    console.error('메시지 전송 실패:', error)
    return false
  }
}

/**
 * WebSocket 연결 해제 (자동 재연결도 중단)
 */
export const disconnectWebSocket = async () => {
  if (!stompClient) return

  try {
    safeUnsubscribe()
    currentPlanId = null
    currentCallback = null

    isConnected = false
    await stompClient.deactivate()
    console.log('WebSocket 연결 해제됨')
  } finally {
    stompClient = null
  }
}

/**
 * 연결 상태 확인
 */
export const isWebSocketConnected = () => {
  return isConnected
}

/**
 * 일반 채팅 메시지 전송
 * @param {number} planId - 플랜 ID
 * @param {string} content - 메시지 내용
 */
export const sendMessage = (planId, content) => {
  return sendChatMessage({
    planId,
    type: 'MESSAGE',
    content,
  })
}

/**
 * 채팅 히스토리 조회
 * @param {Number} planId
 * @param {String} cursorId
 * @param {String} cursorTimestamp
 * @param {Number} size
 */
export const getChatHistory = async (planId, cursorId, cursorTimestamp, size = 30) => {
  const params = { size }
  if (cursorId) params.cursorId = cursorId
  if (cursorTimestamp) params.cursorTimestamp = cursorTimestamp

  const res = await axios.get(`/api/v1/plans/${planId}/chat`, { params })
  return res.data
}
