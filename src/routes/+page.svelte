<script lang="ts">
  import { goto } from "$app/navigation";

  let dragging = false;
  let fileInput: HTMLInputElement | null = null;

  function openFilePicker() {
    fileInput?.click();
  }

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;

    const formData = new FormData();
    formData.append("file", files[0]);

    goto("/loading");

    try {
      const res = await fetch("/api/upload-stream", {
        method: "POST",
        body: formData
      });

      if (!res.body) return;
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let subs: any[] = [];
      let services: string[] = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, idx).trim();
          buffer = buffer.slice(idx + 1);
          if (!line) continue;
          try {
            const evt = JSON.parse(line);
            if (evt.type === "subscription") {
              subs = [...subs, evt.data];
              sessionStorage.setItem("subscriptions", JSON.stringify(subs));
              if (evt.data?.service_name) {
                services = [...services, evt.data.service_name];
                sessionStorage.setItem("stream_services", JSON.stringify(services));
              }
            } else if (evt.type === "done") {
              sessionStorage.setItem("stream_done", "true");
            }
          } catch {
          }
        }
      }
    } catch (err) {
      console.error("Upload failed", err);
    }
  }
</script>

<div class="min-h-screen bg-white flex flex-col items-center justify-center px-6">
  <h1 class="text-4xl font-bold text-gray-900">
    just fucking cancel
  </h1>

  <p class="mt-2 text-sm text-blue-600">
    Find and cancel forgotten subscriptions
  </p>

  <div class="mt-4">
    <span class="px-3 py-1 text-xs border border-dashed rounded-full text-blue-600">
      ⭐ 399
    </span>
  </div>

  <div class="mt-8 w-full max-w-3xl border-t border-dashed border-blue-400"></div>

  <!-- UPLOAD BOX -->
  <button
    type="button"
    class="mt-10 w-full max-w-3xl p-10 rounded-xl border-2 border-dashed
      text-center transition-colors focus:outline-none
      {dragging ? 'border-blue-500 bg-blue-50' : 'border-blue-400 bg-gray-50'}"
    on:click={openFilePicker}
    on:dragenter={() => (dragging = true)}
    on:dragleave={() => (dragging = false)}
    on:dragover|preventDefault
    on:drop|preventDefault={(e) => {
      dragging = false;
      handleFiles(e.dataTransfer?.files ?? null);
    }}
  >
    <p class="font-medium text-gray-700">
      Drop your last 2–3 months of statements
    </p>

    <p class="mt-1 text-sm text-gray-500">
      CSV or PDF · Takes under 90 seconds
    </p>
  </button>

  <input
    type="file"
    accept=".pdf,.csv,application/pdf,text/csv"
    class="hidden"
    bind:this={fileInput}
    on:change={(e) =>
      handleFiles((e.target as HTMLInputElement).files)
    }
  />

  <p class="mt-6 text-xs text-gray-400">
    Your files are analyzed and immediately discarded.
  </p>
</div>
