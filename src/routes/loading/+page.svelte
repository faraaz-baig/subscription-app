<script lang="ts">
  import { onMount } from "svelte";

  // ✅ Animated dollar amount
  let animatedTotal = 0;
  let targetTotal = 0;
  let animating = true;
  let doneSeen = false;
  let doneAt = 0;

  // ✅ Fake services for loader pills
  const fakeServices = [
    "Netflix Subscription",
    "Spotify Subscription",
    "Apple iCloud Subscription",
    "YouTube Premium Subscription",
    "Amazon Prime Subscription",
    "Disney+ Subscription",
    "Dropbox Subscription",
    "Adobe Creative Cloud",
    "Cloudflare Subscription"
  ];

  let visibleServices: string[] = [];

  function animateDollars() {
    const step = () => {
      if (!animating) return;
      const delta = targetTotal - animatedTotal;
      if (delta > 0) {
        animatedTotal += Math.max(15, delta * 0.07);
        animatedTotal = Math.min(animatedTotal, targetTotal);
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function revealServices() {
    let i = 0;
    const interval = setInterval(() => {
      const realRaw = sessionStorage.getItem("stream_services");
      const realServices: string[] = realRaw ? JSON.parse(realRaw) : [];
      const next =
        i < realServices.length ? realServices[i] : fakeServices[i] ?? null;
      if (next) {
        visibleServices = [...visibleServices, next];
        i++;
      } else {
        clearInterval(interval);
      }
    }, 400);
  }

  type Subscription = {
    service_name: string;
    amount: number | null;
    billing_cycle: "monthly" | "weekly" | "yearly" | "unknown";
  };

  function yearlyAmount(sub: Subscription) {
    if (!sub.amount) return 0;
    if (sub.billing_cycle === "monthly") return sub.amount * 12;
    if (sub.billing_cycle === "weekly") return sub.amount * 52;
    if (sub.billing_cycle === "yearly") return sub.amount;
    return 0;
  }

  onMount(() => {
    animateDollars();
    revealServices();

    const poll = setInterval(() => {
      const result = sessionStorage.getItem("subscriptions");
      if (result) {
        const subs: Subscription[] = JSON.parse(result);
        const total = subs.reduce((sum, s) => sum + yearlyAmount(s), 0);
        targetTotal = total;
      }
      const done = sessionStorage.getItem("stream_done");
      if (done === "true" && !doneSeen) {
        doneSeen = true;
        doneAt = Date.now();
      }
      if (doneSeen) {
        if (
          Math.round(animatedTotal) >= Math.round(targetTotal) ||
          Date.now() - doneAt > 2000
        ) {
          clearInterval(poll);
          animating = false;
          window.location.href = "/results";
        }
      }
    }, 300);
  });
</script>

<div class="min-h-screen flex items-center justify-center bg-white px-6">
  <div
    class="w-full max-w-2xl border-2 border-dashed border-blue-400
    rounded-2xl p-10 text-center"
  >
    <!-- ✅ DOLLAR LOADER -->
    <h1 class="text-4xl font-bold text-gray-900">
      ${Math.round(animatedTotal).toLocaleString()}/year
    </h1>

    <p class="mt-1 text-sm text-gray-500">
      found so far
    </p>

    <!-- ✅ SUBSCRIPTION PILLS -->
    <div class="mt-6 flex flex-wrap justify-center gap-2">
      {#each visibleServices as service}
        <span
          class="px-3 py-1 text-sm border border-dashed rounded-full
          bg-white"
        >
          {service}
        </span>
      {/each}
    </div>

    <!-- ✅ STATUS -->
    <div class="mt-8 flex items-center justify-center gap-2 text-sm text-gray-500">
      <span class="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></span>
      AI is reading your transactions…
    </div>

    <p class="mt-4 text-sm text-gray-600">
      Almost there — stay on this page
    </p>
  </div>
</div>
