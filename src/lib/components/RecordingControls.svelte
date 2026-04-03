<script lang="ts">
  import { recording } from '$lib/stores/recording.svelte.js';

  let { tabId, url }: { tabId: number | null; url: string } = $props();
  let elapsed = $state(0);
  let timer: ReturnType<typeof setInterval> | null = null;

  $effect(() => {
    if (recording.recordingState === 'recording' && recording.startedAt) {
      elapsed = Math.floor((Date.now() - recording.startedAt) / 1000);
      timer = setInterval(() => {
        if (recording.startedAt) {
          elapsed = Math.floor((Date.now() - recording.startedAt) / 1000);
        }
      }, 1000);
      return () => {
        if (timer) clearInterval(timer);
      };
    }
    elapsed = 0;
  });

  function formatElapsed(s: number): string {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  }

  async function handleStart() {
    if (tabId !== null) {
      await recording.startRecording(tabId, url);
    }
  }

  async function handleStop() {
    await recording.stopRecording();
  }

  function handleNew() {
    recording.clear();
  }
</script>

<div class="controls">
  {#if recording.recordingState === 'idle' && recording.activeTimeline.length === 0}
    <button class="start-btn" onclick={handleStart} disabled={tabId === null}>
      <span class="rec-dot idle"></span>
      Start Recording
    </button>
  {:else if recording.recordingState === 'recording'}
    <div class="recording-info">
      <span class="rec-dot pulse"></span>
      <span class="elapsed">{formatElapsed(elapsed)}</span>
      <span class="event-count">{recording.activeTimeline.length} events</span>
    </div>
    <button class="stop-btn" onclick={handleStop}>Stop</button>
  {:else}
    <button class="new-btn" onclick={handleNew}>New Recording</button>
  {/if}
</div>

<style>
  .controls {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 0;
    border-bottom: 1px solid #2a2a4a;
    margin-bottom: 8px;
  }
  .rec-dot {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    margin-right: 6px;
    vertical-align: middle;
  }
  .rec-dot.idle { background: #e06060; }
  .rec-dot.pulse {
    background: #e06060;
    animation: pulse 1s ease-in-out infinite;
  }
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.3; }
  }
  .recording-info {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
  }
  .elapsed { color: #e06060; font-weight: 600; font-variant-numeric: tabular-nums; }
  .event-count { color: #888; font-size: 11px; }
  button {
    padding: 4px 14px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 12px;
    font-weight: 500;
    border: 1px solid;
  }
  .start-btn {
    background: #3a1a1a;
    color: #e06060;
    border-color: #5a2a2a;
  }
  .start-btn:hover { background: #4a2a2a; }
  .start-btn:disabled { opacity: 0.5; cursor: default; }
  .stop-btn {
    background: #3a1a1a;
    color: #e06060;
    border-color: #5a2a2a;
  }
  .stop-btn:hover { background: #4a2a2a; }
  .new-btn {
    background: #2a2a4a;
    color: #c0c0e0;
    border-color: #3a3a5a;
  }
  .new-btn:hover { background: #3a3a5a; }
</style>
