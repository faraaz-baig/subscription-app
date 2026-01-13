<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";

  type Subscription = {
    service_name: string;
    amount: number | null;
    billing_cycle: "monthly" | "weekly" | "yearly" | "unknown";
  };

  type Row = Subscription & { yearly: number };

  let rows: Row[] = [];
  let totalYearly = 0;

  const UNLOCKED_COUNT = 3;
  const VISIBLE_ROWS = 6;

  function yearlyAmount(sub: Subscription) {
    if (!sub.amount) return 0;
    if (sub.billing_cycle === "monthly") return sub.amount * 12;
    if (sub.billing_cycle === "weekly") return sub.amount * 52;
    if (sub.billing_cycle === "yearly") return sub.amount;
    return 0;
  }

  onMount(() => {
    const saved = sessionStorage.getItem("subscriptions");
    if (!saved) return;

    rows = JSON.parse(saved)
      .map((s: Subscription) => ({
        ...s,
        yearly: yearlyAmount(s)
      }))
      .sort((a: Row, b: Row) => b.yearly - a.yearly);

    totalYearly = rows.reduce((sum, r) => sum + r.yearly, 0);
  });

  function startOver() {
    sessionStorage.clear();
    goto("/");
  }
</script>

<div class="min-h-screen bg-white px-6 py-12">
  <div class="max-w-[1024px] mx-auto">
    <!-- HEADER -->
    <h1 class="text-2xl font-semibold text-gray-900">
      You're spending ${Math.round(totalYearly).toLocaleString()}/year
    </h1>

    <p class="mt-1 text-sm text-gray-500">
      across {rows.length} subscriptions
    </p>

    <div class="mt-6 border-t border-dashed border-blue-500"></div>

    <!-- TABLE -->
    <div class="mt-6 border rounded-lg overflow-hidden">
      <table class="w-full border-collapse">
        <tbody>
          {#each rows.slice(0, VISIBLE_ROWS) as row, i}
            {#if i < UNLOCKED_COUNT}
              <!-- ✅ UNLOCKED ROW -->
              <tr class="border-b last:border-b-0">
                <td class="px-4 py-3 text-sm text-gray-500 w-12">
                  {i + 1}.
                </td>

                <td class="px-4 py-3 font-medium text-gray-900">
                  {row.service_name}
                </td>

                <td class="px-4 py-3 text-right font-medium text-gray-900 w-32">
                  ${Math.round(row.yearly)}/yr
                </td>

                <td class="px-4 py-3 text-right w-24">
                  <a
                    href="#"
                    class="text-blue-600 text-sm hover:underline"
                  >
                    Cancel →
                  </a>
                </td>
              </tr>
            {:else}
              <!-- 🔒 LOCKED ROW -->
              <tr class="border-b bg-gray-50">
                <td class="px-4 py-3 text-sm text-gray-400">
                  {i + 1}.
                </td>

                <td class="px-4 py-3 text-gray-400 font-medium tracking-widest">
                  ███████████████
                </td>

                <td class="px-4 py-3 text-right text-gray-400 font-medium">
                  ${Math.round(row.yearly)}/yr
                </td>

                <td class="px-4 py-3 text-right text-gray-400">
                  🔒
                </td>
              </tr>
            {/if}
          {/each}
        </tbody>
      </table>

      <!-- + MORE -->
      {#if rows.length > VISIBLE_ROWS}
        <div class="px-4 py-3 text-center text-sm text-gray-500 bg-gray-50">
          + {rows.length - VISIBLE_ROWS} more
          (${Math.round(
            rows.slice(VISIBLE_ROWS).reduce((s, r) => s + r.yearly, 0)
          )}/yr)
        </div>
      {/if}
    </div>

    <!-- PAYWALL -->
    <p class="mt-8 text-sm text-center text-gray-600">
      Direct cancel links for all {rows.length} subscriptions.
    </p>

    <button
      class="mt-4 w-full bg-black text-white py-3 rounded-md"
    >
      Unlock {rows.length - UNLOCKED_COUNT} more subscriptions
    </button>

    <p class="mt-2 text-xs text-center text-gray-500">
      One‑time. No account needed.
    </p>

    <!-- FOOTER -->
    <div class="mt-10 flex justify-center">
      <button
        class="px-4 py-2 border rounded text-sm text-gray-600 hover:bg-gray-50"
        on:click={startOver}
      >
        Start Over
      </button>
    </div>
  </div>
</div>