<template>
  <header class="global-sticky-top-banner" role="banner">
    <div class="banner-content">
      <span class="banner-badge">鼓楼医疗安全</span>
      <span class="banner-text">
        获取网站源码，请访问：
        <a
          href="https://github.com/softwarelink-net/26-nj-gl-bid"
          target="_blank"
          rel="noopener noreferrer"
          class="banner-link"
        >
          https://github.com/softwarelink-net/26-nj-gl-bid
        </a>
      </span>
    </div>
  </header>
</template>

<script setup lang="ts"></script>

<style scoped>
.global-sticky-top-banner {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  width: 100% !important;
  height: 40px !important;
  z-index: 9999 !important;
  background: linear-gradient(90deg, #991b1b 0%, #b91c1c 50%, #1e3a8a 100%);
  color: #fef2f2;
  font-size: 13px;
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.15);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
}
.banner-content {
  display: flex;
  align-items: center;
  gap: 8px;
}
.banner-badge {
  background: #f87171;
  color: #450a0a;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 4px;
  font-weight: 700;
}
.banner-link {
  color: #fecaca;
  text-decoration: underline;
  margin-left: 4px;
  transition: color 0.2s ease;
}
.banner-link:hover {
  color: #ffffff;
}
@media (max-width: 640px) {
  .banner-text {
    font-size: 11px;
    max-width: 70vw;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
