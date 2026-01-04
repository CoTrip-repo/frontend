import SockJS from 'sockjs-client'
import { Client } from '@stomp/stompjs'
import { connectWebSocket, isWebSocketConnected } from './chat'

// Note: schedule.js shares the same WebSocket connection with chat.js
// 별도의 stompClient를 만들지 않고 chat.js의 연결을 재사용합니다

let scheduleStompClient = null  // chat.js의 client 참조를 저장
let currentPlanId = null
let currentAttractionCallback = null
let currentAttractionSubscription = null

const getConnectHeaders = () => {
    const token = localStorage.getItem('accessToken')
    return token ? { Authorization: `Bearer ${token}` } : {}
}

const safeUnsubscribeAttraction = () => {
    try {
        if (currentAttractionSubscription) currentAttractionSubscription.unsubscribe()
    } catch (e) {
        console.log(e)
    } finally {
        currentAttractionSubscription = null
    }
}

const resubscribeAttractionIfNeeded = () => {
    if (!scheduleStompClient || !scheduleStompClient.active) return
    if (!currentPlanId || typeof currentAttractionCallback !== 'function') return

    safeUnsubscribeAttraction()

    currentAttractionSubscription = scheduleStompClient.subscribe(
        `/sub/plan/${currentPlanId}/attraction`,
        (message) => {
            try {
                const event = JSON.parse(message.body)
                currentAttractionCallback(event)
            } catch (error) {
                console.error('일정 이벤트 파싱 실패:', error)
            }
        },
    )
}

/**
 * WebSocket 연결 초기화 (채팅과 공유)
 */
/**
 * WebSocket 연결 초기화 (chat.js의 연결을 재사용)
 */
export const connectScheduleWebSocket = async () => {
    console.log('connectScheduleWebSocket: Reusing chat.js WebSocket connection')

    // chat.js의 connectWebSocket을 호출하여 연결 확보
    const client = await connectWebSocket()

    // 참조 저장
    scheduleStompClient = client

    console.log('Schedule WebSocket ready. Client active:', client?.active)
    return client
}

/**
 * 일정 변경 구독
 */
export const subscribeToSchedule = (planId, callback) => {
    console.log('subscribeToSchedule called. client:', !!scheduleStompClient, 'active:', scheduleStompClient?.active)

    // scheduleStompClient만 체크
    if (!scheduleStompClient) {
        currentPlanId = planId
        currentAttractionCallback = callback
        console.warn('WebSocket not connected yet, saving subscription info')
        return { stompClient: null, subscription: null }
    }

    currentPlanId = planId
    currentAttractionCallback = callback

    resubscribeAttractionIfNeeded()

    // scheduleStompClient와 subscription 모두 반환
    console.log('Returning stompClient. active:', scheduleStompClient.active)
    return {
        stompClient: scheduleStompClient,
        subscription: currentAttractionSubscription,
        unsubscribe: () => safeUnsubscribeAttraction()
    }
}

/**
 * 장소 추가
 */
export const addAttraction = (planId, attractionData) => {
    if (!scheduleStompClient || !scheduleStompClient.active) {
        console.error('WebSocket이 연결되지 않았습니다.')
        return false
    }

    try {
        scheduleStompClient.publish({
            destination: `/pub/plan/${planId}/attraction/add`,
            body: JSON.stringify(attractionData),
        })
        return true
    } catch (error) {
        console.error('장소 추가 실패:', error)
        return false
    }
}

/**
 * 시간 수정
 */
export const updateAttractionTime = (planId, id, newTime) => {
    if (!scheduleStompClient || !scheduleStompClient.active) {
        console.error('WebSocket이 연결되지 않았습니다.')
        return false
    }

    try {
        scheduleStompClient.publish({
            destination: `/pub/plan/${planId}/attraction/update-time`,
            body: JSON.stringify({ id, newTime }),
        })
        return true
    } catch (error) {
        console.error('시간 수정 실패:', error)
        return false
    }
}

/**
 * 메모 수정
 */
export const updateAttractionContent = (planId, id, content) => {
    if (!scheduleStompClient || !scheduleStompClient.active) {
        console.error('WebSocket이 연결되지 않았습니다.')
        return false
    }

    try {
        scheduleStompClient.publish({
            destination: `/pub/plan/${planId}/attraction/update-content`,
            body: JSON.stringify({ id, content }),
        })
        return true
    } catch (error) {
        console.error('메모 수정 실패:', error)
        return false
    }
}

/**
 * 장소 삭제
 */
export const deleteAttraction = (planId, attractionId) => {
    if (!scheduleStompClient || !scheduleStompClient.active) {
        console.error('WebSocket이 연결되지 않았습니다.')
        return false
    }

    try {
        scheduleStompClient.publish({
            destination: `/pub/plan/${planId}/attraction/delete`,
            body: JSON.stringify(attractionId),
        })
        return true
    } catch (error) {
        console.error('장소 삭제 실패:', error)
        return false
    }
}

/**
 * WebSocket 연결 해제
 */
export const disconnectScheduleWebSocket = async () => {
    if (!scheduleStompClient) return

    try {
        safeUnsubscribeAttraction()
        currentPlanId = null
        currentAttractionCallback = null

        isConnected = false
        await stompClient.deactivate()
        console.log('Schedule WebSocket 연결 해제됨')
    } finally {
        scheduleStompClient = null
    }
}

/**
 * 연결 상태 확인
 */
export const isScheduleWebSocketConnected = () => {
    return isConnected
}

/**
 * Stomp Client 객체 직접 반환 (Refactoring for robustness)
 */
export const getStompClient = () => {
    console.log('getStompClient called. client:', scheduleStompClient)
    console.log('client.active:', scheduleStompClient?.active)
    return scheduleStompClient
}
