<template>
  <footer class="footer">
    <div class="container">
      <span class="logo" style="font-size: 1.2rem">CoTrip</span>
      <p class="text-sub text-sm mt-2">
        SSAFY 1학기 관통 프로젝트<br />
        Copyright © 2025 CoTrip. All rights reserved.
      </p>
    </div>
  </footer>
</template>

<script setup></script>

<style>
.footer {
  padding: 2.5rem 0; /* 상하 여백 */
  background-color: var(--bg-surface);
  border-top: 1px solid var(--border);
}

.footer .container {
  display: flex;
  flex-direction: column;
  align-items: flex-start; /* 왼쪽 정렬 */
  padding-left: 0.5rem; /* 왼쪽으로 여백 */
}

.footer .logo {
  margin-bottom: 0.5rem; /* 로고와 텍스트 사이 간격 */
}
</style>
